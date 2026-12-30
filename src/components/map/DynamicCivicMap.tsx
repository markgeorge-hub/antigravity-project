'use client';

import dynamic from 'next/dynamic';

const DynamicCivicMap = dynamic(() => import('./CivicMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-96 rounded-xl border border-slate-200 bg-slate-100 animate-pulse flex items-center justify-center text-sm text-slate-500">
      Loading interactive infrastructure map...
    </div>
  ),
});

export default DynamicCivicMap;
