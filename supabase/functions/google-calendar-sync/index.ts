
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error("No auth header provided.");

    // Access Deno via globalThis to bypass environment-specific type checking issues
    const env = (globalThis as any).Deno.env;
    const supabaseUrl = env.get("SUPABASE_URL");
    const supabaseServiceKey = env.get("SUPABASE_SERVICE_ROLE_KEY");
    const googleClientId = env.get("GOOGLE_CLIENT_ID");
    const googleClientSecret = env.get("GOOGLE_CLIENT_SECRET");

    if (!supabaseUrl || !supabaseServiceKey) {
        return new Response(JSON.stringify({ error: "Server missing Supabase Secrets (URL/KEY)." }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
    }

    if (!googleClientId || !googleClientSecret) {
        return new Response(JSON.stringify({ error: "Missing Google OAuth Secrets (CLIENT_ID/SECRET) in Supabase Vault." }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // 1. Validate User
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) {
        return new Response(JSON.stringify({ error: "Invalid session. Please login again." }), {
            status: 401,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
    }
    const userId = user.id;

    // 2. Get Google Tokens
    const { data: tokenRow, error: tokenErr } = await supabase
      .from("google_oauth_tokens")
      .select("refresh_token")
      .eq("user_id", userId)
      .maybeSingle();

    if (tokenErr) {
        return new Response(JSON.stringify({ error: `Database error: ${tokenErr.message}. Ensure 'google_oauth_tokens' table exists.` }), {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
    }

    if (!tokenRow) {
        return new Response(JSON.stringify({ error: "Google Calendar not connected. Link it in Settings." }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
    }

    // 3. Refresh Access Token
    const tokenResp = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: googleClientId,
        client_secret: googleClientSecret,
        refresh_token: tokenRow.refresh_token,
        grant_type: "refresh_token",
      }),
    });

    const tokenData = await tokenResp.json();
    if (!tokenResp.ok || tokenData.error) {
        const msg = tokenData.error_description || tokenData.error || "OAuth failure";
        return new Response(JSON.stringify({ error: `Google Auth Error: ${msg}` }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
    }
    const access_token = tokenData.access_token;

    const stats = {
      crmToGoogle: { created: 0, updated: 0, errors: 0 },
      googleToCrm: { created: 0, updated: 0, deleted: 0, errors: 0 }
    };

    // --- PHASE 1: CRM -> GOOGLE ---
    const [remRes, leadRes, projRes, mapRes] = await Promise.all([
      supabase.from('reminders').select('*').eq('owner_id', userId),
      supabase.from('leads').select('*').eq('owner_id', userId).not('next_follow_up', 'is', null),
      supabase.from('projects').select('*').eq('owner_id', userId),
      supabase.from('google_calendar_event_map').select('*').eq('user_id', userId)
    ]);

    if (mapRes.error) {
        return new Response(JSON.stringify({ error: "Missing table 'google_calendar_event_map'. Please run the required database migrations." }), {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
    }
    
    const crmItems = [
      ...(remRes.data || []).map(r => ({ id: r.id, type: 'reminder', title: r.title, date: r.due_date, desc: r.description, completed: r.is_completed })),
      ...(leadRes.data || []).map(l => ({ id: l.id, type: 'lead', title: `Follow-up: ${l.name}`, date: l.next_follow_up, desc: `Objective: ${l.lead_objective || 'None'}`, completed: false })),
      ...(projRes.data || []).map(p => ({ id: p.id, type: 'project', title: `Deadline: ${p.name}`, date: p.deadline, desc: p.description, completed: p.status === 'Completed' }))
    ];

    const mapping = mapRes.data || [];

    for (const item of crmItems) {
      if (item.completed || !item.date) continue;
      const map = mapping.find(m => String(m.crm_id) === String(item.id) && m.crm_type === item.type);
      const start = new Date(item.date);
      if (isNaN(start.getTime())) continue;
      const end = new Date(start.getTime() + 30 * 60 * 1000);

      const eventBody = {
        summary: item.title,
        description: item.desc || 'Synced from Fizmo CRM',
        start: { dateTime: start.toISOString() },
        end: { dateTime: end.toISOString() },
        extendedProperties: { private: { crm_id: String(item.id), crm_type: item.type } }
      };

      try {
          if (map) {
            await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${map.google_event_id}`, {
              method: 'PATCH',
              headers: { 'Authorization': `Bearer ${access_token}`, 'Content-Type': 'application/json' },
              body: JSON.stringify(eventBody)
            });
            stats.crmToGoogle.updated++;
          } else {
            const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events`, {
              method: 'POST',
              headers: { 'Authorization': `Bearer ${access_token}`, 'Content-Type': 'application/json' },
              body: JSON.stringify(eventBody)
            });
            if (res.ok) {
              const gEvent = await res.json();
              await supabase.from('google_calendar_event_map').insert({
                user_id: userId,
                crm_type: item.type,
                crm_id: String(item.id),
                google_event_id: gEvent.id
              });
              stats.crmToGoogle.created++;
            }
          }
      } catch (e) { stats.crmToGoogle.errors++; }
    }

    // --- PHASE 2: GOOGLE -> CRM ---
    const { data: syncState } = await supabase.from('google_calendar_state').select('sync_token').eq('user_id', userId).maybeSingle();
    let pullUrl = `https://www.googleapis.com/calendar/v3/calendars/primary/events?maxResults=250`;
    
    if (syncState?.sync_token) {
      pullUrl += `&syncToken=${syncState.sync_token}`;
    } else {
      pullUrl += `&timeMin=${new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()}`;
    }

    let gRes = await fetch(pullUrl, { headers: { 'Authorization': `Bearer ${access_token}` } });
    if (gRes.status === 410) {
        pullUrl = `https://www.googleapis.com/calendar/v3/calendars/primary/events?maxResults=250&timeMin=${new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()}`;
        gRes = await fetch(pullUrl, { headers: { 'Authorization': `Bearer ${access_token}` } });
    }

    if (gRes.ok) {
        const gData = await gRes.json();
        if (gData.items) {
          for (const gEvent of gData.items) {
            if (gEvent.extendedProperties?.private?.crm_id) continue;
            const map = mapping.find(m => m.google_event_id === gEvent.id);
            try {
                if (gEvent.status === 'cancelled') {
                  if (map) {
                    await supabase.from('reminders').delete().eq('id', map.crm_id);
                    await supabase.from('google_calendar_event_map').delete().eq('google_event_id', gEvent.id);
                    stats.googleToCrm.deleted++;
                  }
                  continue;
                }
                const start = gEvent.start.dateTime || gEvent.start.date;
                if (!start) continue;
                if (map) {
                  await supabase.from('reminders').update({ title: gEvent.summary || 'Untitled', due_date: new Date(start).toISOString() }).eq('id', map.crm_id);
                  stats.googleToCrm.updated++;
                } else {
                  const crmId = Math.random().toString(36).substring(2, 11);
                  const { error: insErr } = await supabase.from('reminders').insert({
                    id: crmId,
                    title: gEvent.summary || 'Google Event',
                    due_date: new Date(start).toISOString(),
                    is_completed: false,
                    type: 'General',
                    owner_id: userId
                  });
                  if (!insErr) {
                    await supabase.from('google_calendar_event_map').insert({ user_id: userId, crm_type: 'reminder', crm_id: crmId, google_event_id: gEvent.id });
                    stats.googleToCrm.created++;
                  }
                }
            } catch (e) { stats.googleToCrm.errors++; }
          }
        }
        if (gData.nextSyncToken) {
          await supabase.from('google_calendar_state').upsert({ user_id: userId, sync_token: gData.nextSyncToken });
        }
    }

    await supabase.from('users').update({ last_google_sync: new Date().toISOString() }).eq('id', userId);

    return new Response(JSON.stringify({ success: true, ...stats }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });

  } catch (e) {
    console.error("Critical Sync Failure:", e.message);
    return new Response(JSON.stringify({ 
      success: false, 
      error: e.message || "An unexpected error occurred during sync."
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  }
});
