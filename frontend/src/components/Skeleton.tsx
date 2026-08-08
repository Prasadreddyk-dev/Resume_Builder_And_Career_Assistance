import React from 'react';

export const SkeletonCard: React.FC = () => {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm animate-pulse space-y-4">
      <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded-md w-3/4"></div>
      <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded-md w-1/2"></div>
      <div className="h-24 bg-slate-100 dark:bg-slate-850 rounded-xl w-full"></div>
      <div className="flex justify-between items-center pt-2">
        <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded-md w-1/4"></div>
        <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-lg w-20"></div>
      </div>
    </div>
  );
};
