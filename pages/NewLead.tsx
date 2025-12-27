import React, { useState, useEffect, useContext, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ChevronLeft, Save, X, Plus, Calendar, Building2, User as UserIcon, RefreshCw, PenTool, ChevronDown } from 'lucide-react';
import { db } from '../services/db';
import { Lead, LeadStatus, LeadPriority, User, Corporate, LeadType, CorporateContact } from '../types';
import { Card, Input, Button, cn } from '../components/UI';
import { AuthContext, NotificationContext } from '../context';

export const NewLead = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const { user } = useContext(AuthContext);
  const { showNotification } = useContext(NotificationContext);
  const [users, setUsers] = useState<User[]>([]);
  const [corporates, setCorporates] = useState<Corporate[]>([]);
  const [selectedCorporate, setSelectedCorporate] = useState<Corporate | null>(null);
  
  // Form State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  
  // Replaces "Company/Context"
  const [leadObjective, setLeadObjective] = useState('');
  const [leadObjectiveDetails, setLeadObjectiveDetails] = useState('');
  
  // Keep legacy company field hidden or auto-populated for fallback
  const [company, setCompany] = useState(''); 

  const [location, setLocation] = useState('');
  const [leadType, setLeadType] = useState<LeadType>('Individual'); 
  const [corporateId, setCorporateId] = useState('');
  
  // Searchable Corporate Dropdown State
  const [corporateSearchQuery, setCorporateSearchQuery] = useState('');
  const [isCorpDropdownOpen, setIsCorpDropdownOpen] = useState(false);
  const corpDropdownRef = useRef<HTMLDivElement>(null);

  const [source, setSource] = useState('Referral');
  const [referralName, setReferralName] = useState(''); 
  const [status, setStatus] = useState<LeadStatus>('New');
  const [priority, setPriority] = useState<LeadPriority>('Medium');
  const [assignedTo, setAssignedTo] = useState('');
  const [value, setValue] = useState('');
  
  // Lost Logic
  const [lostReason, setLostReason] = useState('');
  
  // Next Steps & Meeting
  const [nextFollowUp, setNextFollowUp] = useState('');
  const [notes, setNotes] = useState('');
  const [scheduleMeeting, setScheduleMeeting] = useState(false);
  const [meetingTitle, setMeetingTitle] = useState('Introductory Meeting');
  const [meetingDate, setMeetingDate] = useState('');

  // Calendar Sync State
  const [syncEmail, setSyncEmail] = useState('');

  // Validation State
  const [errors, setErrors] = useState<{name?: string, phone?: string, meeting?: string, referralName?: string, corporateId?: string}>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    // Click outside handler for corporate dropdown
    const handleClickOutside = (event: MouseEvent) => {
        if (corpDropdownRef.current && !corpDropdownRef.current.contains(event.target as Node)) {
            setIsCorpDropdownOpen(false);
        }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    // Load Sync Email setting
    const storedEmail = localStorage.getItem('fizmo_calendar_email');
    if (storedEmail) setSyncEmail(storedEmail);

    // Load users for assignment dropdown
    db.getUsers().then(data => {
      setUsers(data);
      if (user && !assignedTo && !isEditMode) {
        setAssignedTo(user.id);
      }
    });

    // Load Corporates
    db.getCorporates().then(setCorporates);

    // Load Lead Data if Edit Mode
    if (isEditMode && id) {
        db.getLead(id).then(lead => {
            if (lead) {
                setName(lead.name);
                setPhone(lead.phone);
                setEmail(lead.email);
                setCompany(lead.company);
                
                // Load Objective
                setLeadObjective(lead.leadObjective || '');
                setLeadObjectiveDetails(lead.leadObjectiveDetails || '');

                setLocation(lead.location || '');
                // Fallback to Individual if type is missing in DB
                setLeadType(lead.leadType || 'Individual');
                setCorporateId(lead.corporateId || '');
                
                const loadedSource = lead.source || 'Website';
                if (loadedSource.startsWith('Referral:')) {
                    setSource('Referral');
                    setReferralName(loadedSource.replace('Referral:', '').trim());
                } else {
                    setSource(loadedSource);
                }

                setStatus(lead.status);
                setPriority(lead.priority);
                setAssignedTo(lead.ownerId);
                setValue(lead.value.toString());
                setNextFollowUp(lead.nextFollowUp || '');
                setLostReason(lead.lostReason || '');
            }
        });
    }
  }, [user, id, isEditMode]);

  useEffect(() => {
      // Sync selected corporate object when ID changes
      if (corporateId) {
          const corp = corporates.find(c => c.id === corporateId) || null;
          setSelectedCorporate(corp);
          
          // Initial Sync for Search Query if empty (e.g. on load)
          if (corp && !corporateSearchQuery) {
              setCorporateSearchQuery(corp.name);
          }
      } else {
          setSelectedCorporate(null);
      }
  }, [corporateId, corporates]); // corporateSearchQuery excluded to prevent loop on typing

  const handleCorporateSelect = (corpId: string, corpName: string) => {
      setCorporateId(corpId);
      setCorporateSearchQuery(corpName);
      setIsCorpDropdownOpen(false);

      // Reset contact-specific fields when corporate changes to avoid mixing data
      if (!isEditMode) {
          setName('');
          setPhone('');
          setEmail('');
          setCompany('');
      }
  };

  const handleContactPersonSelect = (contactId: string) => {
      if (!selectedCorporate) return;
      const contact = selectedCorporate.contacts.find(c => c.id === contactId);
      if (contact) {
          // Autofill
          setName(contact.name);
          setEmail(contact.email);
          setPhone(contact.phone);
          const role = contact.designation ? `${contact.designation} at ` : '';
          
          // Legacy company field filled for fallback compatibility
          setCompany(`${role}${selectedCorporate.name}`);
          
          if (selectedCorporate.address && !location) {
              setLocation(selectedCorporate.address);
          }
      }
  };

  const validate = () => {
    const newErrors: any = {};
    if (!name.trim()) newErrors.name = 'Name is required';
    if (!phone.trim()) newErrors.phone = 'Phone is required';
    if (scheduleMeeting && !meetingDate) newErrors.meeting = 'Meeting date is required';
    if (source === 'Referral' && !referralName.trim()) newErrors.referralName = 'Referral name is required';
    if (leadType === 'Corporate' && !corporateId) newErrors.corporateId = 'Corporate is required';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);

    try {
      // Use existing ID if editing, otherwise generate new
      const leadId = isEditMode && id ? id : Math.random().toString(36).substr(2, 9);
      
      const finalSource = source === 'Referral' && referralName.trim() 
        ? `Referral: ${referralName.trim()}` 
        : source;
      
      const leadData: Lead = {
        id: leadId,
        name,
        phone,
        email,
        company, // Retain legacy/fallback value
        leadObjective, // New Field
        leadObjectiveDetails, // New Field
        location,
        source: finalSource,
        leadType,
        corporateId: leadType === 'Corporate' ? corporateId : undefined,
        status,
        priority,
        ownerId: assignedTo,
        createdAt: isEditMode ? undefined as any : new Date().toISOString(), 
        value: parseFloat(value) || 0,
        nextFollowUp: nextFollowUp || undefined,
        lostReason: status === 'Lost' ? lostReason : undefined
      };
      
      let meetingSyncMsg = '';

      if (isEditMode) {
          await db.updateLead(leadData);
          if (notes.trim()) {
            await db.addNote({
              leadId: leadId,
              content: notes,
              authorId: user?.id || 'unknown'
            });
          }
          if (scheduleMeeting && meetingDate) {
            await db.addReminder({
               title: `${meetingTitle} with ${name}`,
               dueDate: meetingDate,
               type: 'Lead',
               referenceId: leadId
            });
            
            // NOTIFICATION: Meeting Reminder
            if (user) {
                await db.addNotification({
                    userId: user.id,
                    type: 'Reminder',
                    title: 'Meeting Scheduled',
                    message: `Upcoming: ${meetingTitle} with ${name}`,
                    link: `/leads/${leadId}`
                });
            }

            if (syncEmail) meetingSyncMsg = ` & synced to ${syncEmail}`;
          }
          showNotification(`Lead updated${meetingSyncMsg}`, 'success');
          navigate(`/leads/${leadId}`);

      } else {
          // Create Mode
          const createdLead = await db.addLead(leadData);
          
          if (createdLead && notes.trim()) {
            await db.addNote({
              leadId: createdLead.id,
              content: notes,
              authorId: user?.id || 'unknown'
            });
          }

          if (createdLead && scheduleMeeting && meetingDate) {
            await db.addReminder({
               title: `${meetingTitle} with ${name}`,
               dueDate: meetingDate,
               type: 'Lead',
               referenceId: createdLead.id
            });
            
             // NOTIFICATION: Meeting Reminder
            if (user) {
                await db.addNotification({
                    userId: user.id,
                    type: 'Reminder',
                    title: 'Meeting Scheduled',
                    message: `Upcoming: ${meetingTitle} with ${name}`,
                    link: `/leads/${createdLead.id}`
                });
            }

            if (syncEmail) meetingSyncMsg = ` & synced to ${syncEmail}`;
          }
          showNotification(`New lead created${meetingSyncMsg}`, 'success');
          if (createdLead) navigate(`/leads/${createdLead.id}`);
      }

    } catch (error: any) {
      console.error(error);
      showNotification(error.message || 'Failed to save lead', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isRestricted = user?.role !== 'Admin';

  const filteredCorporates = corporates.filter(c => 
      c.name.toLowerCase().includes(corporateSearchQuery.toLowerCase())
  );

  return (
    <div className="max-w-2xl mx-auto pb-20">
      {/* Sticky Header */}
      <div className="sticky top-0 z-10 bg-gray-50 dark:bg-gray-900 pt-4 pb-4 mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
           <button onClick={() => navigate(-1)} className="p-2 -ml-2 hover:bg-gray-200 dark:hover:bg-gray-800 rounded-full text-gray-600 dark:text-gray-300">
             <ChevronLeft size={24} />
           </button>
           <h1 className="text-xl font-bold dark:text-white">{isEditMode ? 'Edit Lead' : 'New Lead'}</h1>
        </div>
        <Button onClick={handleSubmit} disabled={isSubmitting} className="shadow-lg">
          <Save size={18} />
          <span>{isEditMode ? 'Update' : 'Save'}</span>
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Contact Info - Blue Theme */}
        <Card className="p-5 space-y-4 bg-blue-50 dark:bg-blue-900/10 border-blue-100 dark:border-blue-800">
          <h3 className="text-sm font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wider mb-2">Contact Details</h3>
          
          {/* Lead Type moved to top */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300">Lead Type <span className="text-red-500">*</span></label>
                 <select 
                   className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg text-sm dark:text-gray-200"
                   value={leadType}
                   onChange={e => setLeadType(e.target.value as LeadType)}
                 >
                   <option value="Individual">Individual</option>
                   <option value="Corporate">Corporate</option>
                 </select>
             </div>
             
             {leadType === 'Corporate' && (
                <div className="mt-4 md:mt-0 relative" ref={corpDropdownRef}>
                    <label className="block text-sm font-medium mb-1 dark:text-gray-300 flex justify-between">
                        Corporate Name <span className="text-red-500">*</span>
                        <Link to="/corporates/new" className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                             <Plus size={10} /> Add New
                        </Link>
                    </label>
                    <div className="relative">
                        <Input
                            value={corporateSearchQuery}
                            onChange={(e) => {
                                setCorporateSearchQuery(e.target.value);
                                setCorporateId(''); // Clear ID when user types to force selection
                                setIsCorpDropdownOpen(true);
                            }}
                            onFocus={() => setIsCorpDropdownOpen(true)}
                            placeholder="Select corporate..."
                            className={cn("pr-10", errors.corporateId ? 'border-red-500' : '')}
                        />
                        <ChevronDown size={16} className="absolute right-3 top-3 text-gray-400 pointer-events-none" />
                    </div>
                    {errors.corporateId && <p className="text-red-500 text-xs mt-1">{errors.corporateId}</p>}
                    
                    {isCorpDropdownOpen && (
                        <div className="absolute z-20 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl max-h-48 overflow-y-auto">
                            {filteredCorporates.length > 0 ? (
                                filteredCorporates.map(c => (
                                    <div
                                        key={c.id}
                                        className="px-4 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer text-sm border-b border-gray-50 dark:border-gray-700/50 last:border-none"
                                        onClick={() => handleCorporateSelect(c.id, c.name)}
                                    >
                                        <div className="font-medium dark:text-gray-200">{c.name}</div>
                                        {c.industry && <div className="text-xs text-gray-500">{c.industry}</div>}
                                    </div>
                                ))
                            ) : (
                                <div className="px-4 py-3 text-sm text-gray-400 text-center">
                                    No results.
                                </div>
                            )}
                        </div>
                    )}
                </div>
             )}
          </div>
          
          {/* Dynamic Contact Person Dropdown for Corporates */}
          {leadType === 'Corporate' && selectedCorporate && (
             <div className="mt-2 animate-in fade-in slide-in-from-top-2">
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300 flex items-center gap-2">
                     <UserIcon size={14} className="text-gray-500"/>
                     Select Contact Person
                     <span className="text-xs text-gray-400 font-normal">(Autofills details)</span>
                 </label>
                 <select 
                     className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg text-sm dark:text-gray-200"
                     onChange={(e) => handleContactPersonSelect(e.target.value)}
                     defaultValue=""
                 >
                     <option value="" disabled>Choose a person...</option>
                     {selectedCorporate.contacts.map(contact => (
                         <option key={contact.id} value={contact.id}>
                             {contact.name} {contact.designation ? `(${contact.designation})` : ''}
                         </option>
                     ))}
                 </select>
                 {selectedCorporate.contacts.length === 0 && (
                     <p className="text-xs text-amber-500 mt-1">
                         No contacts added to this corporate yet. <Link to={`/corporates/${selectedCorporate.id}`} className="underline">Add contacts here</Link>.
                     </p>
                 )}
             </div>
          )}

          <div className="border-t border-blue-200 dark:border-blue-800 pt-2"></div>

          <div>
            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Contact Person Name <span className="text-red-500">*</span></label>
            <Input 
              value={name} 
              onChange={e => setName(e.target.value)} 
              className={errors.name ? 'border-red-500' : ''}
              placeholder="e.g. Jane Doe"
            />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Phone <span className="text-red-500">*</span></label>
            <Input 
              type="tel"
              value={phone} 
              onChange={e => setPhone(e.target.value)} 
              className={errors.phone ? 'border-red-500' : ''}
              placeholder="(555) 123-4567"
            />
            {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Email</label>
            <Input 
              type="email" 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
              placeholder="jane@example.com"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Replaced Company Field with Lead Objective */}
            <div className="col-span-full md:col-span-1">
              <label className="block text-sm font-medium mb-1 dark:text-gray-300 flex items-center gap-1">
                  <PenTool size={14} className="text-gray-500" />
                  Lead Objective
              </label>
              <select 
                className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg text-sm dark:text-gray-200"
                value={leadObjective}
                onChange={e => setLeadObjective(e.target.value)}
              >
                  <option value="">Select Service...</option>
                  <option value="Photography">Photography</option>
                  <option value="Website">Website</option>
                  <option value="Social Media">Social Media</option>
                  <option value="Designing">Designing</option>
                  <option value="Presentation">Presentation</option>
                  <option value="Video editing">Video editing</option>
                  <option value="Others">Others</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1 dark:text-gray-300">Location</label>
              <Input 
                value={location} 
                onChange={e => setLocation(e.target.value)} 
                placeholder="New York, NY"
              />
            </div>
          </div>
          
          {/* Conditional Detail Input for Objective */}
          {leadObjective && (
              <div className="animate-in slide-in-from-top-2 fade-in">
                  <label className="block text-sm font-medium mb-1 dark:text-gray-300">Objective Details</label>
                  <Input 
                      value={leadObjectiveDetails} 
                      onChange={e => setLeadObjectiveDetails(e.target.value)} 
                      placeholder={`Enter specific requirements for ${leadObjective}...`}
                  />
              </div>
          )}
          
          <div>
             <label className="block text-sm font-medium mb-1 dark:text-gray-300">Source <span className="text-red-500">*</span></label>
             <select 
               className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg text-sm dark:text-gray-200"
               value={source}
               onChange={e => setSource(e.target.value)}
             >
               <option>Referral</option>
               <option>Social Media</option>
               <option>Website</option>
               <option>Direct Call</option>
             </select>
           </div>
           
           {source === 'Referral' && (
             <div className="mt-2">
                <label className="block text-sm font-medium mb-1 dark:text-gray-300">Referred By <span className="text-red-500">*</span></label>
                <Input 
                  value={referralName} 
                  onChange={e => setReferralName(e.target.value)} 
                  placeholder="Enter person's name"
                  className={errors.referralName ? 'border-red-500' : ''}
                />
                {errors.referralName && <p className="text-red-500 text-xs mt-1">{errors.referralName}</p>}
             </div>
           )}
        </Card>

        {isEditMode && (
          <>
            {/* Section 2: Deal Info - Amber Theme (Warm for Money/Status) */}
            <Card className="p-5 space-y-5 bg-amber-50 dark:bg-amber-900/10 border-amber-100 dark:border-amber-800">
              <h3 className="text-sm font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider mb-2">Deal Info</h3>
              
              <div>
                <label className="block text-sm font-medium mb-1 dark:text-gray-300">Potential Value (OMR)</label>
                <Input 
                  type="number"
                  value={value} 
                  onChange={e => setValue(e.target.value)} 
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1 dark:text-gray-300">Status</label>
                  <select 
                    className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg text-sm dark:text-gray-200"
                    value={status}
                    onChange={e => setStatus(e.target.value as LeadStatus)}
                  >
                    <option value="New">New</option>
                    <option value="Contacted">Contacted</option>
                    <option value="Follow-up">Follow-up</option>
                    <option value="Proposal Sent">Proposal Sent</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Lost">Lost</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 dark:text-gray-300">Priority</label>
                  <div className="flex bg-white/50 dark:bg-gray-700/50 p-1 rounded-lg border border-amber-100 dark:border-gray-600">
                    {['Low', 'Medium', 'High'].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPriority(p as LeadPriority)}
                        className={cn(
                          "flex-1 py-1.5 text-sm font-medium rounded-md transition-all",
                          priority === p 
                            ? "bg-white dark:bg-gray-600 shadow text-amber-600 dark:text-white" 
                            : "text-gray-500 dark:text-gray-400 hover:text-gray-700"
                        )}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Conditional Lost Reason Dropdown */}
              {status === 'Lost' && (
                <div className="mt-2">
                    <label className="block text-sm font-medium mb-1 text-red-600 dark:text-red-400">Reason for Lost <span className="text-red-500">*</span></label>
                    <select 
                      className="w-full px-3 py-2 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-lg text-sm dark:text-red-200 focus:ring-red-500"
                      value={lostReason}
                      onChange={e => setLostReason(e.target.value)}
                      required
                    >
                      <option value="">Select Reason...</option>
                      <option value="High Price">High Price</option>
                      <option value="Out of scope">Out of scope</option>
                      <option value="Not Intrested">Not Intrested</option>
                      <option value="Missed Out">Missed Out</option>
                    </select>
                </div>
              )}
            </Card>

            {/* Section 3: Assignment - Indigo Theme */}
            <Card className="p-5 space-y-4 bg-indigo-50 dark:bg-indigo-900/10 border-indigo-100 dark:border-indigo-800">
              <h3 className="text-sm font-bold text-indigo-800 dark:text-indigo-300 uppercase tracking-wider mb-2">Assignment</h3>
              <div>
                <label className="block text-sm font-medium mb-1 dark:text-gray-300">Assigned To</label>
                <select 
                  className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg text-sm dark:text-gray-200 disabled:opacity-50 disabled:bg-gray-100 dark:disabled:bg-gray-800"
                  value={assignedTo}
                  onChange={e => setAssignedTo(e.target.value)}
                  disabled={isRestricted}
                >
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                  ))}
                </select>
                {isRestricted && <p className="text-xs text-gray-400 mt-1">Only Admins can reassign leads.</p>}
              </div>
            </Card>

            {/* Section 4: Follow-up & Meeting - Emerald Theme (Green for Action) */}
            <Card className="p-5 space-y-5 bg-emerald-50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-800">
              <h3 className="text-sm font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider mb-2">Next Steps</h3>
              
              <div>
                <label className="block text-sm font-medium mb-1 dark:text-gray-300">Next Follow-up Reminder</label>
                <Input 
                  type="datetime-local"
                  value={nextFollowUp}
                  onChange={e => setNextFollowUp(e.target.value)}
                  className="w-full"
                />
              </div>

              <div className="border-t border-emerald-200 dark:border-emerald-800 pt-4">
                <div className="flex items-center gap-3 mb-4">
                  <input 
                      type="checkbox" 
                      id="meetingToggle"
                      checked={scheduleMeeting}
                      onChange={e => setScheduleMeeting(e.target.checked)}
                      className="w-5 h-5 text-emerald-600 rounded focus:ring-emerald-500 border-gray-300"
                  />
                  <label htmlFor="meetingToggle" className="flex items-center gap-2 font-medium dark:text-white cursor-pointer select-none">
                    <Calendar className="text-emerald-600" size={18} />
                    Schedule Meeting
                  </label>
                </div>

                {scheduleMeeting && (
                  <div className="pl-8 space-y-3 mt-2 animate-in slide-in-from-top-2 fade-in">
                      <div>
                        <label className="block text-sm font-medium mb-1 dark:text-gray-300">Meeting Title</label>
                        <Input 
                          value={meetingTitle}
                          onChange={e => setMeetingTitle(e.target.value)}
                          placeholder="Introductory Call"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1 dark:text-gray-300">Date & Time <span className="text-red-500">*</span></label>
                        <Input 
                          type="datetime-local"
                          value={meetingDate}
                          onChange={e => setMeetingDate(e.target.value)}
                          className={errors.meeting ? 'border-red-500' : ''}
                        />
                        {errors.meeting && <p className="text-red-500 text-xs mt-1">Required for meeting</p>}
                      </div>
                      
                      {syncEmail && (
                        <div className="flex items-start gap-2 text-xs text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 p-2 rounded">
                            <RefreshCw size={14} className="mt-0.5 animate-spin-slow shrink-0" />
                            <span>
                                An invite will be sent to the team calendar: <strong>{syncEmail}</strong>
                            </span>
                        </div>
                      )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-1 dark:text-gray-300">
                    {isEditMode ? 'Add Note' : 'Initial Note'}
                </label>
                <textarea 
                  rows={4}
                  className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg text-sm dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Add any initial details, context, or meeting notes here..."
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                />
              </div>
            </Card>
          </>
        )}
      </form>
    </div>
  );
};
