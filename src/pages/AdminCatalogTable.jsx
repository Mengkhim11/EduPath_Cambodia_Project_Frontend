import React, { useEffect, useState } from 'react';
import { Building2, ChevronLeft, ChevronRight, ExternalLink, Pencil, Search, Trash2 } from 'lucide-react';
import { universityService } from '../services/universityService';
import { Spinner } from '../components/Loading';

const pageSize = 10;
const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Phnom_Penh' });
const formatDate = value => value ? date.format(new Date(value)) : '';
const columns = {
  universities: ['University', 'Location', 'Type', 'Website'],
  majors: ['Major', 'Degree', 'Universities offering'],
  scholarships: ['Scholarship', 'Country & funding', 'Deadline', 'Status'],
  events: ['Event', 'Date & venue', 'Category', 'Status'],
};

function filterValues(type, row) {
  if (type === 'universities') return [row.type, row.province, row.isFeatured && 'Featured'];
  if (type === 'majors') return [row.degree];
  if (type === 'events') return [row.status, row.category];
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Phnom_Penh' });
  return [row.status, row.fundingType, row.status === 'active' && row.deadline >= today &&
    row.deadline.slice(0, 7) === today.slice(0, 7) && 'Closing this month'];
}

export function UniversityThumbnail({ school }) {
  const [failed, setFailed] = useState(false);
  return school.image && !failed
    ? <img src={school.image} alt="" onError={() => setFailed(true)} loading="lazy" className="h-10 w-14 shrink-0 rounded-lg bg-blue-50 object-cover" />
    : <span className="grid h-10 w-14 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-600"><Building2 size={19} /></span>;
}

function Tag({ value }) {
  const color = ['active', 'Public'].includes(value) ? 'bg-teal-50 text-teal-800'
    : ['inactive', 'cancelled', 'expired'].includes(value) ? 'bg-slate-100 text-slate-600'
    : 'bg-blue-50 text-blue-700';
  return <span className={'inline-block rounded-full px-2.5 py-1 text-xs font-medium capitalize ' + color}>{value || '—'}</span>;
}

function Details({ type, row }) {
  switch (type) {
    case 'universities':
      return <><td>{row.province}</td><td><Tag value={row.type} /></td>
        <td>{/^https?:\/\//i.test(row.website) ? <a className="text-blue-600 hover:underline" href={row.website}
          target="_blank" rel="noreferrer">Website <ExternalLink size={13} className="inline" /></a> : '—'}</td></>;
    case 'majors':
      return <><td>{row.degree || '—'}</td><td>{row.universitiesOffering.length}</td></>;
    case 'scholarships':
      return <><td>{[row.country, row.fundingType].filter(Boolean).join(' · ')}</td>
        <td>{formatDate(row.deadline) || '—'}</td><td><Tag value={row.status} /></td></>;
    case 'events':
      return <><td>{formatDate(row.date)} · {row.time}<small>{row.venue}</small></td>
        <td>{row.category}</td><td><Tag value={row.status} /></td></>;
  }
}

