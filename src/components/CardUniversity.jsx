import React from 'react';
import { useApp } from '../context/AppContext';
import { FavoriteButton } from './FavoriteButton';
import { BadgeTeal, BadgeInfo } from './Badge';
import { Button } from './Button';

export function CardUniversity({ university }) {
  const { navigateTo } = useApp();

  return (
    <div className="bg-white rounded-16 border border-[#e2ebf3] shadow-card hover:shadow-lg transition-all duration-300 flex flex-col overflow-hidden group">
      {/* Campus Image Header */}
      <div className="relative h-[180px] w-full overflow-hidden bg-slate-100">
        {!university.image ? (
          <div className="grid h-full place-items-center bg-[#eaf7ff]" aria-hidden="true">
            <img src="/assets/icon-cap.svg" alt="" className="size-12 opacity-60" />
          </div>
        ) : (
          <img
            src={university.image}
            alt={university.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        )}
        <FavoriteButton type="universities" item={university} />
      </div>

      {/* Card Content */}
      <div className="p-4 sm:p-5 flex flex-col gap-2.5 flex-1">
        {/* University Identity */}
        <div className="flex items-start gap-2.5">
          <div className="size-10 rounded-full bg-[#eaf7ff] flex items-center justify-center shrink-0">
            <img src="/assets/icon-cap.svg" alt="Cap" className="size-5" />
          </div>
          <h3 
            onClick={() => navigateTo('university-detail', university.id)}
            className="text-[15px] font-semibold text-[#071b38] leading-[22px] hover:text-[#006cf9] cursor-pointer line-clamp-2"
          >
            {university.name}
          </h3>
        </div>

        {/* Location */}
        <p className="text-[13px] text-[#637b97] flex items-center gap-1.5">
          <span>{university.location}</span>
        </p>

        {/* Tags */}
        <div className="flex items-center gap-1.5 pt-0.5">
          <BadgeTeal label={university.type} />
          {university.ranking && <BadgeInfo label={university.ranking} />}
        </div>

        {/* Description */}
        <p className="text-[13px] leading-[20px] text-[#637b97] line-clamp-2 flex-1">
          {university.description}
        </p>

        {/* Card Actions */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <button 
            onClick={() => navigateTo('university-detail', university.id)}
            className="text-[13px] font-medium text-[#071b38] hover:text-[#006cf9] flex items-center gap-1.5 cursor-pointer"
          >
            <img src="/assets/icon-cap.svg" alt="Cap" className="size-4 opacity-75" />
            <span>Explore programs</span>
          </button>

          <Button
            label="View university"
            style="Secondary"
            className="py-2 px-3 text-[13px] rounded-10"
            onClick={() => navigateTo('university-detail', university.id)}
          />
        </div>
      </div>
    </div>
  );
}
