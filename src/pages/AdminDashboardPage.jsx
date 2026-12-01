import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Button } from '../components/Button';
import { BadgeInfo, BadgeTeal, BadgeAmber } from '../components/Badge';
import {
  adminSubmissions,
  eventsData,
  majorsData,
  scholarshipsData,
  universitiesData,
} from '../data/mockData';
import { universityService } from '../services/universityService';

const STORAGE_KEYS = {
  universities: 'edupath_admin_universities',
  scholarships: 'edupath_admin_scholarships',
  events: 'edupath_admin_events',
  majors: 'edupath_admin_majors',
};

function loadSavedList(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return fallback;
}

const EMPTY_FORMS = {
  universities: {
    name: '',
    shortName: '',
    location: 'Phnom Penh, Cambodia',
    type: 'Public',
    specialty: '',
    website: '',
    image: '/assets/rupp-campus.png',
    description: '',
  },
  scholarships: {
    title: '',
    provider: '',
    country: 'Cambodia',
    fundingType: 'Full Funding',
    coverage: '100% Tuition + Stipend',
    deadline: '',
    description: '',
  },
  events: {
    title: '',
    organizer: '',
    date: '',
    time: '',
    location: 'Phnom Penh',
    category: 'Workshop',
    description: '',
  },
  majors: {
    name: '',
    degree: 'Bachelor of Science',
    category: 'Technology & Engineering',
    duration: '4 Years',
    description: '',
  },
};

