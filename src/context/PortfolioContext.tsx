import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  ReactNode,
} from 'react';
import {
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  updatePassword,
  verifyBeforeUpdateEmail,
} from 'firebase/auth';
import {
  Profile,
  Project,
  Skill,
  SkillHighlight,
  Experience,
  Certification,
  Education,
  SecuritySettings,
  NavbarTab,
  SectionBackground,
  SectionBackgroundMap,
} from '../types';
import {
  initialProfile,
  initialSkills,
  initialSkillHighlights,
  initialProjects,
  initialExperience,
  initialCertifications,
  initialEducation,
  initialSecuritySettings,
  defaultNavbarTabs,
  initialSectionBackgrounds,
} from '../data/initialData';
import { auth, OWNER_ADMIN_EMAIL } from '../lib/firebase';
import {
  checkIsAdminUser,
  deleteSectionBackgroundFromCloud,
  ensureOwnerAdminRoleDoc,
  fetchAdminMetadataFromCloud,
  fetchPublicPortfolioFromCloud,
  saveAdminMetadataToCloud,
  saveCertificationsToCloud,
  saveEducationToCloud,
  saveExperienceToCloud,
  saveNavbarToCloud,
  saveProfileToCloud,
  saveProjectsToCloud,
  saveSectionBackgroundToCloud,
  saveSkillsToCloud,
  syncEntirePortfolioToCloud,
} from '../services/portfolioFirestore';
import { clearWorkspaceSession } from '../services/googleWorkspaceAuth';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'info' | 'error';
}

interface PortfolioState {
  profile: Profile;
  skills: Skill[];
  skillHighlights: SkillHighlight[];
  projects: Project[];
  experience: Experience[];
  certifications: Certification[];
  education: Education[];
  securitySettings: SecuritySettings;
  navbarTabs: NavbarTab[];
  sectionBackgrounds: SectionBackgroundMap;
}

export type QuickEditTargetType =
  | 'project'
  | 'skill'
  | 'skillHighlight'
  | 'experience'
  | 'education'
  | 'certification'
  | 'contact'
  | 'profile'
  | 'sectionBackground'
  | 'navbarTabs';

export type AdminTabType =
  | 'overview'
  | 'projects'
  | 'skills'
  | 'languages'
  | 'experience'
  | 'education'
  | 'certifications'
  | 'contact'
  | 'profile'
  | 'backgrounds'
  | 'navbar'
  | 'logo'
  | 'drive'
  | 'gmail';

interface PortfolioContextType {
  // Data
  profile: Profile;
  skills: Skill[];
  skillHighlights: SkillHighlight[];
  projects: Project[];
  experience: Experience[];
  certifications: Certification[];
  education: Education[];
  securitySettings: SecuritySettings;
  navbarTabs: NavbarTab[];
  sectionBackgrounds: SectionBackgroundMap;

  // Auth & Live Edit
  isLoggedIn: boolean;
  isAuthReady: boolean;
  isSyncingCloud: boolean;
  userEmail: string;
  liveEditMode: boolean;
  toggleLiveEdit: () => void;
  loginWithEmail: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  resetPassword: (email: string) => Promise<{ ok: boolean; error?: string }>;
  changeAdminPassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  changeAdminEmail: (
    newEmail: string,
    currentPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateAdminSecurity: (email: string, phone?: string) => void;
  syncAllToCloud: () => Promise<boolean>;

  // Login Prompt Modal
  isLoginModalOpen: boolean;
  setIsLoginModalOpen: (open: boolean) => void;
  openAdminOrLogin: (tab?: AdminTabType) => void;

  // Mutators (strictly guarded by isLoggedIn)
  updateProfile: (profile: Partial<Profile>) => void;
  addProject: (project: Omit<Project, 'id'>) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  reorderProjects: (orderedIds: string[]) => void;

  addSkill: (skill: Omit<Skill, 'id'>) => void;
  updateSkill: (id: string, updates: Partial<Skill>) => void;
  deleteSkill: (id: string) => void;

  addSkillHighlight: (highlight: Omit<SkillHighlight, 'id'>) => void;
  updateSkillHighlight: (id: string, updates: Partial<SkillHighlight>) => void;
  deleteSkillHighlight: (id: string) => void;

  addExperience: (exp: Omit<Experience, 'id'>) => void;
  updateExperience: (id: string, updates: Partial<Experience>) => void;
  deleteExperience: (id: string) => void;

  addEducation: (edu: Omit<Education, 'id'>) => void;
  updateEducation: (id: string, updates: Partial<Education>) => void;
  deleteEducation: (id: string) => void;

  addCertification: (cert: Omit<Certification, 'id'>) => void;
  updateCertification: (id: string, updates: Partial<Certification>) => void;
  deleteCertification: (id: string) => void;

  // Menu Bar (Navbar Tabs) Mutators
  updateNavbarTab: (id: string, updates: Partial<NavbarTab>) => void;
  addNavbarTab: (tab: Omit<NavbarTab, 'id'>) => void;
  deleteNavbarTab: (id: string) => void;
  reorderNavbarTabs: (orderedIds: string[]) => void;
  resetNavbarTabs: () => void;

  // Section Backgrounds Mutators
  updateSectionBackground: (
    sectionId: string,
    background: Partial<SectionBackground>,
    options?: { silent?: boolean; immediateCloud?: boolean }
  ) => void;
  resetSectionBackground: (sectionId: string) => void;
  resetAllSectionBackgrounds: () => void;

  // System & Data backup
  exportBackup: () => void;
  getBackupJson: () => string;
  importBackup: (jsonData: string) => boolean;
  resetToDefaults: () => void;

  // Active Modals & Selected Project
  selectedProjectForModal: Project | null;
  setSelectedProjectForModal: (project: Project | null) => void;
  isAdminModalOpen: boolean;
  setIsAdminModalOpen: (open: boolean) => void;
  isResumeModalOpen: boolean;
  setIsResumeModalOpen: (open: boolean) => void;
  activeAdminTab: AdminTabType;
  setActiveAdminTab: (tab: AdminTabType) => void;

  // Background / Menu Bar Customizer Modal
  isBackgroundModalOpen: boolean;
  setIsBackgroundModalOpen: (open: boolean) => void;
  activeBackgroundSection: string;
  setActiveBackgroundSection: (sectionId: string) => void;
  openBackgroundModal: (sectionId?: string) => void;

  // Quick edit modal
  quickEditTarget: { type: QuickEditTargetType; id?: string } | null;
  setQuickEditTarget: (target: { type: QuickEditTargetType; id?: string } | null) => void;

  // Toasts
  toasts: Toast[];
  dismissToast: (id: string) => void;
  showToast: (message: string, type?: 'success' | 'info' | 'error') => void;
}

const STORAGE_KEY = 'vishnu_portfolio_v5_cache';
const BROADCAST_CHANNEL = 'vishnu_portfolio_sync';
const AUTO_LOGOUT_MS = 15 * 60 * 1000;
const LOGIN_TIMESTAMP_KEY = 'portfolio_owner_login_ts';
const CLOUD_SYNC_DIRTY_KEY = 'portfolio_cloud_sync_dirty';

const defaultState: PortfolioState = {
  profile: initialProfile,
  skills: initialSkills,
  skillHighlights: initialSkillHighlights,
  projects: initialProjects,
  experience: initialExperience,
  certifications: initialCertifications,
  education: initialEducation,
  securitySettings: initialSecuritySettings,
  navbarTabs: defaultNavbarTabs,
  sectionBackgrounds: initialSectionBackgrounds,
};

const PortfolioContext = createContext<PortfolioContextType | undefined>(undefined);

const resolveSafeAvatarUrl = (raw?: string): string => {
  if (!raw || typeof raw !== 'string') return initialProfile.avatarUrl || '';
  if (
    raw.includes('Modern_Office_Portrait_with_Dream_Build_Grow_Sign') ||
    raw.startsWith('/src/') ||
    raw.startsWith('/@fs/') ||
    (raw.startsWith('/assets/') && raw !== initialProfile.avatarUrl)
  ) {
    return initialProfile.avatarUrl || '';
  }
  if (
    raw.startsWith('data:image/') ||
    raw.startsWith('https://') ||
    raw.startsWith('http://') ||
    raw.startsWith('blob:') ||
    raw === initialProfile.avatarUrl
  ) {
    return raw;
  }
  return initialProfile.avatarUrl || '';
};

const saveLocalCacheSafe = (newState: PortfolioState) => {
  try {
    const cacheableState = {
      ...newState,
      // Keep securitySettings free of legacy secrets in local cache
      securitySettings: {
        adminEmail: newState.securitySettings.adminEmail,
        adminPhone: newState.securitySettings.adminPhone,
        twoFactorEnabled: false,
        lastUpdated: newState.securitySettings.lastUpdated,
        loginAttempts: 0,
      },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cacheableState));
  } catch (e) {
    // QuotaExceededError fallback: strip large data-URL images from cache (Firestore holds them)
    try {
      const strippedBackgrounds: SectionBackgroundMap = {};
      for (const [key, val] of Object.entries(newState.sectionBackgrounds)) {
        strippedBackgrounds[key] = {
          ...val,
          imageUrl: val.imageUrl?.startsWith('data:') ? '' : val.imageUrl,
        };
      }
      const slimState = {
        ...newState,
        profile: {
          ...newState.profile,
          avatarUrl: newState.profile.avatarUrl?.startsWith('data:')
            ? ''
            : newState.profile.avatarUrl,
        },
        sectionBackgrounds: strippedBackgrounds,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(slimState));
    } catch {
      console.warn('Skipping localStorage cache write due to browser quota:', e);
    }
  }
};

