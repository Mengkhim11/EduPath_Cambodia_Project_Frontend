import React from 'react';
import { useApp } from '../context/AppContext';
import { FavoriteButton } from './FavoriteButton';
import { Button } from './Button';

export function CardEvent({ event }) {
  const { openModal } = useApp();

  return (
    <div className="bg-white rounded-16 border border-[#e2ebf3] shadow-card hover:shadow-lg transition-all duration-300 flex flex-col overflow-hidden group">
      {/* Event Image & Date Badge */}
      <div className="relative h-[132px] w-full overflow-hidden bg-slate-100">
        {event.image && <img src={event.image} alt="" className="w-full h-full object-cover" />}

        {/* Event Date Block (Day + Month) */}
        <div className="absolute top-2.5 left-3 bg-[#006cf9] text-white rounded-8 px-2.5 py-1.5 flex flex-col items-center justify-center min-w-[50px] shadow-md">
          <span className="text-[20px] font-bold leading-tight">{event.day}</span>
          <span className="text-[11px] font-semibold tracking-wider uppercase">{event.month}</span>
        </div>

        <FavoriteButton type="events" item={event} />
      </div>

      {/* Content */}
      <div className="p-4 sm:p-5 flex flex-col gap-1.5 flex-1">
        <h3 
          onClick={() => openModal('event-detail', event)}
          className="text-[15px] font-semibold text-[#071b38] leading-[22px] hover:text-[#006cf9] cursor-pointer line-clamp-1"
        >
          {event.title}
        </h3>

        <p className="text-[13px] text-[#00a3b3] font-medium">
          {event.type}
        </p>

        <p className="text-[13px] leading-[19px] text-[#637b97] line-clamp-2">
          {event.description}
        </p>

        <p className="text-[12.5px] text-[#637b97] mb-2">
          {event.venue} · {event.time}
        </p>

        <Button
          label="View event"
          style="Secondary"
          className="w-full py-2.5 text-[14px] rounded-12 mt-auto"
          onClick={() => openModal('event-detail', event)}
        />
      </div>
    </div>
  );
}
