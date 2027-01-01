import React, { useRef, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { compressImageFile } from '../utils/imageCompressor';
import {
  Image as ImageIcon,
  Upload,
  RotateCcw,
  Link as LinkIcon,
  Check,
  ShieldCheck,
  Globe,
} from 'lucide-react';

export const DEFAULT_LOGO_URL = '/assets/aistudio/502223976-designstyle-winter-l_4ee824af.png';
export const LOGO_SECTION_ID = 'navbar-logo';
export const FOOTER_LOGO_ID = 'footer-logo';
export const FAVICON_LOGO_ID = 'site-favicon';
export const ADMIN_LOGO_ID = 'admin-logo';

const isSafeImageUrl = (raw: string): boolean => {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/favicon')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

interface LogoSlotConfig {
  id: string;
  title: string;
  description: string;
  maxWidth: number;
  maxHeight: number;
  maxChars: number;
  renderPreview: (customUrl: string) => React.ReactNode;
}

interface LogoCardProps {
  slot: LogoSlotConfig;
  customUrl: string;
  onSaveUrl: (id: string, url: string, label: string) => void;
  onReset: (id: string, label: string) => void;
  onToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

const LogoCard: React.FC<LogoCardProps> = ({
  slot,
  customUrl,
  onSaveUrl,
  onReset,
  onToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const isCustom = Boolean(customUrl);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsProcessing(true);
    try {
      const result = await compressImageFile(file, {
        maxWidth: slot.maxWidth,
        maxHeight: slot.maxHeight,
        maxChars: slot.maxChars,
        initialQuality: 0.9,
      });
      if (!result.ok) {
        onToast(result.error, 'error');
        return;
      }
      onSaveUrl(slot.id, result.dataUrl, slot.title);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!isSafeImageUrl(trimmed)) {
      onToast('Please enter a valid http:// or https:// image URL.', 'error');
      return;
    }
    onSaveUrl(slot.id, trimmed, slot.title);
    setUrlInput('');
  };

  return (
    <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h5 className="text-sm font-bold text-slate-900">{slot.title}</h5>
          <p className="text-xs text-slate-600 mt-0.5">{slot.description}</p>
        </div>
        {isCustom && (
          <button
            type="button"
            onClick={() => onReset(slot.id, slot.title)}
            className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-semibold transition flex items-center gap-1 shrink-0"
            title={`Reset ${slot.title} to default`}
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Live Preview */}
      <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-3 min-h-[72px]">
        <div className="flex items-center gap-2.5 min-w-0">
          {slot.renderPreview(customUrl)}
        </div>
        <span className="text-[11px] text-slate-500 shrink-0">
          {isCustom ? 'Custom' : 'Default'}
        </span>
      </div>

      {/* Upload */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileUpload}
          className="hidden"
        />
        <button
          type="button"
          disabled={isProcessing}
          onClick={() => fileInputRef.current?.click()}
          className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold transition flex items-center gap-1.5"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{isProcessing ? 'Processing…' : 'Upload Image'}</span>
        </button>
        <span className="text-[11px] text-slate-500">PNG, JPG, or WebP</span>
      </div>

      {/* Image URL */}
      <form onSubmit={handleApplyUrl} className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <LinkIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Or paste https:// image URL"
            className="w-full pl-8 pr-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:border-sky-600 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={!urlInput.trim()}
          className="px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs font-semibold transition flex items-center gap-1 shrink-0"
        >
          <Check className="w-3.5 h-3.5" />
          <span>Apply</span>
        </button>
      </form>
    </div>
  );
};

export const LogoTab: React.FC = () => {
  const {
    profile,
    sectionBackgrounds,
    updateSectionBackground,
    resetSectionBackground,
    showToast,
  } = usePortfolio();

  const slots: LogoSlotConfig[] = [
    {
      id: LOGO_SECTION_ID,
      title: 'Navbar Logo',
      description: 'Shown beside "Portfolio" in the top navigation bar.',
      maxWidth: 640,
      maxHeight: 240,
      maxChars: 280000,
      renderPreview: (customUrl) => (
        <>
          <img
            src={customUrl || DEFAULT_LOGO_URL}
            alt="Navbar Logo Preview"
            onError={(e) => {
              e.currentTarget.src = DEFAULT_LOGO_URL;
            }}
            className="h-10 w-auto max-w-[160px] object-contain"
          />
          <span className="font-semibold text-slate-800 tracking-tight text-sm">Portfolio</span>
        </>
      ),
    },
    {
      id: FOOTER_LOGO_ID,
      title: 'Footer Logo',
      description: 'Replaces the VC badge next to your name in the footer.',
      maxWidth: 400,
      maxHeight: 200,
      maxChars: 200000,
      renderPreview: (customUrl) => (
        <>
          {customUrl ? (
            <img
              src={customUrl}
              alt="Footer Logo Preview"
              className="h-9 w-auto max-w-[120px] object-contain rounded-lg"
            />
          ) : (
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center font-mono font-bold text-white shadow-sm shrink-0">
              VC
            </div>
          )}
          <span className="font-bold text-sm text-slate-900 truncate">{profile.name}</span>
        </>
      ),
    },
    {
      id: FAVICON_LOGO_ID,
      title: 'Browser Tab Favicon',
      description: 'Shown in the browser tab next to your portfolio title.',
      maxWidth: 192,
      maxHeight: 192,
      maxChars: 120000,
      renderPreview: (customUrl) => (
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 max-w-full">
          {customUrl ? (
            <img
              src={customUrl}
              alt="Favicon Preview"
              className="w-4 h-4 object-contain rounded-sm shrink-0"
            />
          ) : (
            <Globe className="w-4 h-4 text-indigo-600 shrink-0" />
          )}
          <span className="text-xs font-medium text-slate-700 truncate">
            Vishnu Vardhan Portfolio
          </span>
        </div>
      ),
    },
    {
      id: ADMIN_LOGO_ID,
      title: 'Admin Dashboard Logo',
      description: 'Shown in the top-left corner of the Admin Dashboard header.',
      maxWidth: 256,
      maxHeight: 256,
      maxChars: 180000,
      renderPreview: (customUrl) => (
        <>
          {customUrl ? (
            <img
              src={customUrl}
              alt="Admin Logo Preview"
              className="w-10 h-10 rounded-xl object-contain bg-slate-50 border border-slate-200 p-1 shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6 text-emerald-700" />
            </div>
          )}
          <span className="text-sm font-bold text-slate-900 truncate">
            Engineering Admin & Dashboard
          </span>
        </>
      ),
    },
  ];

  const handleSaveUrl = (id: string, url: string, label: string) => {
    updateSectionBackground(
      id,
      {
        imageUrl: url,
        overlayOpacity: 0,
        blur: 0,
        repeat: 'no-repeat',
        size: 'contain',
        position: 'center',
      },
      { silent: true, immediateCloud: true }
    );
    showToast(`${label} updated and saved to cloud!`, 'success');
  };

  const handleReset = (id: string, label: string) => {
    resetSectionBackground(id);
    showToast(`${label} reset to default.`, 'info');
  };

  return (
    <div className="space-y-6">
      <div>
        <h4 className="text-base font-bold text-slate-900 font-mono flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-indigo-700" />
          <span>Logos</span>
        </h4>
        <p className="text-xs text-slate-600 mt-0.5">
          Manage all brand logos across your portfolio website, browser tab, and admin dashboard. Every change syncs automatically to Firebase Firestore.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {slots.map((slot) => (
          <LogoCard
            key={slot.id}
            slot={slot}
            customUrl={sectionBackgrounds[slot.id]?.imageUrl?.trim() || ''}
            onSaveUrl={handleSaveUrl}
            onReset={handleReset}
            onToast={showToast}
          />
        ))}
      </div>
    </div>
  );
};
