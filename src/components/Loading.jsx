import React from 'react';
import { LoaderCircle } from 'lucide-react';

export function Spinner({ className = 'size-4' }) {
  return <LoaderCircle aria-hidden="true" className={'shrink-0 motion-safe:animate-spin ' + className} />;
}

export function BusyLabel({ children }) {
  return <span role="status" className="inline-flex items-center justify-center gap-2">
    <Spinner />{children}
  </span>;
}

export function Skeleton({ className = '' }) {
  return <span aria-hidden="true" className={'skeleton rounded-md ' + className} />;
}

export function LoadingRows({ count = 3, table = false }) {
  return <div aria-hidden="true" className="divide-y divide-slate-100">
    {Array.from({ length: count }, (_, index) =>
      <div key={index} className="flex items-center gap-4 py-3">
        <Skeleton className={table ? 'h-10 w-14' : 'size-9'} />
        <div className="flex-1 space-y-2">
          <Skeleton className={index % 2 ? 'h-3 w-2/3' : 'h-3 w-4/5'} />
          <Skeleton className="h-2.5 w-1/3" />
        </div>
        {table && <>
          <Skeleton className="hidden h-3 w-1/6 sm:block" />
          <Skeleton className="hidden h-5 w-16 !rounded-full sm:block" />
        </>}
        <Skeleton className="size-5" />
      </div>)}
  </div>;
}

const imageHeights = { university: 'h-[180px]', scholarship: 'h-[148px]', event: 'h-[132px]' };

function CardPlaceholder({ kind }) {
  return <div aria-hidden="true" className="overflow-hidden rounded-16 border border-brand-border bg-white">
    {kind === 'major' ? <>
      <div className="flex h-24 items-center justify-between gap-4 px-5">
        <div className="flex-1 space-y-3">
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-5 w-4/5" />
        </div>
        <Skeleton className="size-5" />
      </div>
      <div className="flex h-11 items-center bg-[#f5faff] px-5"><Skeleton className="h-3 w-1/3" /></div>
    </> : <>
      <Skeleton className={'!rounded-none ' + imageHeights[kind]} />
      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          {kind === 'university' && <Skeleton className="size-10 !rounded-full" />}
          <Skeleton className="h-4 w-3/4" />
        </div>
        <Skeleton className="h-3 w-2/5" />
        {kind === 'university' && <Skeleton className="h-6 w-16 !rounded-full" />}
        <div className="space-y-2">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-2/3" />
        </div>
        <Skeleton className="h-11 w-full !rounded-xl" />
      </div>
    </>}
  </div>;
}

export function CatalogLoading({ label, kind = 'inline', count = 4 }) {
  if (kind === 'inline') return <div className="col-span-full text-sm text-brand-muted">
    <BusyLabel>Loading {label}…</BusyLabel>
  </div>;
  if (kind === 'list' || kind === 'detail') return <div className="col-span-full" role="status">
    <span className="sr-only">Loading {label}…</span>
    {kind === 'list' ? <LoadingRows /> : <div className="space-y-5">
      <Skeleton className="h-6 w-1/4" />
      <Skeleton className="h-7 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <div className="space-y-2">
        <Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-4/5" />
      </div>
      <Skeleton className="h-11 w-44 !rounded-xl" />
    </div>}
  </div>;
  return <>
    <span className="sr-only" role="status">Loading {label}…</span>
    {Array.from({ length: count }, (_, index) => <CardPlaceholder key={index} kind={kind} />)}
  </>;
}

export function UniversityLoading() {
  return <div role="status">
    <span className="sr-only">Loading university…</span>
    <div className="border-b border-brand-border bg-brand-light px-6 py-8 sm:px-12 lg:px-16">
      <div className="mx-auto max-w-[1200px] space-y-4">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-9 w-4/5 sm:h-12 sm:w-3/5" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    </div>
    <div className="mx-auto max-w-[1200px] space-y-8 px-6 py-8 sm:px-12">
      <Skeleton className="h-[280px] !rounded-20 sm:h-[340px]" />
      <div className="flex flex-wrap justify-between gap-6">
        <div className="min-w-[50%] space-y-3">
          <Skeleton className="h-6 w-20" /><Skeleton className="h-7 w-full" /><Skeleton className="h-4 w-2/3" />
        </div>
        <Skeleton className="h-12 w-56 !rounded-xl" />
      </div>
    </div>
  </div>;
}