export function AdminCatalogTable({ section, rows, initialFilter, initialQuery, onEdit, onDelete, onView, busy, openingId }) {
  const { id: type, label, icon: Icon } = section;
  const [query, setQuery] = useState(initialQuery);
  const [filter, setFilter] = useState(initialFilter);
  const [page, setPage] = useState(1);
  const [deleteNotice, setDeleteNotice] = useState(null);
  useEffect(() => {
    if (type !== 'universities' || !rows.length) return;
    let active = true;
    setDeleteNotice(null);
    universityService.checkDeletion(rows[0].id).then(
      () => { if (active) setDeleteNotice(''); },
      error => { if (active) setDeleteNotice(error.message); }
    );
    return () => { active = false; };
  }, [type, rows]);
  const filters = [...new Set(rows.flatMap(row => filterValues(type, row)).filter(Boolean))].sort();
  const selected = filters.includes(filter) ? filter : '';
  const search = query.trim().toLowerCase();
  const matches = rows.filter(row => {
    if (selected && !filterValues(type, row).includes(selected)) return false;
    return !search || [row.name, row.title, row.shortName, row.province, row.provider, row.country, row.organizer,
      row.location, row.degree, row.category, row.website, ...(row.universitiesOffering || [])]
      .some(text => text?.toLowerCase().includes(search));
  });
  const totalPages = Math.ceil(matches.length / pageSize);
  const current = Math.min(page, totalPages || 1);
  const start = (current - 1) * pageSize;
  const visible = matches.slice(start, start + pageSize);
  const changePage = next => {
    setPage(next);
    window.scrollTo({ top: 0 });
  };

  return <section className="admin-panel overflow-hidden">
    <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
      <label className="relative w-full sm:max-w-sm">
        <Search size={17} className="absolute left-3 top-3 text-slate-400" />
        <input type="search" aria-label={'Search ' + label} placeholder={'Search ' + label.toLowerCase() + '…'}
          className="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm"
          value={query} onChange={e => { setQuery(e.target.value); setPage(1); }} />
      </label>
      <select aria-label={'Filter ' + label} value={selected} onChange={e => { setFilter(e.target.value); setPage(1); }}
        className="h-10 max-w-full rounded-lg border border-slate-200 bg-white px-3 text-sm capitalize text-slate-600">
        <option value="">All {label.toLowerCase()}</option>
        {filters.map(value => <option key={value} value={value}>{value}</option>)}
      </select>
    </div>
    {deleteNotice && <p role="status" className="mx-5 mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{deleteNotice}</p>}
    {visible.length ? <>
      <div className="overflow-x-auto">
        <table className="admin-table">
          <thead><tr>{columns[type].map(title => <th scope="col" key={title}>{title}</th>)}<th scope="col" className="text-right">Actions</th></tr></thead>
          <tbody>{visible.map(row => {
            const title = row.name || row.title;
            return <tr key={row.id}>
              <td>
                <div className="flex items-center gap-3">
                  {type === 'universities' && <UniversityThumbnail school={row} />}
                  <div className="min-w-36 max-w-sm break-words">
                    <strong className="font-semibold text-slate-900">{title}</strong>
                    <small>{row.shortName || row.organizer || row.provider}</small>
                  </div>
                </div>
              </td>
              <Details type={type} row={row} />
              <td>
                <div className="flex justify-end gap-1">
                  {type === 'universities' && <button className="admin-icon" title="View details" aria-label={'View ' + title} onClick={() => onView(row.id)}><ExternalLink size={16} /></button>}
                  <button className="admin-icon" title="Edit" disabled={busy} aria-label={'Edit ' + title} onClick={() => onEdit(row.id)}>
                    {openingId === row.id ? <Spinner className="size-4 text-blue-700" /> : <Pencil size={16} />}
                  </button>
                  <button className="admin-icon admin-delete" title={deleteNotice || (type === 'universities' && deleteNotice === null ? 'Checking deletion support…' : 'Delete')}
                    disabled={busy || (type === 'universities' && deleteNotice !== '')} aria-label={'Delete ' + title} onClick={() => onDelete(row)}><Trash2 size={16} /></button>
                </div>
              </td>
            </tr>;
          })}</tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-[13px] text-slate-500">
        <span>{start + 1}–{start + visible.length} of {matches.length}</span>
        <div className="flex items-center gap-3">
          <button className="admin-icon" disabled={current === 1} aria-label="Previous page" onClick={() => changePage(current - 1)}><ChevronLeft size={17} /></button>
          Page {current} of {totalPages}
          <button className="admin-icon" disabled={current === totalPages} aria-label="Next page" onClick={() => changePage(current + 1)}><ChevronRight size={17} /></button>
        </div>
      </div>
    </> : <div className="border-t border-slate-100 px-4 py-16 text-center">
      <Icon size={32} className="mx-auto mb-4 text-blue-500" />
      <h2>{rows.length ? 'No matches found' : 'No ' + label.toLowerCase() + ' yet'}</h2>
      {rows.length ? <button onClick={() => { setQuery(''); setFilter(''); setPage(1); }} className="mt-2 text-sm font-semibold text-blue-600">Clear filters</button>
        : <p className="mt-2 text-sm text-slate-500">Use “Add {section.singular}” to create the first entry.</p>}
    </div>}
  </section>;
}
