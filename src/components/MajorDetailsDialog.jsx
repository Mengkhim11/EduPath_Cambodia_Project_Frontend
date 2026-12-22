import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ArrowUpRight, Building2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useCatalog } from '../hooks/useCatalog';
import { catalogService } from '../services/catalogService';
import { CatalogStatus } from './CatalogStatus';

const initialSchoolCount = 6;

export function MajorDetailsDialog({ major }) {
  const { closeModal, navigateTo } = useApp();
  const dialogRef = useRef(null);
  const titleId = useId();
  const [showMoreSchools, setShowMoreSchools] = useState(false);
  const [showFullOverview, setShowFullOverview] = useState(false);
  const hasId = /^[1-9]\d*$/.test(String(major.id));
  const load = useCallback(() => catalogService.detail('majors', major.id), [major.id]);
  const result = useCatalog(load, hasId);
  const detail = hasId && !result.loading && !result.error ? result.items : major;
  const overview = (detail.overview || detail.description || '').trim();
  const longOverview = overview.length > 300;
  const shortOverview = longOverview ? overview.slice(0, 300).replace(/\s+\S*$/, '') + '…' : overview;
  const schools = [...(detail.universities || [])].sort((a, b) => a.name.localeCompare(b.name));
  const displayedSchools = showMoreSchools ? schools : schools.slice(0, initialSchoolCount);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => { dialog.close(); };
  }, []);

  return (
    <dialog ref={dialogRef} aria-labelledby={titleId} onCancel={event => { event.preventDefault(); closeModal(); }}
      onClick={event => { if (event.target === event.currentTarget) closeModal(); }}
      className="m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_1.5rem)] max-w-[600px] overflow-y-auto overscroll-contain rounded-16 bg-white p-0 text-[#071b38] shadow-2xl backdrop:bg-[#071b38]/55 sm:w-[calc(100%_-_3rem)]">
      <div>
        <header className="relative border-b border-[#dce8f4] bg-[#eaf7ff] px-5 py-5 pr-16 sm:px-7 sm:py-6 sm:pr-16">
          {detail.degree && <p className="mb-1 text-sm font-semibold text-[#355b81]">{detail.degree}</p>}
          <h2 id={titleId} className="break-words text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{detail.name}</h2>
          <button type="button" autoFocus aria-label="Close major details" onClick={closeModal}
            className="absolute right-2 top-2 grid size-11 place-items-center rounded-10 text-[#395574] hover:bg-white/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#006cf9] sm:right-3 sm:top-3">
            <X className="size-5" aria-hidden="true" />
          </button>
        </header>
        <div className="space-y-5 px-5 py-5 sm:px-7">
          {overview && <section aria-label="Major overview">
            <p className="whitespace-pre-line text-sm leading-6 text-[#395574]">{showFullOverview ? overview : shortOverview}</p>
            {longOverview && <button type="button" aria-expanded={showFullOverview} onClick={() => setShowFullOverview(value => !value)}
              className="mt-1 min-h-9 rounded text-sm font-semibold text-[#005acb] underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#006cf9]">{showFullOverview ? 'Show less' : 'Read full overview'}</button>}
          </section>}
          <section aria-label="Universities offering this major">
            <h3 className="mb-2 flex items-center gap-2 text-base font-bold"><Building2 className="size-4 text-[#005acb]" aria-hidden="true" /> Where to study</h3>
            <CatalogStatus loading={result.loading && !schools.length} error={result.error} retry={result.retry} label="universities" kind="list" />
            {!result.loading && !result.error && !schools.length && <p className="text-sm leading-6 text-[#395574]">EduPath has no university listings for this major yet.</p>}
            {displayedSchools.length > 0 && <ul className="divide-y divide-[#e4eef7] overflow-hidden rounded-12 border border-[#d5e3f1]">
              {displayedSchools.map(school => (
                <li key={school.id}>
                  <a href={`/universities/${encodeURIComponent(school.id)}`} onClick={event => {
                    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                    event.preventDefault();
                    closeModal();
                    navigateTo('university-detail', school.id);
                  }} className="flex min-h-12 items-center justify-between gap-3 px-3.5 py-2.5 text-[#071b38] hover:bg-[#f0f8ff] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#006cf9]">
                    <span className="min-w-0 break-words"><span className="block text-sm font-semibold">{school.name}</span>
                      {school.province && <span className="block text-xs leading-5 text-[#395574]">{school.province}</span>}
                    </span>
                    <ArrowUpRight className="size-4 shrink-0 text-[#005acb]" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>}
            {schools.length > initialSchoolCount && <button type="button" aria-expanded={showMoreSchools} onClick={() => setShowMoreSchools(value => !value)}
              className="mt-2 min-h-11 rounded-10 px-2 text-sm font-semibold text-[#005acb] hover:bg-[#eaf7ff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#006cf9]">
              {showMoreSchools ? 'Show fewer universities' : `Show all ${schools.length} universities`}
            </button>}
          </section>
        </div>
      </div>
    </dialog>
  );
}
