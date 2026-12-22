import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CardMajor } from '../components/CardMajor';
import { BannerAiGuidance } from '../components/BannerAiGuidance';
import { catalogService } from '../services/catalogService';
import { useCatalog } from '../hooks/useCatalog';
import { CatalogStatus } from '../components/CatalogStatus';

const loadMajors = () => catalogService.list('majors');
const pageSize = 18;
const focusStyle = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#006cf9]';

export function MajorsPage() {
  const result = useCatalog(loadMajors);
  const { searchQuery, setSearchQuery } = useApp();
  const [degree, setDegree] = useState('');
  const [page, setPage] = useState(1);
  const resultsHeading = useRef(null);
  const searchInput = useRef(null);
  const degrees = [...new Set(result.items.map(major => major.degree).filter(Boolean))].sort();
  const query = searchQuery.trim().toLowerCase();
  const matches = result.items.filter(major => (!degree || major.degree === degree) && (
    !query || [major.name, major.description, ...major.universitiesOffering]
      .some(text => text.toLowerCase().includes(query))
  ));
  const totalPages = Math.ceil(matches.length / pageSize);
  const currentPage = Math.min(page, totalPages || 1);
  const offset = (currentPage - 1) * pageSize;
  const visible = matches.slice(offset, offset + pageSize);

  function updateSearch(value) {
    setSearchQuery(value);
    setPage(1);
  }

  function changePage(nextPage) {
    setPage(nextPage);
    resultsHeading.current?.focus({ preventScroll: true });
    resultsHeading.current?.scrollIntoView({ block: 'start' });
  }

  return (
    <div className="bg-[#f8fbfe]">
      <header className="border-b border-[#dce8f4] bg-[#eaf7ff]">
        <div className="mx-auto max-w-[1280px] px-5 pb-8 pt-10 sm:px-10 sm:pb-10 sm:pt-14 lg:px-12">
          <h1 className="text-4xl font-bold tracking-tight text-[#071b38] sm:text-5xl">Explore majors</h1>
          <p className="mt-3 max-w-[58ch] text-base leading-7 text-[#395574]">
            Find a major that interests you and see which Cambodian universities offer it.
          </p>
          <div className="mt-6 grid max-w-3xl gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,auto)]">
            <div>
              <label htmlFor="major-search" className="mb-1.5 block text-sm font-semibold text-[#173656]">Search majors</label>
              <div className="flex h-12 items-center gap-2 rounded-12 border border-[#b7cde3] bg-white pl-3.5 focus-within:border-[#006cf9] focus-within:ring-1 focus-within:ring-[#006cf9]">
                <Search className="size-5 shrink-0 text-[#4e6a88]" aria-hidden="true" />
                <input id="major-search" ref={searchInput} type="text" value={searchQuery} onChange={event => updateSearch(event.target.value)}
                  placeholder="Try Computer Science or a university" className="h-full min-w-0 flex-1 bg-transparent text-sm text-[#071b38] placeholder:text-[#536e89] focus:outline-none" />
                {searchQuery && <button type="button" aria-label="Clear search" onClick={() => { updateSearch(''); searchInput.current?.focus(); }}
                  className={`mr-1 grid size-10 shrink-0 place-items-center rounded-10 text-[#395574] hover:bg-[#eaf7ff] ${focusStyle}`}><X className="size-4" aria-hidden="true" /></button>}
              </div>
            </div>
            <div>
              <label htmlFor="major-degree" className="mb-1.5 block text-sm font-semibold text-[#173656]">Degree level</label>
              <select id="major-degree" value={degree} onChange={event => { setDegree(event.target.value); setPage(1); }}
                className={`h-12 w-full rounded-12 border border-[#b7cde3] bg-white px-3 text-sm font-medium text-[#173656] ${focusStyle}`}>
                <option value="">All degree levels</option>
                {degrees.map(level => <option key={level} value={level}>{level}</option>)}
              </select>
            </div>
          </div>
        </div>
      </header>

      <section aria-labelledby="major-results" className="mx-auto max-w-[1280px] px-5 py-7 sm:px-10 sm:py-9 lg:px-12">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="major-results" ref={resultsHeading} tabIndex={-1} className="scroll-mt-24 text-xl font-bold text-[#071b38]">Major directory</h2>
          {!result.loading && !result.error && <p aria-live="polite" className="text-sm tabular-nums text-[#395574]">
            {matches.length ? `${offset + 1}–${offset + visible.length} of ${matches.length} majors` : '0 majors found'}
          </p>}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <CatalogStatus {...result} empty={false} label="majors" kind="major" count={pageSize} />
          {visible.map(major => <CardMajor key={major.id} major={major} />)}
          {!result.loading && !result.error && !matches.length && (
            <div className="col-span-full rounded-16 border border-[#dce8f4] bg-white px-5 py-8">
              <p className="font-semibold text-[#071b38]">No majors match your filters.</p>
              {(query || degree) && <button type="button" onClick={() => { updateSearch(''); setDegree(''); searchInput.current?.focus(); }}
                className={`mt-3 rounded text-sm font-semibold text-[#005acb] underline underline-offset-4 ${focusStyle}`}>Clear filters</button>}
            </div>
          )}
        </div>
        {totalPages > 1 && <nav aria-label="Major results pages" className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={() => changePage(currentPage - 1)} disabled={currentPage === 1}
            className={`inline-flex min-h-11 items-center gap-1 rounded-10 border border-[#cbdcec] bg-white px-2.5 text-sm font-semibold text-[#173656] enabled:hover:bg-[#eaf7ff] disabled:opacity-50 ${focusStyle}`}><ChevronLeft className="size-4" aria-hidden="true" /> Previous</button>
          <span className="text-sm tabular-nums text-[#395574]">Page {currentPage} of {totalPages}</span>
          <button type="button" onClick={() => changePage(currentPage + 1)} disabled={currentPage === totalPages}
            className={`inline-flex min-h-11 items-center gap-1 rounded-10 border border-[#cbdcec] bg-white px-2.5 text-sm font-semibold text-[#173656] enabled:hover:bg-[#eaf7ff] disabled:opacity-50 ${focusStyle}`}>Next <ChevronRight className="size-4" aria-hidden="true" /></button>
        </nav>}
        <BannerAiGuidance className="mt-10" />
      </section>
    </div>
  );
}
