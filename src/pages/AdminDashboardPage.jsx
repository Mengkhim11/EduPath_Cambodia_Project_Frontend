import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight, Award, Building2, CalendarDays, ChevronDown, ChevronRight, GraduationCap,
  LayoutDashboard, LogOut, Plus, RefreshCw, X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { catalogService, catalogTypes } from '../services/catalogService';
import { universityService } from '../services/universityService';
import { userService } from '../services/userService';
import { AdminOverview } from './AdminOverview';
import { AdminLoading } from './AdminLoading';
import { BusyLabel } from '../components/Loading';
import { AdminCatalogTable } from './AdminCatalogTable';
import { AdminCatalogForm, catalogFormValues, catalogPayload } from './AdminCatalogForm';
import { emptyUniversityForm, universityToForm, UniversityFormFields } from './UniversityFormFields';

const overview = { id: 'overview', label: 'Overview', icon: LayoutDashboard };
const sections = [
  { id: 'universities', label: 'Universities', singular: 'university', icon: Building2, color: 'bg-blue-50 text-blue-600' },
  { id: 'majors', label: 'Majors', singular: 'major', icon: GraduationCap, color: 'bg-violet-50 text-violet-600' },
  { id: 'scholarships', label: 'Scholarships', singular: 'scholarship', icon: Award, color: 'bg-amber-50 text-amber-600' },
  { id: 'events', label: 'Events', singular: 'event', icon: CalendarDays, color: 'bg-teal-50 text-teal-600' },
];
const navigation = [overview, ...sections];
const today = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Phnom_Penh' });

