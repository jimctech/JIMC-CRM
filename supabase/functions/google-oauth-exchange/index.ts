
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
    if (!authHeader) throw new Error("No authorization header");

    const env = (globalThis as any).Deno.env;
    const supabaseUrl = env.get("SUPABASE_URL");
    const supabaseAnonKey = env.get("SUPABASE_ANON_KEY");
    const supabaseServiceKey = env.get("SUPABASE_SERVICE_ROLE_KEY");
    const googleClientId = env.get("GOOGLE_CLIENT_ID");
    const googleClientSecret = env.get("GOOGLE_CLIENT_SECRET");

    if (!googleClientId || !googleClientSecret) {
      throw new Error("GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET is not set in Supabase Secrets.");
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    // 1. Get current user from token to ensure security
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error("Unauthorized");

    // 2. Parse request body
    const { code, redirectUri } = await req.json();
    if (!code) throw new Error("Missing authorization code");

    // 3. Exchange code for real tokens
    const tokenResp = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: googleClientId,
        client_secret: googleClientSecret,
        code: code,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenJson = await tokenResp.json();
    if (tokenJson.error) throw new Error(`Google Error: ${tokenJson.error_description || tokenJson.error}`);

    const refreshToken = tokenJson.refresh_token;
    if (!refreshToken) {
      throw new Error("No refresh_token returned. Ensure auth URL uses access_type=offline and prompt=consent.");
    }

    // 4. Store refresh token using service role
    const supabaseService = createClient(supabaseUrl, supabaseServiceKey);
    const { error: upsertError } = await supabaseService
      .from("google_oauth_tokens")
      .upsert({ user_id: user.id, refresh_token: refreshToken });

    if (upsertError) throw upsertError;

    // 5. Enable sync status for user
    await supabaseService
      .from("users")
      .update({ google_sync_enabled: true, last_google_sync: new Date().toISOString() })
      .eq('id', user.id);

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });

  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  }
});
