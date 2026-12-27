import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { CardUniversity } from '../components/CardUniversity';
import { CardMajor } from '../components/CardMajor';
import { CardScholarship } from '../components/CardScholarship';
import { CardEvent } from '../components/CardEvent';
import { Button } from '../components/Button';
import { CatalogStatus } from '../components/CatalogStatus';
import { CatalogSearchInput } from '../components/CatalogSearchInput';
import { catalogEntity, catalogTypes } from '../services/catalogService';
import { catalogSearchFields, rankSearch } from '../services/catalogSearch.js';

export function FavoritesPage() {
  const { favorites, favoritesError, favoritesLoading, retryFavorites, navigateTo } = useApp();
  const [activeTab, setActiveTab] = useState('all');
  const [query, setQuery] = useState('');
  const counts = Object.fromEntries(catalogTypes.map(type => [type, (favorites[type] || []).length]));
  const matches = Object.fromEntries(catalogTypes.map(type => [
    type, rankSearch(favorites[type] || [], query, row => catalogSearchFields(type, row)),
  ]));
  const { universities: savedUniversities, majors: savedMajors, scholarships: savedScholarships, events: savedEvents } = matches;

  const totalCount = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const visibleCount = activeTab === 'all'
    ? Object.values(matches).reduce((sum, items) => sum + items.length, 0)
    : matches[activeTab].length;

  return (
    <div className="flex flex-col w-full min-h-[80vh]">
      {/* Intro */}
      <section className="bg-[#eaf7ff] border-b border-[#e2ebf3] py-12 px-6 sm:px-12 lg:px-16">
        <div className="max-w-[1440px] mx-auto flex flex-col gap-4">
          <span className="text-[13px] font-bold uppercase tracking-wider text-[#00a3b3]">
            SAVED SHORTLIST
          </span>
          <h1 className="text-[36px] sm:text-[46px] font-bold text-[#071b38] leading-tight">
            Your Education Shortlist
          </h1>
          <p className="text-[16px] text-[#071b38]/80 max-w-[760px]">
            Keep track of universities you love, prospective majors, upcoming admission deadlines, and scholarship opportunities.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-[1440px] mx-auto px-6 sm:px-12 lg:px-16 py-10 flex flex-col gap-8 w-full flex-1">
        {totalCount > 0 && <CatalogSearchInput label="Search saved items" value={query} onChange={setQuery} />}
        {/* Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar border-b border-[#e2ebf3]">
          {[
            { id: 'all', label: `All Items (${totalCount})` },
            { id: 'universities', label: `Universities (${counts.universities})` },
            { id: 'majors', label: `Majors (${counts.majors})` },
            { id: 'scholarships', label: `Scholarships (${counts.scholarships})` },
            { id: 'events', label: `Events (${counts.events})` }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-2.5 rounded-12 text-[14px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-[#006cf9] text-white shadow-sm'
                  : 'text-[#637b97] hover:text-[#071b38] hover:bg-slate-100'
              }`}
            >
              {favoritesLoading ? tab.label.split(' (')[0] : tab.label}
            </button>
          ))}
        </div>

        {(favoritesLoading || favoritesError) && (
          <div className={activeTab === 'majors' ? 'grid gap-6 md:grid-cols-3' : 'grid gap-6 sm:grid-cols-2 lg:grid-cols-4'}>
            <CatalogStatus loading={favoritesLoading} error={favoritesError} retry={retryFavorites} label="saved items"
              kind={catalogEntity[activeTab] || 'university'} count={activeTab === 'majors' ? 3 : 4} />
          </div>
        )}

        {totalCount > 0 && Boolean(query.trim()) && !visibleCount && !favoritesLoading && !favoritesError && (
          <CatalogStatus empty label="saved items" />
        )}

        {totalCount === 0 && !favoritesLoading && !favoritesError ? (
          <div className="bg-white rounded-20 p-12 border border-[#e2ebf3] text-center flex flex-col items-center justify-center gap-4 my-8">
            <div className="size-16 rounded-full bg-[#eaf7ff] flex items-center justify-center">
              <img src="/assets/nav-favorites.svg" alt="Favorites" className="size-8 opacity-60" />
            </div>
            <h3 className="text-[20px] font-bold text-[#071b38]">Your shortlist is empty</h3>
            <p className="text-[14px] text-[#637b97] max-w-[400px]">
              Explore universities, majors, or scholarships and click the bookmark icon to save them here.
            </p>
            <Button
              label="Explore Universities"
              style="Primary"
              className="mt-2"
              onClick={() => navigateTo('universities')}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-10">
            {/* Universities */}
            {(activeTab === 'all' || activeTab === 'universities') && savedUniversities.length > 0 && (
              <section className="flex flex-col gap-4">
                <h3 className="text-[20px] font-bold text-[#071b38]">Universities</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {savedUniversities.map(u => (
                    <CardUniversity key={u.id} university={u} />
                  ))}
                </div>
              </section>
            )}

            {/* Majors */}
            {(activeTab === 'all' || activeTab === 'majors') && savedMajors.length > 0 && (
              <section className="flex flex-col gap-4">
                <h3 className="text-[20px] font-bold text-[#071b38]">Majors</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {savedMajors.map(m => (
                    <CardMajor key={m.id} major={m} />
                  ))}
                </div>
              </section>
            )}

            {/* Scholarships */}
            {(activeTab === 'all' || activeTab === 'scholarships') && savedScholarships.length > 0 && (
              <section className="flex flex-col gap-4">
                <h3 className="text-[20px] font-bold text-[#071b38]">Scholarships</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {savedScholarships.map(s => (
                    <CardScholarship key={s.id} scholarship={s} />
                  ))}
                </div>
              </section>
            )}

            {/* Events */}
            {(activeTab === 'all' || activeTab === 'events') && savedEvents.length > 0 && (
              <section className="flex flex-col gap-4">
                <h3 className="text-[20px] font-bold text-[#071b38]">Events</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {savedEvents.map(e => (
                    <CardEvent key={e.id} event={e} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
