import React from 'react';
import { LoadingRows, Skeleton } from '../components/Loading';

export function AdminLoading({ overview, sections }) {
  if (!overview) return <div role="status" className="admin-panel p-5">
    <span className="sr-only">Loading records…</span>
    <div className="mb-5 flex flex-wrap justify-between gap-3">
      <Skeleton className="h-10 w-full sm:max-w-sm" />
      <Skeleton className="h-10 w-40" />
    </div>
    <Skeleton className="h-10 w-full" />
    <LoadingRows table count={8} />
  </div>;

  return <div role="status" className="space-y-5">
    <span className="sr-only">Loading catalog overview…</span>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:gap-5">
      {sections.map(({ id, icon: Icon, label, color }) =>
        <div key={id} className="admin-panel p-4 xl:p-5" aria-hidden="true">
          <span className={'grid size-10 place-items-center rounded-xl ' + color}><Icon size={21} /></span>
          <div className="mt-3 flex h-9 items-center"><Skeleton className="h-7 w-16" /></div>
          <span className="text-sm font-medium text-slate-500">{label}</span>
        </div>)}
    </div>
    <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]" aria-hidden="true">
      <div className="admin-panel p-5 sm:p-6">
        <h2>Universities by location</h2>
        <div className="mt-5 space-y-3">
          {Array.from({ length: 5 }, (_, index) =>
            <div key={index} className="flex h-5 items-center gap-5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-2.5 flex-1 !rounded-full" />
              <Skeleton className="h-3 w-5" />
            </div>)}
        </div>
      </div>
      <div className="admin-panel p-5 sm:p-6">
        <h2>Institution type</h2>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-6">
          <Skeleton className="size-36 !rounded-full before:absolute before:inset-[18px] before:rounded-full before:bg-white" />
          <div className="space-y-5">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-20" />
          </div>
        </div>
      </div>
    </div>
    <div className="admin-panel px-5 sm:px-6">
      <div className="flex h-14 items-center"><Skeleton className="h-4 w-44" /></div>
      <LoadingRows count={4} table />
    </div>
  </div>;
}
