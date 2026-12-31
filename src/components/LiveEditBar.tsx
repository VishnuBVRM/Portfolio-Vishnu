import React from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { ShieldCheck, Edit3, Settings, LogOut, CloudUpload } from 'lucide-react';

export const LiveEditBar: React.FC = () => {
  const {
    isLoggedIn,
    liveEditMode,
    toggleLiveEdit,
    isSyncingCloud,
    syncAllToCloud,
    setIsAdminModalOpen,
    setActiveAdminTab,
    logout
  } = usePortfolio();

  if (!isLoggedIn) return null;

  return (
    <div className="bg-indigo-50/95 border-b border-indigo-200 text-xs px-4 py-2 sticky top-0 z-40 backdrop-blur-md no-print">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-indigo-700">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span className="font-semibold text-slate-900">Authenticated as Engineer & Admin</span>
          <span className="text-slate-400 hidden sm:inline">•</span>
          <span className="text-slate-600 hidden md:inline">
            Persistent Firestore cloud storage active
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isSyncingCloud}
            onClick={() => void syncAllToCloud()}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 disabled:opacity-60"
            title="Sync all portfolio data and section backgrounds to Firestore"
          >
            <CloudUpload className="w-3.5 h-3.5" />
            {isSyncingCloud ? 'Syncing…' : 'Sync to Cloud'}
          </button>

          <button
            onClick={toggleLiveEdit}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition ${
              liveEditMode
                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                : 'bg-white text-slate-700 hover:text-slate-950 border border-slate-300'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            {liveEditMode ? 'Live Edit Pencils ON' : 'Turn On Edit Pencils'}
          </button>

          <button
            onClick={() => {
              setActiveAdminTab('overview');
              setIsAdminModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-medium transition shadow-sm"
          >
            <Settings className="w-3.5 h-3.5" />
            Dashboard
          </button>

          <button
            onClick={() => void logout()}
            className="p-1 text-slate-500 hover:text-rose-600 transition ml-1"
            title="Log Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