export function AdminDashboardPage() {
  const { currentUser, navigateTo, showToast } = useApp();
  const isAdmin = String(currentUser?.role || '').toLowerCase() === 'admin';

  const [activeSection, setActiveSection] = useState('universities');
  const [universities, setUniversities] = useState(() =>
    loadSavedList(STORAGE_KEYS.universities, universitiesData)
  );
  const [scholarships, setScholarships] = useState(() =>
    loadSavedList(STORAGE_KEYS.scholarships, scholarshipsData)
  );
  const [events, setEvents] = useState(() =>
    loadSavedList(STORAGE_KEYS.events, eventsData)
  );
  const [majors, setMajors] = useState(() =>
    loadSavedList(STORAGE_KEYS.majors, majorsData)
  );
  const [submissions, setSubmissions] = useState(adminSubmissions);
  const [filterStatus, setFilterStatus] = useState('All');
  const [reviewModalItem, setReviewModalItem] = useState(null);

  const [addModalType, setAddModalType] = useState(null);
  const [formState, setFormState] = useState({});

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    universityService
      .getAll({ limit: 50 })
      .then((res) => {
        if (!active) return;
        if (Array.isArray(res?.data) && res.data.length > 0) {
          setUniversities((prev) => {
            const existingIds = new Set(res.data.map((u) => String(u.id)));
            const customAdded = prev.filter((u) => String(u.id).startsWith('custom-') && !existingIds.has(String(u.id)));
            return [...customAdded, ...res.data];
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAdmin]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.universities, JSON.stringify(universities));
    } catch {}
  }, [universities]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.scholarships, JSON.stringify(scholarships));
    } catch {}
  }, [scholarships]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.events, JSON.stringify(events));
    } catch {}
  }, [events]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.majors, JSON.stringify(majors));
    } catch {}
  }, [majors]);

  if (!isAdmin) {
    return (
      <div className="max-w-[600px] mx-auto px-6 py-20 text-center flex flex-col items-center gap-4">
        <BadgeAmber label="RESTRICTED AREA" />
        <h1 className="text-[28px] font-bold text-[#071b38]">Admin Access Required</h1>
        <p className="text-[14px] text-[#637b97]">
          Only accounts with the <strong>admin</strong> role can access the Admin Dashboard.
        </p>
        <Button label="Back to Home" style="Primary" onClick={() => navigateTo('home')} />
      </div>
    );
  }

  const openAddModal = (type) => {
    setFormState({ ...EMPTY_FORMS[type] });
    setAddModalType(type);
  };

  const handleFieldChange = (field, value) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddSubmit = (e) => {
    e.preventDefault();
    const id = `custom-${Date.now()}`;

    if (addModalType === 'universities') {
      const newItem = {
        id,
        name: formState.name.trim(),
        shortName: formState.shortName.trim() || formState.name.trim().slice(0, 6).toUpperCase(),
        location: formState.location.trim(),
        address: formState.location.trim(),
        type: formState.type,
        ranking: 'Verified',
        specialty: formState.specialty.trim() || 'Higher Education',
        description: formState.description.trim(),
        overviewText: formState.description.trim(),
        website: formState.website.trim() || 'https://edupath.edu.kh',
        image: formState.image.trim() || '/assets/rupp-campus.png',
        established: new Date().getFullYear(),
        programs: [],
        admissionSteps: [],
        scholarshipsAvailable: [],
      };
      setUniversities((prev) => [newItem, ...prev]);
      showToast(`Added university: ${newItem.name}`);
    } else if (addModalType === 'scholarships') {
      const newItem = {
        id,
        title: formState.title.trim(),
        provider: formState.provider.trim(),
        country: formState.country.trim(),
        fundingType: formState.fundingType,
        coverage: formState.coverage.trim(),
        deadline: formState.deadline.trim() || 'Open',
        description: formState.description.trim(),
      };
      setScholarships((prev) => [newItem, ...prev]);
      showToast(`Added scholarship: ${newItem.title}`);
    } else if (addModalType === 'events') {
      const newItem = {
        id,
        title: formState.title.trim(),
        organizer: formState.organizer.trim(),
        date: formState.date.trim() || 'TBA',
        time: formState.time.trim() || '09:00 AM',
        location: formState.location.trim(),
        category: formState.category,
        description: formState.description.trim(),
        image: '/assets/rupp-campus.png',
      };
      setEvents((prev) => [newItem, ...prev]);
      showToast(`Added event: ${newItem.title}`);
    } else if (addModalType === 'majors') {
      const newItem = {
        id,
        name: formState.name.trim(),
        degree: formState.degree.trim(),
        category: formState.category.trim(),
        duration: formState.duration.trim(),
        description: formState.description.trim(),
        universitiesOffering: [],
      };
      setMajors((prev) => [newItem, ...prev]);
      showToast(`Added major: ${newItem.name}`);
    }

    setAddModalType(null);
  };

  const handleDeleteItem = (type, id) => {
    if (type === 'universities') setUniversities((prev) => prev.filter((item) => item.id !== id));
    if (type === 'scholarships') setScholarships((prev) => prev.filter((item) => item.id !== id));
    if (type === 'events') setEvents((prev) => prev.filter((item) => item.id !== id));
    if (type === 'majors') setMajors((prev) => prev.filter((item) => item.id !== id));
    showToast('Item removed from dashboard.');
  };

  const handleApprove = (id) => {
    setSubmissions((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'Published' } : item))
    );
    setReviewModalItem(null);
    showToast('Submission approved and published live!');
  };

  const handleReject = (id) => {
    setSubmissions((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'Rejected' } : item))
    );
    setReviewModalItem(null);
    showToast('Submission marked as rejected.');
  };

  const filteredSubmissions = submissions.filter((item) => {
    if (filterStatus === 'All') return true;
    return item.status === filterStatus;
  });

  const sections = [
    { id: 'universities', label: 'Universities', count: universities.length },
    { id: 'scholarships', label: 'Scholarships', count: scholarships.length },
    { id: 'events', label: 'Events', count: events.length },
    { id: 'majors', label: 'Majors', count: majors.length },
    { id: 'submissions', label: 'Submissions', count: submissions.length },
  ];

  return (
    <div className="flex flex-col w-full min-h-[85vh]">
      {/* Admin Top Header */}
      <section className="bg-[#071b38] text-white py-10 px-6 sm:px-12 lg:px-16 border-b border-[#1b4369]">
        <div className="max-w-[1440px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-[12px] font-bold tracking-wider uppercase text-[#00a9b6]">
              PORTAL ADMINISTRATION
            </span>
            <h1 className="text-[30px] sm:text-[38px] font-bold">
              Admin Dashboard
            </h1>
            <p className="text-white/80 text-[14px]">
              Add and manage universities, scholarships, events, majors, and institutional submissions.
            </p>
          </div>

          {activeSection !== 'submissions' && (
            <Button
              label={`+ Add ${
                activeSection === 'universities'
                  ? 'University'
                  : activeSection === 'scholarships'
                    ? 'Scholarship'
                    : activeSection === 'events'
                      ? 'Event'
                      : 'Major'
              }`}
              style="Primary"
              className="bg-[#006cf9] hover:bg-[#005ad4] py-2.5 px-5 text-[14px] shrink-0"
              onClick={() => openAddModal(activeSection)}
            />
          )}
        </div>
      </section>

      {/* Main Container */}
      <div className="max-w-[1440px] mx-auto px-6 sm:px-12 lg:px-16 py-10 flex flex-col gap-8 w-full flex-1">
        {/* Metrics Row */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-white rounded-16 p-5 border border-[#e2ebf3] shadow-card">
            <span className="text-[12px] font-bold text-[#637b97] uppercase">Universities</span>
            <h3 className="text-[30px] font-bold text-[#071b38] mt-1">{universities.length}</h3>
            <span className="text-[12px] text-emerald-600 font-semibold">Directory catalog</span>
          </div>

          <div className="bg-white rounded-16 p-5 border border-[#e2ebf3] shadow-card">
            <span className="text-[12px] font-bold text-[#637b97] uppercase">Scholarships</span>
            <h3 className="text-[30px] font-bold text-[#071b38] mt-1">{scholarships.length}</h3>
            <span className="text-[12px] text-amber-600 font-semibold">Active grants</span>
          </div>

          <div className="bg-white rounded-16 p-5 border border-[#e2ebf3] shadow-card">
            <span className="text-[12px] font-bold text-[#637b97] uppercase">Events</span>
            <h3 className="text-[30px] font-bold text-[#071b38] mt-1">{events.length}</h3>
            <span className="text-[12px] text-blue-600 font-semibold">Workshops &amp; fairs</span>
          </div>

          <div className="bg-white rounded-16 p-5 border border-[#e2ebf3] shadow-card">
            <span className="text-[12px] font-bold text-[#637b97] uppercase">Majors</span>
            <h3 className="text-[30px] font-bold text-[#071b38] mt-1">{majors.length}</h3>
            <span className="text-[12px] text-[#00a3b3] font-semibold">Degree programs</span>
          </div>

          <div className="bg-white rounded-16 p-5 border border-[#e2ebf3] shadow-card col-span-2 md:col-span-1">
            <span className="text-[12px] font-bold text-[#637b97] uppercase">Pending Reviews</span>
            <h3 className="text-[30px] font-bold text-[#071b38] mt-1">
              {submissions.filter((s) => s.status === 'Pending Review').length}
            </h3>
            <span className="text-[12px] text-purple-600 font-semibold">Requires action</span>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e2ebf3] pb-3">
          <div className="flex flex-wrap gap-2">
            {sections.map((sec) => (
              <button
                key={sec.id}
                onClick={() => setActiveSection(sec.id)}
                className={`px-4 py-2 rounded-12 text-[14px] font-semibold transition-colors cursor-pointer flex items-center gap-2 ${
                  activeSection === sec.id
                    ? 'bg-[#006cf9] text-white shadow-sm'
                    : 'bg-white border border-[#e2ebf3] text-[#637b97] hover:text-[#071b38]'
                }`}
              >
                <span>{sec.label}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    activeSection === sec.id
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-[#071b38]'
                  }`}
                >
                  {sec.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Universities Section */}
        {activeSection === 'universities' && (
          <div className="bg-white rounded-20 border border-[#e2ebf3] shadow-card overflow-hidden">
            <div className="p-6 border-b border-[#e2ebf3] flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-[20px] font-bold text-[#071b38]">Manage Universities</h2>
                <p className="text-[13px] text-[#637b97]">
                  Add new universities or manage existing directory entries.
                </p>
              </div>
              <Button
                label="+ Add University"
                style="Primary"
                className="py-2 px-4 text-[13px]"
                onClick={() => openAddModal('universities')}
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f8fbfe] border-b border-[#e2ebf3] text-[12px] font-bold text-[#637b97] uppercase tracking-wider">
                    <th className="py-3.5 px-6">University</th>
                    <th className="py-3.5 px-6">Location</th>
                    <th className="py-3.5 px-6">Type</th>
                    <th className="py-3.5 px-6">Website</th>
                    <th className="py-3.5 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[14px]">
                  {universities.map((uni) => (
                    <tr key={uni.id} className="hover:bg-slate-50">
                      <td className="py-4 px-6">
                        <strong className="text-[#071b38] block">{uni.name}</strong>
                        <span className="text-[12px] text-[#637b97]">{uni.shortName}</span>
                      </td>
                      <td className="py-4 px-6 text-slate-700">{uni.location}</td>
                      <td className="py-4 px-6">
                        <BadgeTeal label={uni.type} />
                      </td>
                      <td className="py-4 px-6 text-[13px] text-[#006cf9] truncate max-w-[200px]">
                        {uni.website}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <Button
                          label="Delete"
                          style="Secondary"
                          className="py-1.5 px-3 text-[12px] text-red-600"
                          onClick={() => handleDeleteItem('universities', uni.id)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Scholarships Section */}
        {activeSection === 'scholarships' && (
          <div className="bg-white rounded-20 border border-[#e2ebf3] shadow-card overflow-hidden">
            <div className="p-6 border-b border-[#e2ebf3] flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-[20px] font-bold text-[#071b38]">Manage Scholarships</h2>
                <p className="text-[13px] text-[#637b97]">
                  Publish new local and international scholarship opportunities.
                </p>
              </div>
              <Button
                label="+ Add Scholarship"
                style="Primary"
                className="py-2 px-4 text-[13px]"
                onClick={() => openAddModal('scholarships')}
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f8fbfe] border-b border-[#e2ebf3] text-[12px] font-bold text-[#637b97] uppercase tracking-wider">
                    <th className="py-3.5 px-6">Title</th>
                    <th className="py-3.5 px-6">Provider</th>
                    <th className="py-3.5 px-6">Country &amp; Funding</th>
                    <th className="py-3.5 px-6">Deadline</th>
                    <th className="py-3.5 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[14px]">
                  {scholarships.map((sch) => (
                    <tr key={sch.id} className="hover:bg-slate-50">
                      <td className="py-4 px-6 font-semibold text-[#071b38]">{sch.title}</td>
                      <td className="py-4 px-6 text-slate-700">{sch.provider}</td>
                      <td className="py-4 px-6">
                        <BadgeInfo label={`${sch.country} · ${sch.fundingType || sch.coverage}`} />
                      </td>
                      <td className="py-4 px-6 text-slate-600 text-[13px]">{sch.deadline}</td>
                      <td className="py-4 px-6 text-right">
                        <Button
                          label="Delete"
                          style="Secondary"
                          className="py-1.5 px-3 text-[12px] text-red-600"
                          onClick={() => handleDeleteItem('scholarships', sch.id)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Events Section */}
        {activeSection === 'events' && (
          <div className="bg-white rounded-20 border border-[#e2ebf3] shadow-card overflow-hidden">
            <div className="p-6 border-b border-[#e2ebf3] flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-[20px] font-bold text-[#071b38]">Manage Events</h2>
                <p className="text-[13px] text-[#637b97]">
                  Add upcoming campus open houses, career fairs, and workshops.
                </p>
              </div>
              <Button
                label="+ Add Event"
                style="Primary"
                className="py-2 px-4 text-[13px]"
                onClick={() => openAddModal('events')}
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f8fbfe] border-b border-[#e2ebf3] text-[12px] font-bold text-[#637b97] uppercase tracking-wider">
                    <th className="py-3.5 px-6">Event Title</th>
                    <th className="py-3.5 px-6">Organizer</th>
                    <th className="py-3.5 px-6">Date &amp; Location</th>
                    <th className="py-3.5 px-6">Category</th>
                    <th className="py-3.5 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[14px]">
                  {events.map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50">
                      <td className="py-4 px-6 font-semibold text-[#071b38]">{ev.title}</td>
                      <td className="py-4 px-6 text-slate-700">{ev.organizer}</td>
                      <td className="py-4 px-6 text-slate-600 text-[13px]">
                        {ev.date} · {ev.location}
                      </td>
                      <td className="py-4 px-6">
                        <BadgeTeal label={ev.category || 'Event'} />
                      </td>
                      <td className="py-4 px-6 text-right">
                        <Button
                          label="Delete"
                          style="Secondary"
                          className="py-1.5 px-3 text-[12px] text-red-600"
                          onClick={() => handleDeleteItem('events', ev.id)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Majors Section */}
        {activeSection === 'majors' && (
          <div className="bg-white rounded-20 border border-[#e2ebf3] shadow-card overflow-hidden">
            <div className="p-6 border-b border-[#e2ebf3] flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-[20px] font-bold text-[#071b38]">Manage Majors</h2>
                <p className="text-[13px] text-[#637b97]">
                  Add degree programs and academic specializations.
                </p>
              </div>
              <Button
                label="+ Add Major"
                style="Primary"
                className="py-2 px-4 text-[13px]"
                onClick={() => openAddModal('majors')}
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f8fbfe] border-b border-[#e2ebf3] text-[12px] font-bold text-[#637b97] uppercase tracking-wider">
                    <th className="py-3.5 px-6">Major Name</th>
                    <th className="py-3.5 px-6">Degree</th>
                    <th className="py-3.5 px-6">Category</th>
                    <th className="py-3.5 px-6">Duration</th>
                    <th className="py-3.5 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[14px]">
                  {majors.map((maj) => (
                    <tr key={maj.id} className="hover:bg-slate-50">
                      <td className="py-4 px-6 font-semibold text-[#071b38]">{maj.name}</td>
                      <td className="py-4 px-6 text-slate-700">{maj.degree}</td>
                      <td className="py-4 px-6">
                        <BadgeInfo label={maj.category || 'Academic'} />
                      </td>
                      <td className="py-4 px-6 text-slate-600 text-[13px]">{maj.duration || '4 Years'}</td>
                      <td className="py-4 px-6 text-right">
                        <Button
                          label="Delete"
                          style="Secondary"
                          className="py-1.5 px-3 text-[12px] text-red-600"
                          onClick={() => handleDeleteItem('majors', maj.id)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Submissions Section */}
        {activeSection === 'submissions' && (
          <div className="bg-white rounded-20 border border-[#e2ebf3] shadow-card overflow-hidden flex flex-col">
            <div className="p-6 border-b border-[#e2ebf3] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-[20px] font-bold text-[#071b38]">Institutional Submissions</h2>
                <p className="text-[13px] text-[#637b97]">
                  Review programs, scholarship notices, and campus open houses.
                </p>
              </div>

              <div className="flex gap-2 text-[13px]">
                {['All', 'Pending Review', 'Published'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setFilterStatus(status)}
                    className={`px-3 py-1.5 rounded-8 font-semibold transition-colors cursor-pointer ${
                      filterStatus === status
                        ? 'bg-[#006cf9] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f8fbfe] border-b border-[#e2ebf3] text-[12px] font-bold text-[#637b97] uppercase tracking-wider">
                    <th className="py-3.5 px-6">Title &amp; Category</th>
                    <th className="py-3.5 px-6">Institution</th>
                    <th className="py-3.5 px-6">Submitted By</th>
                    <th className="py-3.5 px-6">Date</th>
                    <th className="py-3.5 px-6">Status</th>
                    <th className="py-3.5 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[14px]">
                  {filteredSubmissions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-4 px-6">
                        <strong className="text-[#071b38] block">{sub.title}</strong>
                        <span className="text-[12px] text-[#00a3b3] font-medium">
                          {sub.category}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-slate-700 font-medium">{sub.institution}</td>
                      <td className="py-4 px-6 text-slate-600 text-[13px]">{sub.submittedBy}</td>
                      <td className="py-4 px-6 text-slate-500 text-[13px]">{sub.submittedDate}</td>
                      <td className="py-4 px-6">
                        {sub.status === 'Published' ? (
                          <BadgeTeal label="Published" />
                        ) : sub.status === 'Rejected' ? (
                          <span className="bg-red-100 text-red-600 px-2 py-0.5 rounded text-[12px] font-semibold">
                            Rejected
                          </span>
                        ) : (
                          <BadgeAmber label="Pending Review" />
                        )}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <Button
                          label="Review"
                          style="Secondary"
                          className="py-1.5 px-3 text-[13px] rounded-8"
                          onClick={() => setReviewModalItem(sub)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Add New Item Modal */}
      {addModalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071b38]/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-20 shadow-2xl border border-[#e2ebf3] max-w-[560px] w-full p-6 sm:p-8 flex flex-col gap-5 animate-scaleUp max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-[20px] font-bold text-[#071b38]">
                Add New{' '}
                {addModalType === 'universities'
                  ? 'University'
                  : addModalType === 'scholarships'
                    ? 'Scholarship'
                    : addModalType === 'events'
                      ? 'Event'
                      : 'Major'}
              </h3>
              <button
                onClick={() => setAddModalType(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="flex flex-col gap-4">
              {addModalType === 'universities' && (
                <>
                  <div>
                    <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                      University Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formState.name || ''}
                      onChange={(e) => handleFieldChange('name', e.target.value)}
                      placeholder="e.g. Royal University of Phnom Penh"
                      className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                        Short Name
                      </label>
                      <input
                        type="text"
                        value={formState.shortName || ''}
                        onChange={(e) => handleFieldChange('shortName', e.target.value)}
                        placeholder="e.g. RUPP"
                        className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                        Type
                      </label>
                      <select
                        value={formState.type || 'Public'}
                        onChange={(e) => handleFieldChange('type', e.target.value)}
                        className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px] bg-white"
                      >
                        <option value="Public">Public</option>
                        <option value="Private">Private</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                        Location *
                      </label>
                      <input
                        type="text"
                        required
                        value={formState.location || ''}
                        onChange={(e) => handleFieldChange('location', e.target.value)}
                        placeholder="Phnom Penh, Cambodia"
                        className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                        Website
                      </label>
                      <input
                        type="url"
                        value={formState.website || ''}
                        onChange={(e) => handleFieldChange('website', e.target.value)}
                        placeholder="https://example.edu.kh"
                        className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                      Description *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={formState.description || ''}
                      onChange={(e) => handleFieldChange('description', e.target.value)}
                      placeholder="Brief overview of the university..."
                      className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px]"
                    />
                  </div>
                </>
              )}

              {addModalType === 'scholarships' && (
                <>
                  <div>
                    <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                      Scholarship Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={formState.title || ''}
                      onChange={(e) => handleFieldChange('title', e.target.value)}
                      placeholder="e.g. Cambodia STEM Excellence Grant"
                      className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                        Provider *
                      </label>
                      <input
                        type="text"
                        required
                        value={formState.provider || ''}
                        onChange={(e) => handleFieldChange('provider', e.target.value)}
                        placeholder="e.g. MoEYS"
                        className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                        Country *
                      </label>
                      <input
                        type="text"
                        required
                        value={formState.country || ''}
                        onChange={(e) => handleFieldChange('country', e.target.value)}
                        placeholder="Cambodia / Japan"
                        className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                        Coverage
                      </label>
                      <input
                        type="text"
                        value={formState.coverage || ''}
                        onChange={(e) => handleFieldChange('coverage', e.target.value)}
                        placeholder="100% Tuition"
                        className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                        Deadline
                      </label>
                      <input
                        type="text"
                        value={formState.deadline || ''}
                        onChange={(e) => handleFieldChange('deadline', e.target.value)}
                        placeholder="Dec 31, 2026"
                        className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                      Description *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={formState.description || ''}
                      onChange={(e) => handleFieldChange('description', e.target.value)}
                      placeholder="Eligibility and scholarship details..."
                      className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px]"
                    />
                  </div>
                </>
              )}

              {addModalType === 'events' && (
                <>
                  <div>
                    <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                      Event Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={formState.title || ''}
                      onChange={(e) => handleFieldChange('title', e.target.value)}
                      placeholder="e.g. National University Fair 2026"
                      className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                        Organizer *
                      </label>
                      <input
                        type="text"
                        required
                        value={formState.organizer || ''}
                        onChange={(e) => handleFieldChange('organizer', e.target.value)}
                        placeholder="e.g. ITC"
                        className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                        Category
                      </label>
                      <select
                        value={formState.category || 'Workshop'}
                        onChange={(e) => handleFieldChange('category', e.target.value)}
                        className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px] bg-white"
                      >
                        <option value="Workshop">Workshop</option>
                        <option value="Open House">Open House</option>
                        <option value="Career Fair">Career Fair</option>
                        <option value="Seminar">Seminar</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                        Date *
                      </label>
                      <input
                        type="text"
                        required
                        value={formState.date || ''}
                        onChange={(e) => handleFieldChange('date', e.target.value)}
                        placeholder="Dec 15, 2026"
                        className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                        Location *
                      </label>
                      <input
                        type="text"
                        required
                        value={formState.location || ''}
                        onChange={(e) => handleFieldChange('location', e.target.value)}
                        placeholder="Phnom Penh"
                        className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                      Description *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={formState.description || ''}
                      onChange={(e) => handleFieldChange('description', e.target.value)}
                      placeholder="Event agenda and details..."
                      className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px]"
                    />
                  </div>
                </>
              )}

              {addModalType === 'majors' && (
                <>
                  <div>
                    <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                      Major Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formState.name || ''}
                      onChange={(e) => handleFieldChange('name', e.target.value)}
                      placeholder="e.g. Data Science & AI"
                      className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                        Degree
                      </label>
                      <input
                        type="text"
                        value={formState.degree || ''}
                        onChange={(e) => handleFieldChange('degree', e.target.value)}
                        placeholder="Bachelor of Science"
                        className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                        Duration
                      </label>
                      <input
                        type="text"
                        value={formState.duration || ''}
                        onChange={(e) => handleFieldChange('duration', e.target.value)}
                        placeholder="4 Years"
                        className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                      Category
                    </label>
                    <input
                      type="text"
                      value={formState.category || ''}
                      onChange={(e) => handleFieldChange('category', e.target.value)}
                      placeholder="Technology & Engineering"
                      className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-bold text-[#637b97] uppercase mb-1">
                      Description *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={formState.description || ''}
                      onChange={(e) => handleFieldChange('description', e.target.value)}
                      placeholder="Career paths and curriculum overview..."
                      className="w-full border border-[#e2ebf3] rounded-12 px-3.5 py-2.5 text-[14px]"
                    />
                  </div>
                </>
              )}

              <div className="flex gap-3 pt-2">
                <Button
                  label="Save & Publish"
                  style="Primary"
                  className="flex-1 py-2.5 text-[14px]"
                />
                <Button
                  label="Cancel"
                  style="Secondary"
                  className="py-2.5 px-4 text-[14px]"
                  onClick={() => setAddModalType(null)}
                />
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071b38]/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-20 shadow-2xl border border-[#e2ebf3] max-w-[560px] w-full p-6 sm:p-8 flex flex-col gap-5 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-[20px] font-bold text-[#071b38]">Review Submission</h3>
              <button
                onClick={() => setReviewModalItem(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div>
              <BadgeTeal label={reviewModalItem.category} className="mb-1" />
              <h4 className="text-[18px] font-bold text-[#071b38]">{reviewModalItem.title}</h4>
              <p className="text-[13px] text-[#637b97] mt-0.5">
                {reviewModalItem.institution} · Submitted by {reviewModalItem.submittedBy}
              </p>
            </div>

            <div className="bg-[#f8fbfe] rounded-12 p-4 border border-[#e2ebf3]">
              <span className="text-[12px] font-bold text-[#637b97] uppercase tracking-wider block mb-1">
                Description &amp; Impact
              </span>
              <p className="text-[14px] text-slate-700 leading-relaxed">
                {reviewModalItem.details}
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                label="Approve & Publish Live"
                style="Primary"
                className="flex-1 py-2.5 text-[14px]"
                onClick={() => handleApprove(reviewModalItem.id)}
              />
              <Button
                label="Reject"
                style="Secondary"
                className="py-2.5 px-4 text-[14px] text-red-600 hover:bg-red-50"
                onClick={() => handleReject(reviewModalItem.id)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
