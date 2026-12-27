import React from 'react';
import { Search } from 'lucide-react';

export function CatalogSearchInput({ label, value, onChange }) {
  return (
    <label className="relative block w-full sm:max-w-xs">
      <Search aria-hidden="true" size={18} className="pointer-events-none absolute left-3 top-3 text-[#637b97]" />
      <input type="search" aria-label={label} placeholder={label} maxLength={150}
        value={value} onChange={event => onChange(event.target.value)}
        className="w-full rounded-12 border border-[#e2ebf3] bg-white py-2.5 pl-10 pr-3 text-sm text-[#071b38]" />
    </label>
  );
}
