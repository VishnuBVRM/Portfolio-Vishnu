import React, { useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { DEFAULT_LOGO_URL, LOGO_SECTION_ID } from './LogoTab';
import {
  Lock,
  Shield,
  Menu,
  X,
  ArrowRight,
  Palette,
  ShieldCheck,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  AlertCircle
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const {
    isLoggedIn,
    liveEditMode,
    setIsAdminModalOpen,
    setActiveAdminTab,
    isLoginModalOpen,
    setIsLoginModalOpen,
    loginWithEmail,
    resetPassword,
    navbarTabs,
    sectionBackgrounds,
    openBackgroundModal
  } = usePortfolio();

  const logoUrl = sectionBackgrounds[LOGO_SECTION_ID]?.imageUrl?.trim() || DEFAULT_LOGO_URL;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [isSubmittingEmail, setIsSubmittingEmail] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const visibleTabs = [...navbarTabs]
    .filter((t) => t.visible !== false)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const resetLoginModal = () => {
    setLoginEmail('');
    setLoginPassword('');
    setAuthError('');
    setShowPassword(false);
    setIsLoginModalOpen(false);
  };

  const handleAdminClick = () => {
    if (isLoggedIn) {
      setActiveAdminTab('overview');
      setIsAdminModalOpen(true);
    } else {
      setAuthError('');
      setLoginEmail('');
      setLoginPassword('');
      setIsLoginModalOpen(true);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setIsSubmittingEmail(true);
    try {
      const res = await loginWithEmail(loginEmail, loginPassword);
      if (res.ok) {
        setLoginEmail('');
        setLoginPassword('');
        setShowPassword(false);
      } else {
        setAuthError(res.error || 'Unable to sign in.');
      }
    } finally {
      setIsSubmittingEmail(false);
    }
  };

  const handlePasswordReset = async () => {
    setAuthError('');
    setIsResetting(true);
    try {
      const res = await resetPassword(loginEmail);
      if (!res.ok) {
        setAuthError(res.error || 'Could not send reset email.');
      }
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 w-full backdrop-blur-xl bg-white/90 border-b border-slate-200 transition-all no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <a href="#overview" className="flex items-center gap-2.5 group shrink-0">
              <img
                src={logoUrl}
                alt="Vishnu"
                onError={(e) => {
                  e.currentTarget.src = DEFAULT_LOGO_URL;
                }}
                className="h-10 w-auto max-w-[180px] object-contain group-hover:scale-105 transition"
              />
              <span className="font-semibold text-slate-800 group-hover:text-slate-950 transition tracking-tight">
                Portfolio
              </span>
            </a>

            {/* Status Pulse */}
            <div className="hidden 2xl:flex items-center gap-2 pl-3 ml-1 border-l border-slate-200 text-xs">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="text-slate-600 font-medium">Actively Interviewing</span>
            </div>
          </div>

          {/* Desktop Nav Links (Configurable via Menu Bar Editor) */}
          <nav className="hidden md:flex items-center gap-1 p-1 bg-slate-100/90 rounded-xl border border-slate-200">
            {visibleTabs.map((link) => (
              <a
                key={link.id}
                href={link.href}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-wide text-slate-600 hover:text-slate-950 hover:bg-white transition shadow-none hover:shadow-xs"
              >
                {link.name}
              </a>
            ))}
          </nav>

          {/* Quick Action Buttons */}
          <div className="hidden sm:flex items-center gap-2">
            {/* Live Edit: Menu Bar & Background Photos Quick Tool */}
            {isLoggedIn && liveEditMode && (
              <button
                type="button"
                onClick={() => openBackgroundModal('overview')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-300 text-xs font-semibold transition shadow-sm"
                title="Choose Background Photos and Edit Menu Bar Tabs"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Edit Menu & Backgrounds</span>
              </button>
            )}

            <button
              onClick={handleAdminClick}
              className={`p-2 rounded-xl transition ${
                isLoggedIn
                  ? 'text-emerald-600 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100'
                  : 'text-slate-500 hover:text-slate-900 bg-slate-100 border border-slate-200 hover:border-slate-300 hover:bg-slate-200/70'
              }`}
              title={isLoggedIn ? 'Admin Dashboard' : 'Admin Login'}
              aria-label="Admin Access"
            >
              {isLoggedIn ? (
                <Shield className="w-4 h-4 text-emerald-600" />
              ) : (
                <Lock className="w-4 h-4 text-slate-600" />
              )}
            </button>
          </div>

          {/* Mobile hamburger */}
          <div className="flex md:hidden items-center gap-2">
            {isLoggedIn && liveEditMode && (
              <button
                type="button"
                onClick={() => openBackgroundModal('overview')}
                className="p-1.5 text-amber-700 rounded-lg bg-amber-50 border border-amber-300 text-xs font-semibold flex items-center gap-1"
                title="Edit Backgrounds"
              >
                <Palette className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-700 hover:text-slate-950 rounded-lg bg-slate-100 border border-slate-200"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-slate-200 bg-white/95 px-4 pt-2 pb-6 space-y-2 backdrop-blur-xl">
            <div className="flex items-center justify-between py-2 border-b border-slate-200">
              <div className="flex items-center gap-2 text-xs text-emerald-600 font-medium">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Actively Interviewing</span>
              </div>
            </div>

            {visibleTabs.map((link) => (
              <a
                key={link.id}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between px-3 py-2 rounded-lg text-base font-medium text-slate-700 hover:text-slate-950 hover:bg-slate-100 transition"
              >
                <span>{link.name}</span>
              </a>
            ))}

            <div className="pt-3 border-t border-slate-200 flex items-center justify-between px-3">
              {isLoggedIn && liveEditMode && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openBackgroundModal('overview');
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-300 text-xs font-semibold"
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>Edit Menu & Backgrounds</span>
                </button>
              )}

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleAdminClick();
                }}
                className="p-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-950 transition ml-auto"
                title={isLoggedIn ? 'Admin Dashboard' : 'Admin Login'}
                aria-label="Admin Access"
              >
                {isLoggedIn ? (
                  <Shield className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Lock className="w-4 h-4 text-slate-600" />
                )}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Admin Login Modal */}
      {isLoginModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 no-print animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 max-w-md w-full shadow-2xl relative">
            <button
              onClick={resetLoginModal}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-600 mb-0.5">
                    <span>Admin-Only Access</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">Owner Authentication</h3>
                  <p className="text-xs text-slate-500">
                    Sign in with your owner email &amp; password to unlock editing and cloud sync.
                  </p>
                </div>
              </div>

              {authError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs leading-relaxed">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <form onSubmit={(e) => void handleEmailSignIn(e)} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Admin Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      placeholder="Enter admin email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      autoComplete="off"
                      autoFocus
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Password
                    </label>
                    <button
                      type="button"
                      disabled={isResetting}
                      onClick={() => void handlePasswordReset()}
                      className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 disabled:opacity-60"
                    >
                      {isResetting ? 'Sending…' : 'Forgot password?'}
                    </button>
                  </div>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Enter password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      autoComplete="current-password"
                      className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingEmail}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-600 hover:opacity-95 disabled:opacity-60 text-white font-semibold text-sm transition shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  <span>{isSubmittingEmail ? 'Signing in…' : 'Sign In'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <p className="text-[11px] text-center text-slate-500">
                Protected by Firebase Authentication and Firestore security rules.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