function RecordDialog({ editor, universities, onClose, onSaved }) {
  const dialog = useRef(null);
  const cancel = useRef(null);
  const [finalCheck, setFinalCheck] = useState(false);
  const [values, setValues] = useState(editor.initial);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const { section, id, deleting } = editor;
  const type = section.id;
  const isUniversity = type === 'universities';
  const change = (field, value) => setValues(prev => ({ ...prev, [field]: value }));

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    if (deleting && !finalCheck) {
      setFinalCheck(true);
      cancel.current?.focus();
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (deleting) {
        await catalogService.remove(type, id);
        onSaved('Record deleted.');
        return;
      }
      let saved;
      if (isUniversity && id) {
        const changes = Object.fromEntries(Object.entries(values).filter(([key, value]) => editor.initial[key] !== value));
        if (!Object.keys(changes).length) return onClose();
        saved = await universityService.update(id, changes);
      } else if (isUniversity) {
        saved = await universityService.create(values);
      } else {
        saved = await catalogService.save(type, catalogPayload(type, values), id);
      }
      onSaved((id ? 'Updated ' : 'Added ') + (saved.title || saved.name));
    } catch (err) {
      setError(err.message);
      setFinalCheck(false);
      setSaving(false);
    }
  }

  return <dialog ref={dialog} aria-labelledby="editor-heading" onCancel={event => {
    event.preventDefault();
    if (!saving) onClose();
  }} className={'m-auto w-[94vw] rounded-2xl text-slate-900 shadow-xl backdrop:bg-slate-950/45 ' + (deleting ? 'max-w-md' : 'max-w-2xl')}>
    <form onSubmit={submit} className="flex max-h-[88dvh] flex-col">
      <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <h2 id="editor-heading" aria-live="polite" className="text-xl font-bold">
          {finalCheck ? 'Confirm permanent deletion' : (deleting ? 'Delete' : id ? 'Edit' : 'Add') + ' ' + section.singular}
        </h2>
        <button type="button" aria-label="Close" className="admin-icon" disabled={saving} onClick={onClose}><X size={20} /></button>
      </header>
      <div className="overflow-y-auto p-5">
        {deleting ? <p className="break-words text-sm leading-6" aria-live="polite">
          {finalCheck ? 'Permanently delete ' : 'Do you want to delete '}
          <strong>{deleting.name || deleting.title}</strong>?
          {finalCheck ? ' This cannot be undone.' : isUniversity && ' Universities with linked records cannot be deleted.'}
        </p>
          : isUniversity ? <UniversityFormFields values={values} onChange={change} editing={Boolean(id)} disabled={saving} />
          : <AdminCatalogForm type={type} values={values} onChange={change} universities={universities} disabled={saving} />}
      </div>
      {error && <p role="alert" className="bg-red-50 px-5 py-3 text-sm text-red-800">{error}</p>}
      <footer className={'flex gap-3 border-t border-slate-100 px-5 py-4 ' + (finalCheck ? 'flex-row-reverse justify-between' : 'justify-end')}>
        <button ref={cancel} type="button" disabled={saving} onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-slate-100">Cancel</button>
        <button type="submit" disabled={saving} className={'admin-primary ' + (finalCheck ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700')}>
          {saving ? <BusyLabel>{deleting ? 'Deleting…' : 'Saving…'}</BusyLabel>
            : finalCheck ? 'Delete permanently' : deleting ? 'Continue' : id ? 'Save changes' : 'Create ' + section.singular}
        </button>
      </footer>
    </form>
  </dialog>;
}

export function AdminDashboardPage() {
  const { currentUser, navigateTo, logout, showToast } = useApp();
  const [view, setView] = useState({ id: 'overview' });
  const [editor, setEditor] = useState(null);
  const [opening, setOpening] = useState(null);
  const [records, setRecords] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const menu = useRef(null);
  const section = navigation.find(item => item.id === view.id);
  const isOverview = section === overview;
  const isAdmin = currentUser?.role === 'admin';
  const initials = currentUser?.name?.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    async function load() {
      try {
        const { user } = await userService.getUserProfile();
        if (!active) return;
        if (user.role !== 'admin' || user.id !== currentUser.id) throw new Error('Please sign out and sign in with your admin account.');
        const results = await Promise.allSettled(catalogTypes.map(type => catalogService.list(type)));
        if (!active) return;
        const next = {};
        const failures = {};
        results.forEach((result, i) => {
          const type = catalogTypes[i];
          next[type] = result.value || [];
          if (result.status === 'rejected') failures[type] = result.reason.message;
        });
        setRecords(next);
        setErrors(failures);
      } catch (err) {
        if (active) {
          setRecords(null);
          setErrors({ session: err.status === 401 ? 'Your session expired. Sign out and sign in again.' : err.message });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [isAdmin, currentUser?.id, revision]);

  useEffect(() => {
    function closeMenu(event) {
      if (menu.current && (!menu.current.contains(event.target) || event.key === 'Escape')) menu.current.open = false;
    }
    document.addEventListener('pointerdown', closeMenu);
    document.addEventListener('keydown', closeMenu);
    return () => {
      document.removeEventListener('pointerdown', closeMenu);
      document.removeEventListener('keydown', closeMenu);
    };
  }, []);

  if (!isAdmin) return <p role="alert" className="p-8">An administrator account is required.</p>;

  function refresh() {
    setLoading(true);
    setRevision(n => n + 1);
  }
  function browse(id, filter = '', query = '') {
    setView({ id, filter, query });
    window.scrollTo({ top: 0 });
  }
  function add(item) {
    if (menu.current) menu.current.open = false;
    setEditor({ section: item, initial: item.id === 'universities' ? emptyUniversityForm : catalogFormValues(item.id) });
  }
  async function edit(id) {
    setOpening({ type: section.id, id });
    try {
      const initial = section.id === 'universities'
        ? universityToForm(await universityService.getEditable(id))
        : catalogFormValues(section.id, await catalogService.detail(section.id, id));
      setEditor({ section, id, initial });
    } catch (err) {
      showToast(err.message);
    } finally {
      setOpening(null);
    }
  }
  const unavailable = item => !records || loading || Boolean(opening || errors[item.id] || errors.universities);

  return <div className="admin-layout min-h-screen bg-[#f5f7fb] text-[#122342] lg:flex">
    <aside className="flex shrink-0 flex-col border-b border-slate-200 bg-white p-4 lg:sticky lg:top-0 lg:h-screen lg:w-56 lg:border-b-0 lg:border-r lg:px-4 lg:py-7 xl:w-60">
      <div className="flex items-center justify-between px-2">
        <img src="/assets/edupath-logo.png" alt="EduPath Cambodia" className="h-10 w-auto lg:h-12" />
        <button onClick={logout} className="admin-icon lg:!hidden" aria-label="Sign out"><LogOut size={18} /></button>
      </div>
      <p className="mb-3 mt-10 hidden px-3 text-[11px] font-bold uppercase tracking-[.14em] text-slate-400 lg:block">Workspace</p>
      <nav aria-label="Admin sections" className="mt-4 flex gap-1 overflow-x-auto lg:mt-0 lg:flex-col lg:gap-1.5">
        {navigation.map(({ id, label, icon: Icon }) =>
          <button key={id} onClick={() => browse(id)} aria-current={view.id === id ? 'page' : undefined}
            className={'flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium ' +
              (view.id === id ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50 hover:text-blue-700')}>
            <Icon size={18} />{label}
          </button>)}
      </nav>
      <div className="mt-auto hidden lg:block">
        <button onClick={() => navigateTo('home')} className="mb-5 flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50">
          View student site <ArrowUpRight size={17} />
        </button>
        <div className="flex items-center gap-2.5 border-t border-slate-200 pt-5">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">{initials || 'A'}</span>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{currentUser.name}</p><p className="text-xs text-slate-500">Administrator</p></div>
          <button onClick={logout} aria-label="Sign out" title="Sign out" className="admin-icon"><LogOut size={17} /></button>
        </div>
      </div>
    </aside>
    <div className="min-w-0 flex-1">
      <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-5 text-[13px] text-slate-500 sm:px-8 lg:h-[72px] xl:px-10">
        <div className="flex items-center gap-2">
          <button onClick={() => browse('overview')} className="hover:text-blue-700">Dashboard</button>
          <ChevronRight size={14} /><span className="font-semibold text-slate-800">{section.label}</span>
        </div>
        <span className="hidden items-center gap-2 lg:flex"><CalendarDays size={16} />{today.format(new Date())}</span>
        <button className="flex items-center gap-1 text-blue-700 lg:hidden" onClick={() => navigateTo('home')}>Student site <ArrowUpRight size={14} /></button>
      </header>
      <div className="mx-auto flex max-w-[1440px] flex-col gap-5 p-4 sm:p-8 xl:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-1">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{isOverview ? 'Catalog overview' : section.label}</h1>
            <p className="mt-1.5 text-sm text-slate-500">{isOverview ? 'Manage the content students see on EduPath.' :
              !records || errors[section.id] ? 'Catalog' : records[section.id].length + ' ' + section.label.toLowerCase() + ' in the catalog'}</p>
          </div>
          <div className="flex items-center gap-2.5">
            <button className="admin-icon !size-10 border border-slate-200 bg-white shadow-sm" title="Refresh catalog" aria-label="Refresh catalog" disabled={loading || Boolean(opening)} onClick={refresh}>
              <RefreshCw size={17} className={loading ? 'motion-safe:animate-spin' : ''} />
            </button>
            {isOverview ? <details ref={menu} className="relative z-10">
              <summary className="admin-primary cursor-pointer list-none bg-blue-600 hover:bg-blue-700 [&::-webkit-details-marker]:hidden">
                <Plus size={17} />Add content<ChevronDown size={15} />
              </summary>
              <div className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-100 bg-white p-1.5 shadow-lg">
                {sections.map(item => <button key={item.id} onClick={() => add(item)} disabled={unavailable(item)}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm hover:bg-blue-50"><item.icon size={16} />Add {item.singular}</button>)}
              </div>
            </details> : <button className="admin-primary bg-blue-600 hover:bg-blue-700" disabled={unavailable(section)} onClick={() => add(section)}>
              <Plus size={17} />Add {section.singular}
            </button>}
          </div>
        </div>
        {Object.keys(errors).length > 0 && !loading && <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {Object.entries(errors).map(([key, message]) => <p key={key}>{key === 'session' ? '' : 'Could not load ' + key + '. '}{message}</p>)}
          <button onClick={refresh} className="mt-2 font-semibold underline">Try again</button>
        </div>}
        {loading && !records && <AdminLoading overview={isOverview} sections={sections} />}
        {loading && records && <span role="status" className="sr-only">Refreshing catalog…</span>}
        {opening && <span role="status" className="sr-only">Opening record…</span>}
        {records && (isOverview
          ? <AdminOverview records={records} sections={sections} errors={errors} onBrowse={browse} />
          : !errors[section.id] && <AdminCatalogTable key={view.id} section={section} rows={records[section.id]}
            openingId={opening?.type === section.id ? opening.id : null}
            initialFilter={view.filter} initialQuery={view.query} busy={unavailable(section)}
            onView={id => navigateTo('university-detail', id)} onEdit={edit}
            onDelete={row => setEditor({ section, id: row.id, deleting: row })} />)}
      </div>
    </div>
    {editor && <RecordDialog editor={editor} universities={records.universities} onClose={() => setEditor(null)}
      onSaved={message => { setEditor(null); showToast(message); refresh(); }} />}
  </div>;
}
