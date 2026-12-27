import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { catalogService, catalogTypes } from '../services/catalogService';
import { catalogSearchFields, rankSearch } from '../services/catalogSearch.js';
import { useCatalog } from '../hooks/useCatalog';
import { CatalogStatus } from './CatalogStatus';
import { useApp } from '../context/AppContext';
import { Button } from './Button';
import { BadgeTeal } from './Badge';
import { MajorDetailsDialog } from './MajorDetailsDialog';

async function loadSearchCatalog() {
  const groups = await Promise.all(catalogTypes.map(async type => {
    const rows = await catalogService.list(type, type === 'events' ? { status: 'active' } : {});
    return rows.map(row => ({ type, row }));
  }));
  return groups.flat();
}

export function Modal() {
  const { activeModal, modalData: selected, closeModal, navigateTo, openModal, currentUser, requireAuth } = useApp();
  const catalog = { 'scholarship-detail': 'scholarships', 'event-detail': 'events' }[activeModal];
  const id = selected?.id;
  const hasRecord = Boolean(catalog && /^[1-9]\d*$/.test(String(id)));
  const loadDetail = useCallback(() => catalogService.detail(catalog, id), [catalog, id]);
  const detail = useCatalog(loadDetail, hasRecord);
  const modalData = hasRecord ? (detail.loading || detail.error ? null : detail.items) : selected;
  const [registration, setRegistration] = useState(null);
  const registrationOwner = String(currentUser?.role).toLowerCase() === 'student' ? currentUser.id : null;
  const loadRegistration = useCallback(async () => (await catalogService.registration(id)).data, [id, registrationOwner]);
  const registrationStatus = useCatalog(loadRegistration, catalog === 'events' && hasRecord && Boolean(registrationOwner));
  const currentRegistration = registration && registration.id === id && registration.owner === registrationOwner ? registration : null;
  const registrationRecord = currentRegistration?.record || registrationStatus.items;
  const registered = ['registered', 'pending', 'attended'].includes(registrationRecord?.status);
  const [searchText, setSearchText] = useState('');
  const [query, setQuery] = useState('');
  const searchEnabled = activeModal === 'search-modal' && Boolean(query);
  const search = useCatalog(loadSearchCatalog, searchEnabled);
  const matches = useMemo(() => searchEnabled
    ? rankSearch(search.items, query, ({ type, row }) => catalogSearchFields(type, row)).slice(0, 16)
    : [], [searchEnabled, search.items, query]);

  useEffect(() => {
    if (activeModal === 'search-modal') {
      setSearchText('');
      setQuery('');
    }
  }, [activeModal]);

  if (!activeModal) return null;
  if (activeModal === 'major-detail') {
    return selected ? <MajorDetailsDialog key={selected.id} major={selected} /> : null;
  }

  const handleRegisterEvent = async (event) => {
    event.preventDefault();
    if (!registrationOwner || currentRegistration?.saving) return;
    setRegistration({ id, owner: registrationOwner, saving: true });
    try {
      const { data } = await catalogService.registration(id, 'POST');
      setRegistration({ id, owner: registrationOwner, record: data });
    } catch (error) {
      setRegistration({ id, owner: registrationOwner, error: error.message });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071b38]/60 backdrop-blur-sm animate-fadeIn">
      {/* Background click to dismiss */}
      <div className="fixed inset-0" onClick={closeModal} />

      <div className="relative bg-white rounded-20 shadow-2xl border border-[#e2ebf3] max-w-[620px] w-full max-h-[90vh] overflow-y-auto z-10 p-6 sm:p-8 animate-scaleUp">
        
        {/* Close button */}
        <button
          onClick={closeModal}
          className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 size-8 rounded-full flex items-center justify-center hover:bg-slate-100 transition-colors"
        >
          ✕
        </button>


        {hasRecord && <CatalogStatus loading={detail.loading} error={detail.error} retry={detail.retry} label="details" kind="detail" />}
        {/* 2. SCHOLARSHIP DETAIL MODAL */}
        {activeModal === 'scholarship-detail' && modalData && (
          <div className="flex flex-col gap-5">
            <div className="relative h-[160px] rounded-14 overflow-hidden -mt-2">
              <img hidden={!modalData.image} src={modalData.image} alt="" className="w-full h-full object-cover" />
              <div className="absolute top-3 left-3">
                <BadgeTeal label={modalData.badge} />
              </div>
            </div>

            <div>
              <h2 className="text-[22px] font-bold text-[#071b38]">
                {modalData.title}
              </h2>
              <p className="text-[14px] text-[#00a3b3] font-semibold mt-1">
                {modalData.meta} · {modalData.date}
              </p>
            </div>

            <div className="bg-[#f8fbfe] rounded-12 p-4 border border-[#e2ebf3]">
              <span className="text-[12px] font-bold text-[#637b97] uppercase tracking-wider block mb-1">
                Funding Coverage
              </span>
              <p className="text-[15px] font-bold text-[#006cf9]">
                {modalData.coverage}
              </p>
              <p className="text-[13px] text-slate-600 mt-2">
                <strong>Administering Body:</strong> {modalData.organization}
              </p>
              <p className="text-[13px] text-slate-600 mt-1">
                <strong>Eligibility:</strong> {modalData.eligibility}
              </p>
            </div>

            <div>
              <h4 className="text-[14px] font-bold text-[#071b38] mb-2">
                Application Checklist
              </h4>
              <ul className="flex flex-col gap-2">
                {(modalData.applicationProcess || []).map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-[13.5px] text-slate-700">
                    <span className="size-5 rounded-full bg-[#006cf9] text-white flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex gap-3 pt-2">
              {/^https?:\/\//i.test(modalData.application_link || '') ? (
                <a href={modalData.application_link} target="_blank" rel="noreferrer" className="rounded-12 bg-[#006cf9] px-4 py-3 text-white font-semibold">Apply on the official site</a>
              ) : <p className="text-sm text-slate-600">An application link is unavailable.</p>}
              <Button
                label="Close"
                style="Secondary"
                className="py-3 px-5 text-[14px]"
                onClick={closeModal}
              />
            </div>
          </div>
        )}

        {/* 3. EVENT DETAIL & REGISTRATION MODAL */}
        {activeModal === 'event-detail' && modalData && (
          <div className="flex flex-col gap-5">
            <div className="relative h-[150px] rounded-14 overflow-hidden -mt-2">
              <img hidden={!modalData.image} src={modalData.image} alt="" className="w-full h-full object-cover" />
              <div className="absolute top-3 left-3 bg-[#006cf9] text-white px-3 py-1 rounded-8 font-bold text-[13px]">
                {modalData.day} {modalData.month}
              </div>
            </div>

            <div>
              <h2 className="text-[22px] font-bold text-[#071b38]">
                {modalData.title}
              </h2>
              <p className="text-[14px] text-[#00a3b3] font-medium mt-1">
                {modalData.type} · {modalData.venue} ({modalData.time})
              </p>
            </div>

            <p className="text-[14px] text-slate-700 leading-relaxed">
              {modalData.description}
            </p>

            {modalData.agenda && (
              <div className="bg-[#f8fbfe] rounded-12 p-4 border border-[#e2ebf3]">
                <h4 className="text-[13px] font-bold text-[#637b97] uppercase tracking-wider mb-2">
                  Session Schedule
                </h4>
                <ul className="flex flex-col gap-1.5 text-[13px] text-[#071b38]">
                  {modalData.agenda.map((item, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#006cf9]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <CatalogStatus loading={registrationStatus.loading} error={registrationStatus.error} retry={registrationStatus.retry} label="registration" />
            {registered ? <p role="status" className="font-semibold text-teal-800">{registrationRecord.status === 'registered' ? 'You are registered.' : 'Registration status: ' + registrationRecord.status}</p>
              : !modalData.can_register ? <p className="text-sm text-slate-600">Registration is closed.</p>
              : registrationOwner ? (
                <form onSubmit={handleRegisterEvent} className="pt-3 border-t border-slate-100">
                  {currentRegistration?.error && <p role="alert" className="mb-2 text-sm text-red-700">{currentRegistration.error}</p>}
                  <Button type="submit" disabled={registrationStatus.loading}
                    busyLabel={currentRegistration?.saving && 'Registering…'} label="Register for this event" />
                </form>
              ) : currentUser ? <p className="text-sm text-slate-600">Event registration is available to student accounts.</p>
              : <Button label="Sign in to register" onClick={() => {
                closeModal();
                requireAuth(null, 'Please sign in to register for this event.');
              }} />}
          </div>
        )}

        {activeModal === 'search-modal' && (
          <div className="flex flex-col gap-4">
            <h3 className="text-xl font-bold">Search EduPath</h3>
            <form className="flex gap-2" onSubmit={event => { event.preventDefault(); setQuery(searchText.trim()); }}>
              <input aria-label="Search universities, majors, scholarships and events" autoFocus value={searchText} maxLength={150}
                onChange={event => setSearchText(event.target.value)} type="search" className="min-w-0 flex-1 rounded-10 border px-3" />
              <Button type="submit" label="Search" disabled={!searchText.trim()} />
            </form>
            <CatalogStatus {...search} empty={Boolean(query && !matches.length)} label="results" kind="list" />
            {matches.map(({ type, row }) => (
              <button type="button" key={type + ':' + row.id} className="rounded-10 border px-3 py-2 text-left hover:bg-sky-50"
                onClick={() => {
                  if (type === 'universities') { closeModal(); navigateTo('university-detail', row.id); }
                  else openModal({ majors: 'major-detail', scholarships: 'scholarship-detail', events: 'event-detail' }[type], row);
                }}>
                <span className="block text-xs capitalize text-slate-500">{type}</span>
                {row.name || row.title}
              </button>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
