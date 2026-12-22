import React from 'react';

export function CatalogStatus({ loading, error, retry, empty, label }) {
  if (loading) return <p role="status" className="col-span-full text-sm text-slate-600">Loading {label}…</p>;
  if (error) return <div role="alert" className="col-span-full text-sm text-red-700">{error}{retry && (
    <button type="button" className="ml-3 underline" onClick={retry}>Try again</button>
  )}</div>;
  return empty ? <p className="col-span-full text-sm text-slate-600">No {label} match.</p> : null;
}
