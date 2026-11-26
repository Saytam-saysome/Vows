import { useState } from 'react';
import { Smartphone, Shield, Users, Globe, RefreshCw, Database } from 'lucide-react';
import { weddingStorage } from '../../services/storage';

interface DemoSwitcherProps {
  currentView: 'landing' | 'couple' | 'admin' | 'guest';
  onViewChange: (view: 'landing' | 'couple' | 'admin' | 'guest') => void;
  onOpenSupabaseModal: () => void;
}

export function DemoSwitcher({ currentView, onViewChange, onOpenSupabaseModal }: DemoSwitcherProps) {
  const [isResetting, setIsResetting] = useState(false);

  const handleReset = () => {
    if (window.confirm('Reset all demo data back to default wedding with sample guests, events, and RSVPs?')) {
      setIsResetting(true);
      weddingStorage.resetToDefaults();
      setTimeout(() => {
        setIsResetting(false);
      }, 400);
    }
  };

  return (
    <div className="bg-[#282622] text-[#FAF8F3] text-xs px-4 py-2 flex flex-wrap items-center justify-between gap-3 border-b border-[#3D3A34] z-50">
      <div className="flex items-center gap-3">
        <span className="font-serif tracking-widest text-[#B69A69] font-medium uppercase text-[11px]">
          VOWS Studio Experience
        </span>
        <div className="hidden sm:flex items-center gap-1.5 text-[#81796D]">
          <span>·</span>
          <span>Role-Based Preview</span>
        </div>
      </div>

      <div className="flex items-center gap-1 bg-[#1F1E1B] p-1 rounded-lg border border-[#3D3A34]">
        <button
          onClick={() => onViewChange('landing')}
          className={`px-2.5 py-1 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap ${
            currentView === 'landing'
              ? 'bg-[#B69A69] text-[#282622] font-semibold shadow-xs'
              : 'text-[#FAF8F3]/70 hover:text-white'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>Landing</span>
        </button>

        <button
          onClick={() => onViewChange('couple')}
          className={`px-2.5 py-1 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap ${
            currentView === 'couple'
              ? 'bg-[#B69A69] text-[#282622] font-semibold shadow-xs'
              : 'text-[#FAF8F3]/70 hover:text-white'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Couple Hub</span>
        </button>

        <button
          onClick={() => onViewChange('admin')}
          className={`px-2.5 py-1 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap ${
            currentView === 'admin'
              ? 'bg-[#B69A69] text-[#282622] font-semibold shadow-xs'
              : 'text-[#FAF8F3]/70 hover:text-white'
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          <span>Admin Workspace</span>
        </button>

        <button
          onClick={() => onViewChange('guest')}
          className={`px-2.5 py-1 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap ${
            currentView === 'guest'
              ? 'bg-[#B69A69] text-[#282622] font-semibold shadow-xs'
              : 'text-[#FAF8F3]/70 hover:text-white'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Guest View (Mobile)</span>
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onOpenSupabaseModal}
          className="text-[#FAF8F3]/80 hover:text-white flex items-center gap-1.5 px-2 py-1 rounded border border-[#3D3A34] hover:border-[#B69A69] transition-colors"
          title="Supabase Schema & Architecture details"
        >
          <Database className="w-3 h-3 text-[#B69A69]" />
          <span className="hidden md:inline">Database Arch</span>
        </button>

        <button
          onClick={handleReset}
          disabled={isResetting}
          className="text-[#81796D] hover:text-[#FAF8F3] transition-colors p-1"
          title="Reset database to default demo state"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin text-[#B69A69]' : ''}`} />
        </button>
      </div>
    </div>
  );
}
