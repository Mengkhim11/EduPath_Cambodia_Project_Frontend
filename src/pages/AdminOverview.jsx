import React from 'react';

export function AdminOverview({ metrics, closingSoon, onScholarships }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {metrics.map(({ label, count }) => (
          <div key={label} className="rounded-xl border border-[#e2ebf3] bg-white p-5 shadow-sm">
            <p className="text-sm text-[#637b97]">{label}</p>
            <p className="mt-1 text-4xl font-bold tracking-tight text-[#071b38]">{count}</p>
          </div>
        ))}
      </div>

      <button type="button" onClick={onScholarships} className="rounded-xl border border-[#e2ebf3] p-5 text-left hover:bg-slate-50">
        Scholarships closing this month ({closingSoon})
      </button>
    </>
  );
}
