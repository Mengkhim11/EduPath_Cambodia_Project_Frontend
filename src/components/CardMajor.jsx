import React from 'react';
import { ArrowUpRight, Bookmark, Building2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function CardMajor({ major }) {
  const { openModal, isFavorite, toggleFavorite } = useApp();
  const saved = isFavorite('majors', major.id);
  const schoolCount = major.universities?.length ?? major.universitiesOffering?.length;

  return (
    <article className="group relative flex min-w-0 flex-col overflow-hidden rounded-16 border border-[#d5e3f1] bg-white transition-colors hover:border-[#7eade3] focus-within:border-[#006cf9] motion-reduce:transition-none">
      <div className="flex min-h-24 flex-1 flex-col justify-center px-4 py-4 pr-16 sm:px-5 sm:pr-16">
        {major.degree && <span className="mb-1 text-xs font-semibold text-[#355b81]">{major.degree}</span>}
        <h3 className="break-words text-lg font-bold leading-6 text-[#071b38] group-hover:text-[#005acb]">{major.name}</h3>
      </div>
      <div className="flex min-h-11 items-center justify-between gap-3 border-t border-[#e4eef7] bg-[#f5faff] px-4 py-2 text-sm font-medium text-[#2f5477] sm:px-5">
        <span className="flex items-center gap-2">
          <Building2 className="size-4 shrink-0" aria-hidden="true" />
          {schoolCount == null ? 'View details' : schoolCount === 0 ? 'No schools listed' : `${schoolCount} ${schoolCount === 1 ? 'university' : 'universities'}`}
        </span>
        <ArrowUpRight className="size-4 shrink-0 text-[#005acb]" aria-hidden="true" />
      </div>
      <button type="button" aria-label={`View ${major.name} details`} aria-haspopup="dialog" onClick={() => openModal('major-detail', major)}
        className="absolute inset-0 cursor-pointer rounded-16 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#006cf9]" />
      <button type="button" aria-label={`Save ${major.name}`} aria-pressed={saved} onClick={() => toggleFavorite('majors', major.id)}
        className={`absolute right-2.5 top-2.5 grid size-11 place-items-center rounded-10 hover:bg-[#eaf7ff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#006cf9] ${saved ? 'text-[#005acb]' : 'text-[#526e8c]'}`}>
        <Bookmark className={`size-[18px] ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
      </button>
    </article>
  );
}
