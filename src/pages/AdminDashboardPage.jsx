import React, { useEffect, useState } from 'react';
import { Award, Building2, CalendarDays, GraduationCap, LayoutDashboard } from 'lucide-react';
import { emptyUniversityForm, universityToForm, UniversityFormFields } from './UniversityFormFields';
import { AdminOverview } from './AdminOverview';
import { useApp } from '../context/AppContext';
import { Button } from '../components/Button';
import { BadgeInfo, BadgeTeal, BadgeAmber } from '../components/Badge';
import { universityService } from '../services/universityService';

import { catalogService, catalogTypes } from '../services/catalogService';
import { AdminCatalogForm, catalogFormValues, catalogPayload } from './AdminCatalogForm';

export function AdminDashboardPage() {
  const { currentUser, navigateTo, showToast, logout } = useApp();
  const isAdmin = String(currentUser?.role || '').toLowerCase() === 'admin';

  const [activeSection, setActiveSection] = useState('overview');
  const [universities, setUniversities] = useState([]);
  const [scholarships, setScholarships] = useState([]);
  const [events, setEvents] = useState([]);
  const [majors, setMajors] = useState([]);
  const [catalogError, setCatalogError] = useState('');
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [editingItem, setEditingItem] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [universityDeleteError, setUniversityDeleteError] = useState('');

  const [addModalType, setAddModalType] = useState(null);
  const [formState, setFormState] = useState({});
  const [savingUniversity, setSavingUniversity] = useState(false);
  const [formError, setFormError] = useState('');
  const [editingUniversity, setEditingUniversity] = useState(null);
  const [loadingUniversityId, setLoadingUniversityId] = useState(null);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    const setters = { universities: setUniversities, scholarships: setScholarships, events: setEvents, majors: setMajors };
    Promise.allSettled(catalogTypes.map(type => catalogService.list(type))).then(results => {
      if (!active) return;
      const failures = [];
      results.forEach((result, index) => {
        const type = catalogTypes[index];
        if (result.status === 'fulfilled') setters[type](result.value);
        else failures.push(type + ': ' + result.reason.message);
      });
      setCatalogError(failures.join(' · '));
      setCatalogLoading(false);
    });
    return () => { active = false; };
  }, [isAdmin, reload]);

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
    setFormError('');
    setEditingUniversity(null);
    setEditingItem(null);
    setFormState(type === 'universities' ? { ...emptyUniversityForm } : catalogFormValues(type));
    setAddModalType(type);
  };

  const openEditUniversity = async (id) => {
    setLoadingUniversityId(id);
    try {
      const university = await universityService.getEditable(id);
      const initialValues = universityToForm(university);
      setEditingUniversity({ id, initialValues });
      setFormState(initialValues);
      setFormError('');
      setAddModalType('universities');
    } catch (error) {
      showToast(error.message);
    } finally {
      setLoadingUniversityId(null);
    }
  };

  const openEditItem = async (type, id) => {
    setLoadingUniversityId(id);
    try {
      const item = await catalogService.detail(type, id);
      setEditingItem({ id });
      setEditingUniversity(null);
      setFormState(catalogFormValues(type, item));
      setFormError('');
      setAddModalType(type);
    } catch (error) {
      showToast(error.message);
    } finally {
      setLoadingUniversityId(null);
    }
  };

  const handleFieldChange = (field, value) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();

    if (addModalType === 'universities') {
      if (savingUniversity) return;
      setSavingUniversity(true);
      setFormError('');
      try {
        const changes = editingUniversity
          ? Object.fromEntries(Object.entries(formState).filter(([field, value]) =>
              value !== editingUniversity.initialValues[field]))
          : formState;
        if (editingUniversity && Object.keys(changes).length === 0) {
          setAddModalType(null);
          return;
        }
        const university = editingUniversity
          ? await universityService.update(editingUniversity.id, changes)
          : await universityService.create(changes);
        setUniversities((prev) => editingUniversity
          ? prev.map((item) => item.id === university.id ? { ...item, ...university } : item)
          : [university, ...prev.filter((item) => item.id !== university.id)]);
        showToast(editingUniversity ? `Updated university: ${university.name}` : `Added university: ${university.name}`);
      } catch (error) {
        setFormError(error.message);
        return;
      } finally {
        setSavingUniversity(false);
      }
    } else {
      if (savingUniversity) return;
      setSavingUniversity(true);
      setFormError('');
      try {
        const type = addModalType;
        const item = await catalogService.save(type, catalogPayload(type, formState), editingItem?.id);
        const setter = { scholarships: setScholarships, events: setEvents, majors: setMajors }[type];
        setter(previous => editingItem ? previous.map(row => row.id === item.id ? item : row) : [item, ...previous]);
        showToast((editingItem ? 'Updated ' : 'Added ') + (item.name || item.title));
      } catch (error) {
        setFormError(error.message);
        return;
      } finally {
        setSavingUniversity(false);
      }
    }

    setAddModalType(null);
  };

  const handleDeleteItem = async (type, id) => {
    if (deleting) return;
    if (!window.confirm('Permanently delete this record?')) return;
    setDeleting(true);
    try {
      await catalogService.remove(type, id);
      const setter = { scholarships: setScholarships, events: setEvents, majors: setMajors }[type];
      setter(previous => previous.filter(item => item.id !== id));
      showToast('Record deleted.');
    } catch (error) {
      showToast(error.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteUniversity = async ({ id, name }) => {
    if (deleting) return;
    if (!window.confirm(`Permanently delete “${name}”? This cannot be undone. Universities with linked records cannot be deleted.`)) return;
    setUniversityDeleteError('');
    setDeleting(true);
    try {
      await universityService.remove(id);
      setUniversities(previous => previous.filter(item => item.id !== id));
      setCatalogLoading(true);
      setReload(value => value + 1);
      showToast(`Deleted university: ${name}`);
    } catch (error) {
      setUniversityDeleteError(error.message || 'University deletion failed.');
    } finally {
      setDeleting(false);
    }
  };

  const contentTypes = [
    { id: 'universities', label: 'University', nav: 'Universities', icon: Building2 },
    { id: 'majors', label: 'Major', nav: 'Majors', icon: GraduationCap },
    { id: 'scholarships', label: 'Scholarship', nav: 'Scholarships', icon: Award },
    { id: 'events', label: 'Event', nav: 'Events', icon: CalendarDays },
  ];
  const sections = [
    { id: 'overview', nav: 'Overview', icon: LayoutDashboard },
    ...contentTypes,
  ];
  const currentType = contentTypes.find(({ id }) => id === activeSection);
  const firstName = currentUser?.name?.trim().split(/\s+/)[0];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
  const closingSoon = scholarships.filter(({ deadline, date }) => {
    const value = (deadline || date || '').replace(/^Closes\s+/i, '').trim();
    const localDate = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value + 'T00:00:00' : value;
    const closes = new Date(localDate);
    return closes >= today && closes < endOfMonth;
  }).length;
  const metrics = [
    { label: 'Universities', count: universities.length },
    { label: 'Programs', count: majors.length },
    { label: 'Scholarships', count: scholarships.length },
    { label: 'Upcoming events', count: events.filter(({ date }) => {
      const eventDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date + 'T00:00:00' : date;
      return new Date(eventDate).getTime() >= today.getTime();
    }).length },
  ];

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col bg-white md:flex-row">
      <aside className="shrink-0 border-b border-[#e2ebf3] bg-white px-5 py-6 md:w-56 md:border-b-0 md:py-8">
        <div className="text-2xl font-bold tracking-tight text-[#006cf9]">EduPath</div>
        <p className="mb-4 mt-5 text-[11px] font-semibold uppercase tracking-wide text-[#637b97]">Content workspace</p>
        <nav aria-label="Admin sections" className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-1 md:gap-3">
          {sections.map(({ id, nav, icon: Icon }) => (
            <button key={id} type="button" onClick={() => setActiveSection(id)}
              aria-current={activeSection === id ? 'page' : undefined}
              className={`flex min-h-10 items-center gap-2 rounded-lg px-3 text-left text-sm transition-colors ${
                activeSection === id ? 'bg-[#e8f6fe] font-semibold text-[#006cf9]' : 'text-[#45617e] hover:bg-slate-50'
              }`}>
              <Icon size={16} aria-hidden="true" />
              {nav}
            </button>
          ))}
        </nav>
        <Button label="View student site" style="Secondary" className="mt-6 w-full"
          onClick={() => navigateTo('home')} />
        <button type="button" onClick={logout} className="mt-4 text-xs text-[#45617e] hover:underline">Sign out</button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col gap-6 px-5 py-6 sm:px-8 md:py-9 lg:px-10">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              {activeSection === 'overview' ? (firstName ? `Welcome back, ${firstName}.` : 'Welcome back.') : currentType?.nav}
            </h1>
            {activeSection === 'overview' && (
              <p className="mt-2 text-sm text-[#637b97]">Here’s what’s happening across EduPath.</p>
            )}
          </div>
          {activeSection === 'overview' ? (
            <details className="relative z-10">
              <summary className="cursor-pointer list-none rounded-xl bg-[#006cf9] px-7 py-3 text-center text-sm font-semibold text-white hover:bg-[#005ad4] [&::-webkit-details-marker]:hidden">
                Add new content
              </summary>
              <div className="absolute right-0 mt-2 w-48 rounded-xl border border-[#e2ebf3] bg-white p-2 shadow-lg">
                {contentTypes.map(({ id, label }) => (
                  <button key={id} type="button" className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-sky-50"
                    onClick={(event) => {
                      event.currentTarget.closest('details').open = false;
                      setActiveSection(id);
                      openAddModal(id);
                    }}>
                    Add {label.toLowerCase()}
                  </button>
                ))}
              </div>
            </details>
          ) : currentType && (
            <Button label={`Add ${currentType.label.toLowerCase()}`} onClick={() => openAddModal(currentType.id)} />
          )}
        </header>
        {catalogLoading && <p role="status" className="text-sm text-slate-600">Loading database records…</p>}
        {catalogError && <p role="alert" className="text-sm text-red-700">{catalogError} <button type="button" className="underline" onClick={() => { setCatalogLoading(true); setReload(value => value + 1); }}>Try again</button></p>}

        {activeSection === 'overview' && (
          <AdminOverview metrics={metrics} closingSoon={closingSoon} onScholarships={() => setActiveSection('scholarships')} />
        )}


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

            {universityDeleteError && <p role="alert" className="px-6 py-3 text-sm text-red-700">{universityDeleteError}</p>}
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
                        <div className="flex justify-end gap-3 whitespace-nowrap">
                          {uni.slug && <>
                            <button type="button" onClick={() => navigateTo('university-detail', uni.id)}
                              className="font-semibold text-[#006cf9] hover:underline">
                              View details
                            </button>
                            <button type="button" onClick={() => openEditUniversity(uni.id)}
                              disabled={deleting || loadingUniversityId !== null} aria-label={`Edit ${uni.name}`}
                              className="font-semibold text-[#006cf9] hover:underline disabled:opacity-50">
                              {loadingUniversityId === uni.id ? 'Loading…' : 'Edit'}
                            </button>
                          </>}
                          <button type="button" onClick={() => handleDeleteUniversity(uni)}
                            disabled={deleting || catalogLoading || loadingUniversityId !== null} aria-label={`Delete ${uni.name}`}
                            className="font-semibold text-red-700 hover:underline disabled:opacity-50">
                            Delete
                          </button>
                        </div>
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
                        <button type="button" className="mr-3 text-xs font-semibold text-[#006cf9]" disabled={loadingUniversityId !== null}
                          onClick={() => openEditItem('scholarships', sch.id)}>Edit</button>
                        <Button
                          label="Delete" disabled={deleting}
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
                        {[ev.day, ev.month, ev.time, ev.location].filter(Boolean).join(" ")}
                      </td>
                      <td className="py-4 px-6">
                        <BadgeTeal label={ev.category || 'Event'} />
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button type="button" className="mr-3 text-xs font-semibold text-[#006cf9]" disabled={loadingUniversityId !== null}
                          onClick={() => openEditItem('events', ev.id)}>Edit</button>
                        <Button
                          label="Delete" disabled={deleting}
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
                      <td className="py-4 px-6 text-slate-600 text-[13px]">{maj.duration || '—'}</td>
                      <td className="py-4 px-6 text-right">
                        <button type="button" className="mr-3 text-xs font-semibold text-[#006cf9]" disabled={loadingUniversityId !== null}
                          onClick={() => openEditItem('majors', maj.id)}>Edit</button>
                        <Button
                          label="Delete" disabled={deleting}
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

      </div>

      {/* Add New Item Modal */}
      {addModalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071b38]/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-20 shadow-2xl border border-[#e2ebf3] max-w-[560px] w-full p-6 sm:p-8 flex flex-col gap-5 animate-scaleUp max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-[20px] font-bold text-[#071b38]">
                {addModalType === 'universities' && editingUniversity ? 'Edit ' : 'Add New '}
                {addModalType === 'universities'
                  ? 'University'
                  : addModalType === 'scholarships'
                    ? 'Scholarship'
                    : addModalType === 'events'
                      ? 'Event'
                      : 'Major'}
              </h3>
              <button
                type="button"
                aria-label="Close add content form"
                disabled={savingUniversity}
                onClick={() => setAddModalType(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="flex flex-col gap-4">
              {addModalType === 'universities' && (
                <>
                  <p className="text-sm text-[#637b97]">Fields marked * are required. Leave unknown details blank.</p>
                  <UniversityFormFields values={formState} onChange={handleFieldChange}
                    disabled={savingUniversity} editing={Boolean(editingUniversity)} />
                </>
              )}

              {addModalType !== 'universities' && <AdminCatalogForm type={addModalType} values={formState}
                universities={universities} onChange={handleFieldChange} disabled={savingUniversity} />}
              {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}

              <div className="flex gap-3 pt-2">
                <Button
                  label={savingUniversity ? "Saving…" : (editingUniversity || editingItem) ? "Save changes" : "Save & Publish"}
                  disabled={savingUniversity}
                  type="submit"
                  style="Primary"
                  className="flex-1 py-2.5 text-[14px]"
                />
                <Button
                  label="Cancel"
                  disabled={savingUniversity}
                  style="Secondary"
                  className="py-2.5 px-4 text-[14px]"
                  onClick={() => setAddModalType(null)}
                />
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
