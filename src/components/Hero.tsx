import React, { useRef, useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { saveDocument, DOCUMENT_ACCEPT } from '../utils/documentStore';
import { compressImageFile } from '../utils/imageCompressor';
import profilePhoto from '../assets/images/vishnu_passport_photo_1797683698756.jpg';
import {
  Edit2,
  Camera,
  Upload,
  Image as ImageIcon,
  Sparkles
} from 'lucide-react';

export const Hero: React.FC = () => {
  const {
    profile,
    updateProfile,
    isLoggedIn,
    liveEditMode,
    setQuickEditTarget,
    sectionBackgrounds,
    openBackgroundModal,
    showToast
  } = usePortfolio();

  const photoInputRef = useRef<HTMLInputElement>(null);
  const resumeInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = await compressImageFile(file, {
      maxWidth: 900,
      maxHeight: 1100,
      maxChars: 650000,
      initialQuality: 0.82,
    });
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    updateProfile({ avatarUrl: res.dataUrl });
    showToast('Hero photo compressed and saved to cloud!', 'success');
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = await saveDocument(file);
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    updateProfile({ resumePdfUrl: res.documentUrl });
    showToast(`Resume file "${res.documentName}" uploaded!`, 'success');
  };

  const [photoFailed, setPhotoFailed] = useState(false);

  useEffect(() => {
    setPhotoFailed(false);
  }, [profile.avatarUrl]);

  const rawAvatar = profile.avatarUrl || '';
  const isUsableAvatar =
    !photoFailed &&
    Boolean(rawAvatar) &&
    !rawAvatar.startsWith('/src/') &&
    !rawAvatar.startsWith('/@fs/') &&
    !rawAvatar.includes('Modern_Office_Portrait_with_Dream_Build_Grow_Sign') &&
    (rawAvatar.startsWith('data:image/') ||
      rawAvatar.startsWith('https://') ||
      rawAvatar.startsWith('http://') ||
      rawAvatar.startsWith('blob:') ||
      rawAvatar === profilePhoto);

  const displayedPhoto = isUsableAvatar ? rawAvatar : profilePhoto;

  const photoLayout = profile.photoLayout || 'card';
  const photoPosition = profile.photoPosition || 'center';

  const cyclePhotoLayout = () => {
    const next = photoLayout === 'top-to-bottom' ? 'card' : 'top-to-bottom';
    updateProfile({ photoLayout: next });
    showToast(`Overview photo layout: ${next === 'top-to-bottom' ? 'Top-to-Bottom (Full Height)' : 'Passport Size'}`, 'info');
  };

  const cyclePhotoPosition = () => {
    const positions: Array<'top' | 'center' | 'bottom'> = ['top', 'center', 'bottom'];
    const nextIdx = (positions.indexOf(photoPosition) + 1) % positions.length;
    const nextPos = positions[nextIdx];
    updateProfile({ photoPosition: nextPos });
    showToast(`Photo vertical align: ${nextPos}`, 'info');
  };

  const bgConfig = sectionBackgrounds['overview'] || {
    imageUrl: '',
    overlayOpacity: 70,
    blur: 0,
    size: 'cover',
    position: 'center'
  };
  const activeBgImage = bgConfig.imageUrl || '';
  const overlayOpacity = (bgConfig.overlayOpacity ?? 80) / 100;
  const blurVal = bgConfig.blur ?? 0;

  const objectPositionClass =
    photoPosition === 'center'
      ? 'object-center'
      : photoPosition === 'bottom'
      ? 'object-bottom'
      : 'object-top';

  return (
    <section
      id="overview"
      className="relative isolate min-h-[640px] lg:min-h-[760px] pt-12 pb-16 md:pt-16 md:pb-20 overflow-hidden flex items-center bg-white"
    >
      {/* Background Layer (only when user sets a custom background photo) */}
      {activeBgImage && (
        <>
          <div
            className="absolute inset-0 -z-20 bg-no-repeat transition-all duration-700"
            style={{
              backgroundImage: `url("${activeBgImage}")`,
              backgroundSize: bgConfig.size || 'cover',
              backgroundPosition: bgConfig.position || 'center',
              filter: blurVal > 0 ? `blur(${blurVal}px)` : undefined,
              transform: blurVal > 0 ? 'scale(1.05)' : undefined,
            }}
          />
          <div
            className="absolute inset-0 -z-10 pointer-events-none transition-all duration-500"
            style={{
              backgroundColor: `rgba(255, 255, 255, ${overlayOpacity})`
            }}
          />
        </>
      )}

      {/* Overview-only: Full Top-to-Bottom Photo stretching from the very top to bottom edge */}
      {photoLayout === 'top-to-bottom' && (
        <div className="hidden lg:block absolute right-0 top-0 bottom-0 w-[46%] xl:w-[42%] 2xl:w-[39%] pointer-events-none select-none z-0 overflow-hidden">
          <img
            src={displayedPhoto}
            alt={profile.name}
            referrerPolicy="no-referrer"
            onError={() => setPhotoFailed(true)}
            className={`w-full h-full object-cover ${objectPositionClass} transition-all duration-700`}
          />
          {/* Left edge fade into white so text remains ultra-clear */}
          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/40 to-transparent" />
          {/* Top edge subtle fade for smooth navbar transition */}
          <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-white/80 via-white/30 to-transparent" />
          {/* Bottom edge fade for smooth transition to next section */}
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-white via-white/50 to-transparent" />
          {/* Right edge subtle soft fade */}
          <div className="absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white/20 to-transparent" />
        </div>
      )}

      {/* Subtle light background accents */}
      <div className="absolute top-1/4 left-1/3 -translate-x-1/2 w-[600px] h-[350px] bg-gradient-to-tr from-indigo-100/60 via-cyan-50/60 to-transparent blur-3xl pointer-events-none rounded-full -z-10" />
      <div className="absolute -top-10 -right-20 w-96 h-96 bg-indigo-50/70 blur-3xl pointer-events-none rounded-full -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full z-10 relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          
          {/* Left Column: Bio, Stack Ribbon, CTAs */}
          <div className="lg:col-span-7 xl:col-span-7 space-y-6">
            
            {/* Admin Quick Edit Controls */}
            {isLoggedIn && liveEditMode && (
              <div className="flex flex-wrap items-center gap-2 p-2 rounded-xl bg-white/90 border border-slate-200 backdrop-blur-md shadow-sm">
                <button
                  type="button"
                  onClick={() => openBackgroundModal('overview')}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200 hover:bg-cyan-100 transition shadow-sm"
                  title="Choose or upload background photo for Overview section"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Choose Overview Background</span>
                </button>
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition shadow-sm"
                  title="Choose new photo for Vishnu (Overview)"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Choose Profile Photo</span>
                </button>
                <button
                  type="button"
                  onClick={cyclePhotoLayout}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 transition shadow-sm"
                  title="Toggle overview photo layout (Overview only)"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Photo: {photoLayout === 'top-to-bottom' ? 'Top-to-Bottom' : 'Passport'}</span>
                </button>
                <button
                  type="button"
                  onClick={cyclePhotoPosition}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition shadow-sm"
                  title="Cycle vertical framing: Top / Center / Bottom"
                >
                  <span>Align: {photoPosition}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setQuickEditTarget({ type: 'profile' })}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition shadow-sm"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Overview & Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => resumeInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition shadow-sm"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Choose Resume PDF</span>
                </button>
                <input
                  ref={resumeInputRef}
                  type="file"
                  accept={DOCUMENT_ACCEPT}
                  onChange={handleResumeUpload}
                  className="hidden"
                />
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </div>
            )}

            {/* Name */}
            <div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.1]">
                Hi, I'm <span className="bg-gradient-to-r from-indigo-600 via-sky-600 to-cyan-600 bg-clip-text text-transparent">{profile.name}</span>
              </h1>
            </div>

            {/* Bio text */}
            <p className="text-slate-600 text-base sm:text-lg leading-relaxed max-w-2xl">
              {profile.bio}
            </p>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-5 xl:col-span-5 flex justify-center lg:justify-end">
            
            {/* If Top-to-Bottom mode: on mobile/tablet, render prominent framed photo; on desktop, the full-height photo sits in the background */}
            {photoLayout === 'top-to-bottom' ? (
              <>
                {/* Mobile / Tablet View: Visible only below lg breakpoint */}
                <div className="lg:hidden w-full flex justify-center pt-4">
                  <div className="relative group w-full max-w-xs sm:max-w-sm">
                    <div className="absolute -inset-2 rounded-3xl bg-gradient-to-tr from-indigo-200/70 via-cyan-100/60 to-transparent blur-xl" />
                    <img
                      src={displayedPhoto}
                      alt={profile.name}
                      referrerPolicy="no-referrer"
                      onError={() => setPhotoFailed(true)}
                      className={`relative w-full aspect-[35/45] object-cover ${objectPositionClass} rounded-xl border border-slate-200 shadow-xl shadow-slate-300/60`}
                    />
                    {isLoggedIn && liveEditMode && (
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/95 hover:bg-indigo-600 text-amber-700 hover:text-white border border-amber-300 text-xs font-semibold shadow-xl transition"
                      >
                        <Camera className="w-4 h-4" />
                        <span>Choose Photo</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Desktop View: Live Edit Floating Pill Indicator */}
                {isLoggedIn && liveEditMode && (
                  <div className="hidden lg:flex flex-col items-end gap-2 p-3 rounded-2xl bg-white/90 backdrop-blur-md border border-indigo-200 shadow-xl">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>Overview Photo: <strong className="text-indigo-600">Top-to-Bottom Active</strong></span>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition shadow-sm"
                        title="Choose New Hero Photo"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Change Photo</span>
                      </button>
                      <button
                        type="button"
                        onClick={cyclePhotoPosition}
                        className="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition border border-slate-200"
                        title="Cycle vertical framing: Top / Center / Bottom"
                      >
                        Align: {photoPosition}
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              /* Crisp Passport-Size Portrait Frame (35mm x 45mm ratio) */
              <div className="relative group">
                <div className="p-2.5 bg-white rounded-xl border border-slate-300 shadow-xl shadow-slate-300/60 ring-1 ring-slate-100">
                  <div className="relative overflow-hidden rounded-md bg-slate-50 w-52 sm:w-56 md:w-60 lg:w-[248px] aspect-[35/45]">
                    <img
                      src={displayedPhoto}
                      alt={profile.name}
                      referrerPolicy="no-referrer"
                      onError={() => setPhotoFailed(true)}
                      className={`w-full h-full object-cover ${objectPositionClass}`}
                    />
                  </div>
                </div>
                {isLoggedIn && liveEditMode && (
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="absolute bottom-4 right-4 z-10 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/95 hover:bg-indigo-600 text-amber-700 hover:text-white border border-amber-300 text-xs font-semibold shadow-lg transition"
                    title="Choose New Profile Photo"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Change Photo</span>
                  </button>
                )}
              </div>
            )}

          </div>

        </div>
      </div>
    </section>
  );
};
