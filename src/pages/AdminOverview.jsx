import React from 'react';
import { ArrowRight, ArrowUpRight, MapPin } from 'lucide-react';
import { UniversityThumbnail } from './AdminCatalogTable';

function UniversityCharts({ schools, onBrowse }) {
  const counts = new Map();
  let publicCount = 0;
  for (const school of schools) {
    counts.set(school.province, (counts.get(school.province) || 0) + 1);
    if (school.type === 'Public') publicCount++;
  }
  const locations = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const distribution = [
    ['Private', schools.length - publicCount, '#2563eb'],
    ['Public', publicCount, '#14b8a6'],
  ];
  const featured = schools.filter(school => school.isFeatured);
  const first = featured.length ? featured : schools.slice(0, 4);

  return <>
    <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
      <section className="admin-panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2>Universities by location</h2>
          <span className="flex items-center gap-1 text-xs text-slate-500"><MapPin size={14} />{locations.length} locations</span>
        </div>
        <div className="mt-5 space-y-3">
          {locations.slice(0, 5).map(([location, count]) =>
            <button key={location} onClick={() => onBrowse('universities', location)}
              className="group grid w-full grid-cols-[7.5rem_1fr_2rem] items-center gap-2 text-left text-[13px] font-medium text-slate-600 hover:text-blue-700">
              <span>{location}</span>
              <span className="h-2.5 overflow-hidden rounded-full bg-blue-50">
                <span className="block h-full rounded-full bg-blue-500 group-hover:bg-blue-600"
                  style={{ width: (count / locations[0][1]) * 100 + '%' }} />
              </span>
              <span className="text-right font-semibold tabular-nums text-slate-800">{count}</span>
            </button>)}
        </div>
      </section>
      <section className="admin-panel p-5 sm:p-6">
        <h2>Institution type</h2>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-5 sm:gap-8 lg:gap-4 xl:gap-8">
          <div className="grid size-36 shrink-0 place-items-center rounded-full"
            style={{ background: 'conic-gradient(#2563eb 0 ' + distribution[0][1] / schools.length * 100 + '%, #14b8a6 0)' }}>
            <div className="flex size-[108px] flex-col items-center justify-center rounded-full bg-white">
              <strong className="text-3xl tracking-tight">{schools.length}</strong>
              <span className="text-xs text-slate-500">Universities</span>
            </div>
          </div>
          <div className="space-y-4">
            {distribution.map(([type, count, color]) => <button key={type} onClick={() => onBrowse('universities', type)}
              className="block text-left text-[13px] text-slate-600 hover:text-blue-700">
              <span className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: color }} />{type}</span>
              <strong className="ml-[18px] mr-2 text-lg text-slate-900">{count}</strong>
              {Math.round(count / schools.length * 100)}%
            </button>)}
          </div>
        </div>
      </section>
    </div>
    <section className="admin-panel">
      <div className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6">
        <h2>{featured.length ? 'Featured universities' : 'University directory'}</h2>
        <button className="flex shrink-0 items-center gap-1 text-sm font-semibold text-blue-600 hover:underline" onClick={() => onBrowse('universities')}>
          View all <ArrowRight size={16} />
        </button>
      </div>
      {first.slice(0, 4).map(school =>
        <button key={school.id} onClick={() => onBrowse('universities', '', school.name)}
          className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 border-t border-slate-100 px-5 py-3 text-left text-sm last:rounded-b-2xl hover:bg-slate-50 sm:grid-cols-[auto_1fr_22%_14%_auto] sm:px-6">
          <UniversityThumbnail school={school} />
          <span className="font-semibold">{school.name}</span>
          <span className="hidden text-slate-500 sm:block">{school.province}</span>
          <span className="hidden text-slate-500 sm:block">{school.type}</span>
          <ArrowUpRight size={16} className="text-slate-400" />
        </button>)}
    </section>
  </>;
}

export function AdminOverview({ sections, records, errors, onBrowse }) {
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Phnom_Penh' });
  const closing = records.scholarships.filter(item => item.status === 'active' &&
    item.deadline >= today && item.deadline.slice(0, 7) === today.slice(0, 7));
  return <>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:gap-5">
      {sections.map(({ id, label, icon: Icon, color }) =>
        <button key={id} onClick={() => onBrowse(id)} className="admin-panel group flex flex-col items-start gap-3 p-4 text-left hover:border-blue-300 hover:shadow-md xl:p-5">
          <span className="flex w-full items-center justify-between">
            <span className={'grid size-10 place-items-center rounded-xl ' + color}><Icon size={21} /></span>
            <ArrowUpRight size={17} className="text-slate-400 group-hover:text-blue-600" />
          </span>
          <span>
            <strong className="block text-3xl tracking-tight tabular-nums">{errors[id] ? '—' : records[id].length}</strong>
            <span className="text-sm font-medium text-slate-500">{label}</span>
          </span>
        </button>)}
    </div>
    {closing.length > 0 && <button className="admin-panel p-4 text-left text-sm font-medium text-blue-700"
      onClick={() => onBrowse('scholarships', 'Closing this month')}>Scholarships closing this month ({closing.length}) →</button>}
    {records.universities.length > 0 && <UniversityCharts schools={records.universities} onBrowse={onBrowse} />}
  </>;
}
