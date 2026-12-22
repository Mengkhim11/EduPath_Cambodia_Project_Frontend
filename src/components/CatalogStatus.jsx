import React from 'react';
import { CatalogLoading } from './Loading';

export function CatalogStatus({ loading, error, retry, empty, label, kind, count }) {
  if (loading) return <CatalogLoading label={label} kind={kind} count={count} />;
  if (error) return <div role="alert" className="col-span-full text-sm text-red-700">{error}{retry && (
    <button type="button" className="ml-3 underline" onClick={retry}>Try again</button>
  )}</div>;
  return empty ? <p className="col-span-full text-sm text-slate-600">No {label} match.</p> : null;
}