export const PortfolioProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PortfolioState>(() => {
    try {
      const saved =
        localStorage.getItem(STORAGE_KEY) ||
        localStorage.getItem('vishnu_portfolio_v4') ||
        localStorage.getItem('vishnu_portfolio_v3') ||
        localStorage.getItem('vishnu_portfolio_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.profile?.name?.includes('VISHNU VARDHAN')) {
          return {
            ...defaultState,
            ...parsed,
            profile: {
              ...initialProfile,
              ...parsed.profile,
              location:
                parsed.profile?.location && !parsed.profile.location.includes('Sanath Nagar')
                  ? parsed.profile.location
                  : initialProfile.location,
              githubUrl:
                parsed.profile?.githubUrl && !parsed.profile.githubUrl.includes('vishnuvardhan-dev')
                  ? parsed.profile.githubUrl
                  : initialProfile.githubUrl,
              avatarUrl: resolveSafeAvatarUrl(parsed.profile?.avatarUrl),
              photoLayout:
                parsed.profile?.avatarUrl &&
                !parsed.profile.avatarUrl.includes(
                  'Modern_Office_Portrait_with_Dream_Build_Grow_Sign'
                )
                  ? parsed.profile.photoLayout || 'card'
                  : 'card',
              photoPosition:
                parsed.profile?.avatarUrl &&
                !parsed.profile.avatarUrl.includes(
                  'Modern_Office_Portrait_with_Dream_Build_Grow_Sign'
                )
                  ? parsed.profile.photoPosition || 'center'
                  : 'center',
            },
            projects:
              Array.isArray(parsed.projects) && parsed.projects.length > 0
                ? parsed.projects.map((p: Project) => ({
                    ...p,
                    repoUrl: p.repoUrl
                      ? p.repoUrl.replace('vishnuvardhan-dev', 'VishnuBVRM')
                      : p.repoUrl,
                  }))
                : initialProjects,
            education:
              Array.isArray(parsed.education) && parsed.education.length >= 3
                ? parsed.education
                : initialEducation,
            securitySettings: {
              adminEmail: parsed.securitySettings?.adminEmail || initialSecuritySettings.adminEmail,
              adminPhone: parsed.securitySettings?.adminPhone || initialSecuritySettings.adminPhone,
              twoFactorEnabled: false,
              lastUpdated:
                parsed.securitySettings?.lastUpdated || initialSecuritySettings.lastUpdated,
              loginAttempts: 0,
            },
            skillHighlights:
              Array.isArray(parsed.skillHighlights) && parsed.skillHighlights.length > 0
                ? parsed.skillHighlights
                : initialSkillHighlights,
            navbarTabs:
              Array.isArray(parsed.navbarTabs) && parsed.navbarTabs.length > 0
                ? parsed.navbarTabs
                : defaultNavbarTabs,
            sectionBackgrounds: {
              ...initialSectionBackgrounds,
              ...(parsed.sectionBackgrounds || {}),
            },
          };
        }
      }
    } catch (e) {
      console.error('Error loading cached portfolio state', e);
    }
    return defaultState;
  });

  // Firebase Auth State
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState<boolean>(false);
  const [userEmail, setUserEmail] = useState<string>(OWNER_ADMIN_EMAIL);
  const [liveEditMode, setLiveEditMode] = useState<boolean>(false);

  // Modals & Navigation state
  const [selectedProjectForModal, setSelectedProjectForModal] = useState<Project | null>(null);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState<boolean>(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [isResumeModalOpen, setIsResumeModalOpen] = useState<boolean>(false);
  const [activeAdminTab, setActiveAdminTab] = useState<AdminTabType>('overview');
  const [quickEditTarget, setQuickEditTargetState] = useState<{
    type: QuickEditTargetType;
    id?: string;
  } | null>(null);

  // Background / Menu Customizer Modal state
  const [isBackgroundModalOpen, setIsBackgroundModalOpenState] = useState<boolean>(false);
  const [activeBackgroundSection, setActiveBackgroundSection] = useState<string>('overview');

  const pendingAdminTabRef = useRef<AdminTabType>('overview');
  const bgSaveTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const pendingBgSectionsRef = useRef<Set<string>>(new Set());
  const stateRef = useRef<PortfolioState>(state);
  stateRef.current = state;
  const autoSyncInFlightRef = useRef<boolean>(false);

  // Toast Notifications
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = Date.now().toString() + Math.random().toString(36).substring(2, 5);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      dismissToast(id);
    }, 4500);
  };

  // Load latest public portfolio data & section backgrounds from Firestore on mount
  useEffect(() => {
    let active = true;
    const hydrateFromCloud = async () => {
      try {
        const cloud = await fetchPublicPortfolioFromCloud();
        if (!active) return;
        const hasAnyCloudData = Boolean(
          cloud.profile ||
            cloud.skills ||
            cloud.projects ||
            cloud.experience ||
            cloud.certifications ||
            cloud.education ||
            cloud.navbarTabs ||
            cloud.sectionBackgrounds
        );
        if (!hasAnyCloudData) return;

        setState((prev) => {
          const merged: PortfolioState = {
            ...prev,
            profile: cloud.profile
              ? {
                  ...prev.profile,
                  ...cloud.profile,
                  avatarUrl: resolveSafeAvatarUrl(cloud.profile.avatarUrl || prev.profile.avatarUrl),
                }
              : prev.profile,
            skills: cloud.skills ?? prev.skills,
            skillHighlights: cloud.skillHighlights ?? prev.skillHighlights,
            projects: cloud.projects ?? prev.projects,
            experience: cloud.experience ?? prev.experience,
            certifications: cloud.certifications ?? prev.certifications,
            education: cloud.education ?? prev.education,
            navbarTabs: cloud.navbarTabs ?? prev.navbarTabs,
            sectionBackgrounds: cloud.sectionBackgrounds
              ? { ...prev.sectionBackgrounds, ...cloud.sectionBackgrounds }
              : prev.sectionBackgrounds,
          };
          saveLocalCacheSafe(merged);
          return merged;
        });
      } catch (err) {
        console.warn('Could not load portfolio from Firestore, using local cache:', err);
      }
    };

    void hydrateFromCloud();
    return () => {
      active = false;
    };
  }, []);

  // Track Firebase Auth session and verify admin privilege
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        clearWorkspaceSession();
        try {
          localStorage.removeItem(LOGIN_TIMESTAMP_KEY);
        } catch {
          /* ignore */
        }
        setIsLoggedIn(false);
        setLiveEditMode(false);
        setIsAuthReady(true);
        return;
      }

      try {
        const admin = await checkIsAdminUser(user);
        if (admin) {
          const now = Date.now();
          let loginTs = now;
          try {
            const stored = localStorage.getItem(LOGIN_TIMESTAMP_KEY);
            const parsed = stored ? Number(stored) : NaN;
            if (Number.isFinite(parsed) && parsed > 0) {
              loginTs = parsed;
            } else {
              localStorage.setItem(LOGIN_TIMESTAMP_KEY, String(now));
            }
          } catch {
            loginTs = now;
          }

          if (now - loginTs >= AUTO_LOGOUT_MS) {
            await performLogout('Session expired after 15 minutes. Please sign in again.');
            return;
          }

          setIsLoggedIn(true);
          setUserEmail(user.email || OWNER_ADMIN_EMAIL);
          setLiveEditMode(true);
          try {
            const adminMeta = await fetchAdminMetadataFromCloud();
            if (adminMeta) {
              setState((prev) => ({
                ...prev,
                securitySettings: {
                  ...prev.securitySettings,
                  adminEmail: adminMeta.adminEmail || prev.securitySettings.adminEmail,
                  adminPhone: adminMeta.adminPhone || prev.securitySettings.adminPhone,
                  lastUpdated: adminMeta.lastUpdated || prev.securitySettings.lastUpdated,
                },
              }));
            }
          } catch (err) {
            console.warn('Admin metadata fetch skipped:', err);
          }
        } else {
          setIsLoggedIn(false);
          setLiveEditMode(false);
        }
      } catch (err) {
        console.error('Failed to verify admin status:', err);
        setIsLoggedIn(false);
        setLiveEditMode(false);
      } finally {
        setIsAuthReady(true);
      }
    });

    return () => {
      unsubscribe();
      Object.values(bgSaveTimersRef.current).forEach((t) => clearTimeout(t));
    };
  }, []);

  // Auto logout 15 minutes after owner login (handles active tab and backgrounded tabs)
  useEffect(() => {
    if (!isLoggedIn) return;

    const getLoginTimestamp = (): number => {
      try {
        const stored = localStorage.getItem(LOGIN_TIMESTAMP_KEY);
        const parsed = stored ? Number(stored) : NaN;
        if (Number.isFinite(parsed) && parsed > 0) return parsed;
        const now = Date.now();
        localStorage.setItem(LOGIN_TIMESTAMP_KEY, String(now));
        return now;
      } catch {
        return Date.now();
      }
    };

    const elapsed = Date.now() - getLoginTimestamp();
    const remaining = AUTO_LOGOUT_MS - elapsed;

    if (remaining <= 0) {
      void performLogout('Session expired after 15 minutes. Please sign in again.');
      return;
    }

    const timeoutId = window.setTimeout(() => {
      void performLogout('Session expired after 15 minutes. Please sign in again.');
    }, remaining);

    const handleVisibilityCheck = () => {
      if (document.visibilityState === 'visible') {
        const currentElapsed = Date.now() - getLoginTimestamp();
        if (currentElapsed >= AUTO_LOGOUT_MS) {
          void performLogout('Session expired after 15 minutes. Please sign in again.');
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityCheck);

    return () => {
      window.clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', handleVisibilityCheck);
    };
  }, [isLoggedIn]);

  // Live cross-tab sync
  useEffect(() => {
    if (!('BroadcastChannel' in window)) return;
    const channel = new BroadcastChannel(BROADCAST_CHANNEL);
    channel.onmessage = (event) => {
      if (event.data?.type === 'STATE_UPDATE' && event.data.payload) {
        setState(event.data.payload);
      }
    };
    return () => channel.close();
  }, []);

  const persistLocalAndBroadcast = (newState: PortfolioState) => {
    setState(newState);
    saveLocalCacheSafe(newState);
    try {
      if ('BroadcastChannel' in window) {
        const channel = new BroadcastChannel(BROADCAST_CHANNEL);
        channel.postMessage({ type: 'STATE_UPDATE', payload: newState });
        channel.close();
      }
    } catch {
      /* ignore */
    }
  };

  const markSyncDirty = (dirty: boolean) => {
    try {
      if (dirty) {
        localStorage.setItem(CLOUD_SYNC_DIRTY_KEY, '1');
      } else {
        localStorage.removeItem(CLOUD_SYNC_DIRTY_KEY);
      }
    } catch {
      /* ignore */
    }
  };

  const isSyncDirty = (): boolean => {
    try {
      return localStorage.getItem(CLOUD_SYNC_DIRTY_KEY) === '1';
    } catch {
      return false;
    }
  };

  const runCloudWrite = async (fn: () => Promise<void>, label: string) => {
    if (!auth.currentUser) {
      markSyncDirty(true);
      return;
    }
    setIsSyncingCloud(true);
    try {
      await fn();
    } catch (err) {
      console.error(`Failed syncing ${label} to Firestore:`, err);
      markSyncDirty(true);
      showToast(`Saved locally. Will auto-sync ${label} to cloud automatically.`, 'info');
    } finally {
      setIsSyncingCloud(false);
    }
  };

  // Auto-sync pending/offline edits to Firestore on sign-in, reconnect, and tab hide
  useEffect(() => {
    if (!isLoggedIn) return;

    const flushPendingToCloud = async (silent: boolean) => {
      if (!auth.currentUser || autoSyncInFlightRef.current) return;

      const hasPendingBgs = pendingBgSectionsRef.current.size > 0;
      const dirty = isSyncDirty();
      if (!dirty && !hasPendingBgs) return;

      autoSyncInFlightRef.current = true;
      setIsSyncingCloud(true);
      try {
        const snapshot = stateRef.current;

        if (dirty) {
          await syncEntirePortfolioToCloud({
            profile: snapshot.profile,
            skills: snapshot.skills,
            skillHighlights: snapshot.skillHighlights,
            projects: snapshot.projects,
            experience: snapshot.experience,
            certifications: snapshot.certifications,
            education: snapshot.education,
            navbarTabs: snapshot.navbarTabs,
            sectionBackgrounds: snapshot.sectionBackgrounds,
          });
          await saveAdminMetadataToCloud(
            snapshot.securitySettings.adminEmail || OWNER_ADMIN_EMAIL,
            snapshot.securitySettings.adminPhone
          );
          markSyncDirty(false);
          pendingBgSectionsRef.current.clear();
          Object.values(bgSaveTimersRef.current).forEach((t) => clearTimeout(t));
        } else if (hasPendingBgs) {
          const sectionIds = Array.from(pendingBgSectionsRef.current);
          await Promise.all(
            sectionIds.map((id) => {
              if (bgSaveTimersRef.current[id]) {
                clearTimeout(bgSaveTimersRef.current[id]);
              }
              const bg = snapshot.sectionBackgrounds[id];
              return bg ? saveSectionBackgroundToCloud(id, bg) : Promise.resolve();
            })
          );
          pendingBgSectionsRef.current.clear();
        }

        if (!silent) {
          showToast('Pending changes auto-synced to cloud!', 'success');
        }
      } catch (err) {
        console.warn('Auto-sync to cloud deferred:', err);
        markSyncDirty(true);
      } finally {
        autoSyncInFlightRef.current = false;
        setIsSyncingCloud(false);
      }
    };

    if (isSyncDirty()) {
      void flushPendingToCloud(false);
    }

    const handleOnline = () => {
      void flushPendingToCloud(false);
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        void flushPendingToCloud(true);
      }
    };

    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isLoggedIn]);

  const setIsBackgroundModalOpen = (open: boolean) => {
    if (open && !isLoggedIn) {
      showToast('Admin sign-in required to change menu bar and background photos.', 'error');
      setIsLoginModalOpen(true);
      return;
    }
    setIsBackgroundModalOpenState(open);
  };

  const openBackgroundModal = (sectionId: string = 'overview') => {
    if (!isLoggedIn) {
      showToast('Admin sign-in required to customize menu bar & background photos.', 'error');
      setIsLoginModalOpen(true);
      return;
    }
    setActiveBackgroundSection(sectionId);
    setIsBackgroundModalOpenState(true);
  };

  const setQuickEditTarget = (target: { type: QuickEditTargetType; id?: string } | null) => {
    if (target && !isLoggedIn) {
      showToast('Admin sign-in required to edit portfolio items.', 'error');
      setIsLoginModalOpen(true);
      return;
    }
    setQuickEditTargetState(target);
  };

  const handleSetIsAdminModalOpen = (open: boolean) => {
    if (open && !isLoggedIn) {
      setIsLoginModalOpen(true);
      return;
    }
    setIsAdminModalOpen(open);
  };

  const openAdminOrLogin = (tab: AdminTabType = 'overview') => {
    if (isLoggedIn) {
      setActiveAdminTab(tab);
      setIsAdminModalOpen(true);
    } else {
      pendingAdminTabRef.current = tab;
      setIsLoginModalOpen(true);
    }
  };

  const mapAuthError = (err: unknown): string => {
    const code =
      err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : '';
    switch (code) {
      case 'auth/operation-not-allowed':
        return 'Email/Password sign-in is not enabled yet in Firebase Console (Authentication → Sign-in method → Email/Password). Please enable it and add your owner user.';
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Invalid email or password. Please check your credentials and try again.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/email-already-in-use':
        return 'That email address is already registered to another account.';
      case 'auth/weak-password':
        return 'Password is too weak. Please use at least 6 characters (8+ recommended).';
      case 'auth/requires-recent-login':
        return 'For your security, please enter your current password or sign in again.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a moment and try again.';
      case 'auth/network-request-failed':
        return 'Network error. Please check your internet connection.';
      default:
        return 'Authentication request failed. Please verify your credentials and try again.';
    }
  };

  // Real Firebase Email & Password Sign-In
  const loginWithEmail = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      return { ok: false, error: 'Please enter both your email and password.' };
    }

    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      if (!cred.user.emailVerified) {
        try {
          await sendEmailVerification(cred.user);
        } catch {
          /* ignore rate limit */
        }
        await signOut(auth);
        const msg =
          'Email not verified yet. A verification link has been sent to your inbox — please verify and sign in again.';
        showToast(msg, 'info');
        return { ok: false, error: msg };
      }

      const isAdmin = await checkIsAdminUser(cred.user);
      if (!isAdmin) {
        await signOut(auth);
        const msg = `Signed in as ${cred.user.email || cleanEmail}, but only the verified portfolio owner can edit.`;
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }

      try {
        localStorage.setItem(LOGIN_TIMESTAMP_KEY, String(Date.now()));
      } catch {
        /* ignore */
      }
      setIsLoggedIn(true);
      setUserEmail(cred.user.email || OWNER_ADMIN_EMAIL);
      setLiveEditMode(true);
      setIsLoginModalOpen(false);
      setActiveAdminTab(pendingAdminTabRef.current || 'overview');
      setIsAdminModalOpen(true);
      pendingAdminTabRef.current = 'overview';

      // Auto-populate cloud data once if Firestore is currently empty
      void (async () => {
        try {
          const cloud = await fetchPublicPortfolioFromCloud();
          if (!cloud.profile) {
            setIsSyncingCloud(true);
            await syncEntirePortfolioToCloud({
              profile: state.profile,
              skills: state.skills,
              skillHighlights: state.skillHighlights,
              projects: state.projects,
              experience: state.experience,
              certifications: state.certifications,
              education: state.education,
              navbarTabs: state.navbarTabs,
              sectionBackgrounds: state.sectionBackgrounds,
            });
            await saveAdminMetadataToCloud(
              cred.user.email || OWNER_ADMIN_EMAIL,
              state.securitySettings.adminPhone
            );
            markSyncDirty(false);
            showToast('Signed in! Portfolio data auto-synced to Firestore.', 'success');
          } else {
            showToast('Signed in as Admin. Auto-sync to cloud is active!', 'success');
          }
        } catch (err) {
          console.warn('Initial cloud sync check failed:', err);
          markSyncDirty(true);
          showToast('Signed in as Admin. Auto-sync to cloud will retry automatically.', 'info');
        } finally {
          setIsSyncingCloud(false);
        }
      })();
      return { ok: true };
    } catch (err) {
      const msg = mapAuthError(err);
      showToast(msg, 'error');
      return { ok: false, error: msg };
    }
  };

  const resetPassword = async (email: string): Promise<{ ok: boolean; error?: string }> => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      return { ok: false, error: 'Enter your admin email address first.' };
    }
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      showToast('Password reset link sent to your email inbox.', 'success');
      return { ok: true };
    } catch (err) {
      const msg = mapAuthError(err);
      showToast(msg, 'error');
      return { ok: false, error: msg };
    }
  };

  const changeAdminPassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const user = auth.currentUser;
    if (!isLoggedIn || !user || !user.email) {
      return { ok: false, error: 'Please sign in as the admin first.' };
    }
    if (!currentPassword || !newPassword) {
      return { ok: false, error: 'Please enter both your current and new password.' };
    }
    if (newPassword.length < 6) {
      return { ok: false, error: 'New password must be at least 6 characters long.' };
    }
    if (currentPassword === newPassword) {
      return { ok: false, error: 'New password must be different from your current password.' };
    }
    try {
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);
      showToast('Admin password updated in Firebase Authentication!', 'success');
      return { ok: true };
    } catch (err) {
      const msg = mapAuthError(err);
      showToast(msg, 'error');
      return { ok: false, error: msg };
    }
  };

  const changeAdminEmail = async (
    newEmail: string,
    currentPassword: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const user = auth.currentUser;
    if (!isLoggedIn || !user || !user.email) {
      return { ok: false, error: 'Please sign in as the admin first.' };
    }
    const cleanNewEmail = newEmail.trim();
    if (!cleanNewEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanNewEmail)) {
      return { ok: false, error: 'Please enter a valid new email address.' };
    }
    if (!currentPassword) {
      return { ok: false, error: 'Please enter your current password to confirm this change.' };
    }
    if (cleanNewEmail.toLowerCase() === user.email.toLowerCase()) {
      return { ok: false, error: 'The new email address is the same as your current email.' };
    }
    try {
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      // Persist UID-based admin role before email switches so Firestore write access is retained
      try {
        await ensureOwnerAdminRoleDoc(user, cleanNewEmail);
      } catch (roleErr) {
        console.warn('Could not persist UID admin role doc before email change:', roleErr);
      }
      await verifyBeforeUpdateEmail(user, cleanNewEmail);
      const msg = `Verification link sent to ${cleanNewEmail}. Click it to complete the email change, then sign in with your new email.`;
      showToast(msg, 'success');
      return { ok: true };
    } catch (err) {
      const msg = mapAuthError(err);
      showToast(msg, 'error');
      return { ok: false, error: msg };
    }
  };

  const performLogout = async (message: string = 'Signed out of admin dashboard') => {
    clearWorkspaceSession();
    try {
      localStorage.removeItem(LOGIN_TIMESTAMP_KEY);
    } catch {
      /* ignore */
    }
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Sign-out error:', err);
    }
    setIsLoggedIn(false);
    setLiveEditMode(false);
    setIsAdminModalOpen(false);
    setIsBackgroundModalOpenState(false);
    setQuickEditTargetState(null);
    showToast(message, 'info');
  };

  const logout = async () => {
    await performLogout('Signed out of admin dashboard');
  };

  const toggleLiveEdit = () => {
    if (!isLoggedIn) return;
    setLiveEditMode((prev) => !prev);
    showToast(
      !liveEditMode
        ? 'Live Edit Mode Enabled - Click any section or menu tab to edit'
        : 'Live Edit Mode Disabled',
      'info'
    );
  };

  const updateAdminSecurity = (email: string, phone?: string) => {
    if (!isLoggedIn) {
      showToast('Authentication required.', 'error');
      return;
    }
    const updated: SecuritySettings = {
      adminEmail: email.trim() || OWNER_ADMIN_EMAIL,
      adminPhone: phone?.trim() || state.securitySettings?.adminPhone || '+91 9290105665',
      twoFactorEnabled: false,
      lastUpdated: new Date().toISOString(),
      loginAttempts: 0,
    };
    const nextState = { ...state, securitySettings: updated };
    persistLocalAndBroadcast(nextState);
    setUserEmail(updated.adminEmail);
    void runCloudWrite(
      () => saveAdminMetadataToCloud(updated.adminEmail, updated.adminPhone),
      'admin settings'
    );
    showToast('Admin contact settings saved to cloud', 'success');
  };

  const syncAllToCloud = async (): Promise<boolean> => {
    if (!isLoggedIn || !auth.currentUser) {
      showToast('Admin sign-in required to sync data to cloud.', 'error');
      return false;
    }
    setIsSyncingCloud(true);
    try {
      await syncEntirePortfolioToCloud({
        profile: state.profile,
        skills: state.skills,
        skillHighlights: state.skillHighlights,
        projects: state.projects,
        experience: state.experience,
        certifications: state.certifications,
        education: state.education,
        navbarTabs: state.navbarTabs,
        sectionBackgrounds: state.sectionBackgrounds,
      });
      await saveAdminMetadataToCloud(
        state.securitySettings.adminEmail || OWNER_ADMIN_EMAIL,
        state.securitySettings.adminPhone
      );
      markSyncDirty(false);
      pendingBgSectionsRef.current.clear();
      showToast('All portfolio data and section backgrounds synced to Firestore!', 'success');
      return true;
    } catch (err) {
      console.error('Batch cloud sync failed:', err);
      markSyncDirty(true);
      showToast('Could not sync all data to Firestore. Will retry automatically.', 'error');
      return false;
    } finally {
      setIsSyncingCloud(false);
    }
  };

  // Profile operations (Admin-only)
  const updateProfile = (updates: Partial<Profile>) => {
    if (!isLoggedIn) return;
    const updatedProfile = { ...state.profile, ...updates };
    persistLocalAndBroadcast({ ...state, profile: updatedProfile });
    void runCloudWrite(() => saveProfileToCloud(updatedProfile), 'profile');
    showToast('Profile updated and saved to cloud');
  };

  // Project operations (Admin-only)
  const addProject = (projectData: Omit<Project, 'id'>) => {
    if (!isLoggedIn) return;
    const newProject: Project = {
      ...projectData,
      id: `proj-${Date.now()}`,
      order: state.projects.length + 1,
    };
    const nextProjects = [newProject, ...state.projects];
    persistLocalAndBroadcast({ ...state, projects: nextProjects });
    void runCloudWrite(() => saveProjectsToCloud(nextProjects), 'projects');
    showToast(`Project "${newProject.title}" added and saved`);
  };

  const updateProject = (id: string, updates: Partial<Project>) => {
    if (!isLoggedIn) return;
    const nextProjects = state.projects.map((p) => (p.id === id ? { ...p, ...updates } : p));
    persistLocalAndBroadcast({ ...state, projects: nextProjects });
    void runCloudWrite(() => saveProjectsToCloud(nextProjects), 'projects');
    showToast('Project updated and saved');
  };

  const deleteProject = (id: string) => {
    if (!isLoggedIn) return;
    const target = state.projects.find((p) => p.id === id);
    const nextProjects = state.projects.filter((p) => p.id !== id);
    persistLocalAndBroadcast({ ...state, projects: nextProjects });
    void runCloudWrite(() => saveProjectsToCloud(nextProjects), 'projects');
    showToast(`Deleted project "${target?.title || id}"`, 'info');
  };

  const reorderProjects = (orderedIds: string[]) => {
    if (!isLoggedIn) return;
    const projectMap = new Map(state.projects.map((p) => [p.id, p]));
    const reordered: Project[] = [];
    orderedIds.forEach((id, index) => {
      const p = projectMap.get(id);
      if (p) reordered.push({ ...p, order: index + 1 });
    });
    state.projects.forEach((p) => {
      if (!orderedIds.includes(p.id)) {
        reordered.push({ ...p, order: reordered.length + 1 });
      }
    });
    persistLocalAndBroadcast({ ...state, projects: reordered });
    void runCloudWrite(() => saveProjectsToCloud(reordered), 'projects');
    showToast('Projects reordered and saved');
  };

  // Skill operations (Admin-only)
  const addSkill = (skillData: Omit<Skill, 'id'>) => {
    if (!isLoggedIn) return;
    const newSkill: Skill = { ...skillData, id: `skill-${Date.now()}` };
    const nextSkills = [...state.skills, newSkill];
    persistLocalAndBroadcast({ ...state, skills: nextSkills });
    void runCloudWrite(() => saveSkillsToCloud(nextSkills, state.skillHighlights), 'skills');
    showToast(`Skill "${newSkill.name}" added`);
  };

  const updateSkill = (id: string, updates: Partial<Skill>) => {
    if (!isLoggedIn) return;
    const nextSkills = state.skills.map((s) => (s.id === id ? { ...s, ...updates } : s));
    persistLocalAndBroadcast({ ...state, skills: nextSkills });
    void runCloudWrite(() => saveSkillsToCloud(nextSkills, state.skillHighlights), 'skills');
    showToast('Skill updated');
  };

  const deleteSkill = (id: string) => {
    if (!isLoggedIn) return;
    const target = state.skills.find((s) => s.id === id);
    const nextSkills = state.skills.filter((s) => s.id !== id);
    persistLocalAndBroadcast({ ...state, skills: nextSkills });
    void runCloudWrite(() => saveSkillsToCloud(nextSkills, state.skillHighlights), 'skills');
    showToast(`Deleted skill "${target?.name || id}"`, 'info');
  };

  // Skill highlight card operations (Admin-only)
  const addSkillHighlight = (highlightData: Omit<SkillHighlight, 'id'>) => {
    if (!isLoggedIn) return;
    const newHighlight: SkillHighlight = {
      ...highlightData,
      id: `highlight-${Date.now()}`,
    };
    const nextHighlights = [...state.skillHighlights, newHighlight];
    persistLocalAndBroadcast({ ...state, skillHighlights: nextHighlights });
    void runCloudWrite(() => saveSkillsToCloud(state.skills, nextHighlights), 'skills');
    showToast(`Added card "${newHighlight.title}"`);
  };

  const updateSkillHighlight = (id: string, updates: Partial<SkillHighlight>) => {
    if (!isLoggedIn) return;
    const nextHighlights = state.skillHighlights.map((h) =>
      h.id === id ? { ...h, ...updates } : h
    );
    persistLocalAndBroadcast({ ...state, skillHighlights: nextHighlights });
    void runCloudWrite(() => saveSkillsToCloud(state.skills, nextHighlights), 'skills');
    showToast('Skill card updated');
  };

  const deleteSkillHighlight = (id: string) => {
    if (!isLoggedIn) return;
    const target = state.skillHighlights.find((h) => h.id === id);
    const nextHighlights = state.skillHighlights.filter((h) => h.id !== id);
    persistLocalAndBroadcast({ ...state, skillHighlights: nextHighlights });
    void runCloudWrite(() => saveSkillsToCloud(state.skills, nextHighlights), 'skills');
    showToast(`Deleted card "${target?.title || id}"`, 'info');
  };

  // Experience operations (Admin-only)
  const addExperience = (expData: Omit<Experience, 'id'>) => {
    if (!isLoggedIn) return;
    const newExp: Experience = { ...expData, id: `exp-${Date.now()}` };
    const nextExperience = [newExp, ...state.experience];
    persistLocalAndBroadcast({ ...state, experience: nextExperience });
    void runCloudWrite(() => saveExperienceToCloud(nextExperience), 'experience');
    showToast(`Added experience at ${newExp.company}`);
  };

  const updateExperience = (id: string, updates: Partial<Experience>) => {
    if (!isLoggedIn) return;
    const nextExperience = state.experience.map((e) => (e.id === id ? { ...e, ...updates } : e));
    persistLocalAndBroadcast({ ...state, experience: nextExperience });
    void runCloudWrite(() => saveExperienceToCloud(nextExperience), 'experience');
    showToast('Experience updated');
  };

  const deleteExperience = (id: string) => {
    if (!isLoggedIn) return;
    const nextExperience = state.experience.filter((e) => e.id !== id);
    persistLocalAndBroadcast({ ...state, experience: nextExperience });
    void runCloudWrite(() => saveExperienceToCloud(nextExperience), 'experience');
    showToast('Experience entry removed', 'info');
  };

  // Education operations (Admin-only)
  const addEducation = (eduData: Omit<Education, 'id'>) => {
    if (!isLoggedIn) return;
    const newEdu: Education = { ...eduData, id: `edu-${Date.now()}` };
    const nextEducation = [...state.education, newEdu];
    persistLocalAndBroadcast({ ...state, education: nextEducation });
    void runCloudWrite(() => saveEducationToCloud(nextEducation), 'education');
    showToast(`Added education "${newEdu.degree}"`);
  };

  const updateEducation = (id: string, updates: Partial<Education>) => {
    if (!isLoggedIn) return;
    const nextEducation = state.education.map((e) => (e.id === id ? { ...e, ...updates } : e));
    persistLocalAndBroadcast({ ...state, education: nextEducation });
    void runCloudWrite(() => saveEducationToCloud(nextEducation), 'education');
    showToast('Education record updated');
  };

  const deleteEducation = (id: string) => {
    if (!isLoggedIn) return;
    const nextEducation = state.education.filter((e) => e.id !== id);
    persistLocalAndBroadcast({ ...state, education: nextEducation });
    void runCloudWrite(() => saveEducationToCloud(nextEducation), 'education');
    showToast('Education record removed', 'info');
  };

  // Certification operations (Admin-only)
  const addCertification = (certData: Omit<Certification, 'id'>) => {
    if (!isLoggedIn) return;
    const newCert: Certification = { ...certData, id: `cert-${Date.now()}` };
    const nextCerts = [...state.certifications, newCert];
    persistLocalAndBroadcast({ ...state, certifications: nextCerts });
    void runCloudWrite(() => saveCertificationsToCloud(nextCerts), 'certifications');
    showToast(`Added certification "${newCert.title}"`);
  };

  const updateCertification = (id: string, updates: Partial<Certification>) => {
    if (!isLoggedIn) return;
    const nextCerts = state.certifications.map((c) => (c.id === id ? { ...c, ...updates } : c));
    persistLocalAndBroadcast({ ...state, certifications: nextCerts });
    void runCloudWrite(() => saveCertificationsToCloud(nextCerts), 'certifications');
    showToast('Certification updated');
  };

  const deleteCertification = (id: string) => {
    if (!isLoggedIn) return;
    const nextCerts = state.certifications.filter((c) => c.id !== id);
    persistLocalAndBroadcast({ ...state, certifications: nextCerts });
    void runCloudWrite(() => saveCertificationsToCloud(nextCerts), 'certifications');
    showToast('Certification removed', 'info');
  };

  // Menu Bar (Navbar Tabs) Mutators (Admin-only)
  const updateNavbarTab = (id: string, updates: Partial<NavbarTab>) => {
    if (!isLoggedIn) return;
    const nextTabs = state.navbarTabs.map((t) => (t.id === id ? { ...t, ...updates } : t));
    persistLocalAndBroadcast({ ...state, navbarTabs: nextTabs });
    void runCloudWrite(() => saveNavbarToCloud(nextTabs), 'navigation');
    showToast('Menu bar tab updated');
  };

  const addNavbarTab = (tabData: Omit<NavbarTab, 'id'>) => {
    if (!isLoggedIn) return;
    const id = tabData.name.toLowerCase().replace(/[^a-z0-9]/g, '-') || `tab-${Date.now()}`;
    const newTab: NavbarTab = {
      ...tabData,
      id,
      order: state.navbarTabs.length + 1,
      visible: true,
    };
    const nextTabs = [...state.navbarTabs, newTab];
    const defaultBg: SectionBackground = {
      imageUrl: '',
      overlayOpacity: 80,
      blur: 0,
      repeat: 'no-repeat',
      size: 'cover',
      position: 'center',
    };
    persistLocalAndBroadcast({
      ...state,
      navbarTabs: nextTabs,
      sectionBackgrounds: { ...state.sectionBackgrounds, [id]: defaultBg },
    });
    void runCloudWrite(async () => {
      await saveNavbarToCloud(nextTabs);
      await saveSectionBackgroundToCloud(id, defaultBg);
    }, 'navigation');
    showToast(`Menu bar tab "${newTab.name}" added`);
  };

  const deleteNavbarTab = (id: string) => {
    if (!isLoggedIn) return;
    const nextTabs = state.navbarTabs.filter((t) => t.id !== id);
    const nextBgs = { ...state.sectionBackgrounds };
    delete nextBgs[id];
    persistLocalAndBroadcast({ ...state, navbarTabs: nextTabs, sectionBackgrounds: nextBgs });
    void runCloudWrite(async () => {
      await saveNavbarToCloud(nextTabs);
      await deleteSectionBackgroundFromCloud(id);
    }, 'navigation');
    showToast('Menu bar tab removed', 'info');
  };

  const reorderNavbarTabs = (orderedIds: string[]) => {
    if (!isLoggedIn) return;
    const tabMap = new Map(state.navbarTabs.map((t) => [t.id, t]));
    const reordered: NavbarTab[] = [];
    orderedIds.forEach((id, idx) => {
      const t = tabMap.get(id);
      if (t) reordered.push({ ...t, order: idx + 1 });
    });
    state.navbarTabs.forEach((t) => {
      if (!orderedIds.includes(t.id)) reordered.push({ ...t, order: reordered.length + 1 });
    });
    persistLocalAndBroadcast({ ...state, navbarTabs: reordered });
    void runCloudWrite(() => saveNavbarToCloud(reordered), 'navigation');
    showToast('Menu bar tabs reordered');
  };

  const resetNavbarTabs = () => {
    if (!isLoggedIn) return;
    persistLocalAndBroadcast({ ...state, navbarTabs: defaultNavbarTabs });
    void runCloudWrite(() => saveNavbarToCloud(defaultNavbarTabs), 'navigation');
    showToast('Menu bar tabs reset to default', 'info');
  };

  // Section Background Mutators (Admin-only, per-section cloud doc with debounce for slider drags)
  const updateSectionBackground = (
    sectionId: string,
    updates: Partial<SectionBackground>,
    options?: { silent?: boolean; immediateCloud?: boolean }
  ) => {
    if (!isLoggedIn) return;
    const current = state.sectionBackgrounds[sectionId] || {
      imageUrl: '',
      overlayOpacity: 80,
      blur: 0,
      repeat: 'no-repeat' as const,
      size: 'cover' as const,
      position: 'center',
    };
    const nextBg: SectionBackground = { ...current, ...updates };
    const updatedMap: SectionBackgroundMap = {
      ...state.sectionBackgrounds,
      [sectionId]: nextBg,
    };
    persistLocalAndBroadcast({ ...state, sectionBackgrounds: updatedMap });

    if (bgSaveTimersRef.current[sectionId]) {
      clearTimeout(bgSaveTimersRef.current[sectionId]);
    }

    if (options?.immediateCloud) {
      pendingBgSectionsRef.current.delete(sectionId);
      void runCloudWrite(
        () => saveSectionBackgroundToCloud(sectionId, nextBg),
        `${sectionId} background`
      );
    } else {
      pendingBgSectionsRef.current.add(sectionId);
      bgSaveTimersRef.current[sectionId] = setTimeout(() => {
        pendingBgSectionsRef.current.delete(sectionId);
        void runCloudWrite(
          () => saveSectionBackgroundToCloud(sectionId, nextBg),
          `${sectionId} background`
        );
      }, 1000);
    }

    if (!options?.silent) {
      showToast(`Background for "${sectionId}" updated and syncing to cloud!`, 'success');
    }
  };

  const resetSectionBackground = (sectionId: string) => {
    if (!isLoggedIn) return;
    if (bgSaveTimersRef.current[sectionId]) {
      clearTimeout(bgSaveTimersRef.current[sectionId]);
    }
    const defaultBg: SectionBackground = initialSectionBackgrounds[sectionId] || {
      imageUrl: '',
      overlayOpacity: 80,
      blur: 0,
      repeat: 'no-repeat',
      size: 'cover',
      position: 'center',
    };
    const updatedMap: SectionBackgroundMap = {
      ...state.sectionBackgrounds,
      [sectionId]: defaultBg,
    };
    persistLocalAndBroadcast({ ...state, sectionBackgrounds: updatedMap });
    void runCloudWrite(
      () => saveSectionBackgroundToCloud(sectionId, defaultBg),
      `${sectionId} background`
    );
    showToast(`Background for "${sectionId}" reset to default`, 'info');
  };

  const resetAllSectionBackgrounds = () => {
    if (!isLoggedIn) return;
    Object.values(bgSaveTimersRef.current).forEach((t) => clearTimeout(t));
    persistLocalAndBroadcast({ ...state, sectionBackgrounds: initialSectionBackgrounds });
    void runCloudWrite(async () => {
      await Promise.all(
        Object.entries(initialSectionBackgrounds).map(([id, bg]) =>
          saveSectionBackgroundToCloud(id, bg)
        )
      );
    }, 'section backgrounds');
    showToast('All section background photos reset to default', 'info');
  };

  // Backup and Restore (Admin-only)
  const getBackupJson = (): string => JSON.stringify(state, null, 2);

  const exportBackup = () => {
    if (!isLoggedIn) return;
    try {
      const dataStr =
        'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute(
        'download',
        `vishnu_vardhan_portfolio_backup_${new Date().toISOString().split('T')[0]}.json`
      );
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      showToast('Portfolio data exported as JSON backup');
    } catch {
      showToast('Failed to export data', 'error');
    }
  };

  const importBackup = (jsonData: string): boolean => {
    if (!isLoggedIn) return false;
    try {
      const parsed = JSON.parse(jsonData);
      if (parsed.profile && parsed.projects && parsed.skills) {
        const nextState: PortfolioState = {
          profile: { ...initialProfile, ...parsed.profile },
          skills: parsed.skills,
          skillHighlights:
            Array.isArray(parsed.skillHighlights) && parsed.skillHighlights.length > 0
              ? parsed.skillHighlights
              : initialSkillHighlights,
          projects: parsed.projects,
          experience: Array.isArray(parsed.experience) ? parsed.experience : initialExperience,
          certifications: Array.isArray(parsed.certifications)
            ? parsed.certifications
            : initialCertifications,
          education: Array.isArray(parsed.education) ? parsed.education : initialEducation,
          securitySettings: {
            adminEmail: parsed.securitySettings?.adminEmail || OWNER_ADMIN_EMAIL,
            adminPhone: parsed.securitySettings?.adminPhone || initialSecuritySettings.adminPhone,
            twoFactorEnabled: false,
            lastUpdated: new Date().toISOString(),
            loginAttempts: 0,
          },
          navbarTabs:
            Array.isArray(parsed.navbarTabs) && parsed.navbarTabs.length > 0
              ? parsed.navbarTabs
              : defaultNavbarTabs,
          sectionBackgrounds: {
            ...initialSectionBackgrounds,
            ...(parsed.sectionBackgrounds || {}),
          },
        };
        persistLocalAndBroadcast(nextState);
        void runCloudWrite(
          () =>
            syncEntirePortfolioToCloud({
              profile: nextState.profile,
              skills: nextState.skills,
              skillHighlights: nextState.skillHighlights,
              projects: nextState.projects,
              experience: nextState.experience,
              certifications: nextState.certifications,
              education: nextState.education,
              navbarTabs: nextState.navbarTabs,
              sectionBackgrounds: nextState.sectionBackgrounds,
            }),
          'imported backup'
        );
        showToast('Portfolio backup restored and synced to cloud!', 'success');
        return true;
      }
      throw new Error('Invalid schema structure');
    } catch {
      showToast('Error importing file: invalid portfolio JSON structure', 'error');
      return false;
    }
  };

  const resetToDefaults = () => {
    if (!isLoggedIn) return;
    persistLocalAndBroadcast(defaultState);
    void runCloudWrite(
      () =>
        syncEntirePortfolioToCloud({
          profile: defaultState.profile,
          skills: defaultState.skills,
          skillHighlights: defaultState.skillHighlights,
          projects: defaultState.projects,
          experience: defaultState.experience,
          certifications: defaultState.certifications,
          education: defaultState.education,
          navbarTabs: defaultState.navbarTabs,
          sectionBackgrounds: defaultState.sectionBackgrounds,
        }),
      'portfolio defaults'
    );
    showToast('Reset portfolio to defaults and synced to cloud', 'info');
  };

  return (
    <PortfolioContext.Provider
      value={{
        profile: state.profile,
        skills: state.skills,
        skillHighlights: state.skillHighlights,
        projects: state.projects,
        experience: state.experience,
        certifications: state.certifications,
        education: state.education,
        securitySettings: state.securitySettings,
        navbarTabs: state.navbarTabs,
        sectionBackgrounds: state.sectionBackgrounds,

        isLoggedIn,
        isAuthReady,
        isSyncingCloud,
        userEmail,
        liveEditMode,
        toggleLiveEdit,
        loginWithEmail,
        resetPassword,
        changeAdminPassword,
        changeAdminEmail,
        logout,
        updateAdminSecurity,
        syncAllToCloud,

        isLoginModalOpen,
        setIsLoginModalOpen,
        openAdminOrLogin,

        updateProfile,
        addProject,
        updateProject,
        deleteProject,
        reorderProjects,

        addSkill,
        updateSkill,
        deleteSkill,

        addSkillHighlight,
        updateSkillHighlight,
        deleteSkillHighlight,

        addExperience,
        updateExperience,
        deleteExperience,

        addEducation,
        updateEducation,
        deleteEducation,

        addCertification,
        updateCertification,
        deleteCertification,

        updateNavbarTab,
        addNavbarTab,
        deleteNavbarTab,
        reorderNavbarTabs,
        resetNavbarTabs,

        updateSectionBackground,
        resetSectionBackground,
        resetAllSectionBackgrounds,

        exportBackup,
        getBackupJson,
        importBackup,
        resetToDefaults,

        selectedProjectForModal,
        setSelectedProjectForModal,
        isAdminModalOpen,
        setIsAdminModalOpen: handleSetIsAdminModalOpen,
        isResumeModalOpen,
        setIsResumeModalOpen,
        activeAdminTab,
        setActiveAdminTab,

        isBackgroundModalOpen,
        setIsBackgroundModalOpen,
        activeBackgroundSection,
        setActiveBackgroundSection,
        openBackgroundModal,

        quickEditTarget,
        setQuickEditTarget,

        toasts,
        dismissToast,
        showToast,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
};

export const usePortfolio = () => {
  const context = useContext(PortfolioContext);
  if (!context) {
    throw new Error('usePortfolio must be used within a PortfolioProvider');
  }
  return context;
};
