import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  writeBatch,
  deleteDoc,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  db,
  OWNER_ADMIN_EMAIL,
  OperationType,
  handleFirestoreError,
} from '../lib/firebase';
import {
  Profile,
  Skill,
  SkillHighlight,
  Project,
  Experience,
  Certification,
  Education,
  NavbarTab,
  SectionBackground,
  SectionBackgroundMap,
} from '../types';

export interface CloudPortfolioData {
  profile?: Profile;
  skills?: Skill[];
  skillHighlights?: SkillHighlight[];
  projects?: Project[];
  experience?: Experience[];
  certifications?: Certification[];
  education?: Education[];
  navbarTabs?: NavbarTab[];
  sectionBackgrounds?: SectionBackgroundMap;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const MAX_BG_IMAGE_CHARS = 850000;
const MAX_AVATAR_CHARS = 750000;

export const sanitizeId = (raw: string): string => {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100);
  return VALID_ID_REGEX.test(cleaned) && cleaned.length > 0 ? cleaned : `section-${Date.now()}`;
};

const clampStr = (value: unknown, maxLen: number): string =>
  typeof value === 'string' ? value.slice(0, maxLen) : '';

const stripUndefinedDeep = <T,>(value: T): T => {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
};

const clampNumber = (val: unknown, min: number, max: number, fallback: number): number => {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.min(max, Math.max(min, n));
};

const sanitizeProfilePayload = (profile: Profile) => {
  const validAvailability = ['actively_interviewing', 'open_to_offers', 'busy'].includes(
    profile.availabilityStatus
  )
    ? profile.availabilityStatus
    : 'actively_interviewing';

  const rawAvatar = typeof profile.avatarUrl === 'string' ? profile.avatarUrl : '';
  const isEphemeralLocalPath =
    rawAvatar.startsWith('/src/') ||
    rawAvatar.startsWith('/assets/') ||
    rawAvatar.startsWith('/@fs/') ||
    rawAvatar.includes('Modern_Office_Portrait_with_Dream_Build_Grow_Sign');
  const safeAvatar =
    isEphemeralLocalPath || rawAvatar.length > MAX_AVATAR_CHARS ? '' : rawAvatar;

  const photoLayout = ['top-to-bottom', 'card', 'background'].includes(profile.photoLayout || '')
    ? profile.photoLayout
    : 'card';
  const photoPosition = ['top', 'center', 'bottom'].includes(profile.photoPosition || '')
    ? profile.photoPosition
    : 'center';

  return {
    name: clampStr(profile.name, 160) || 'VISHNU VARDHAN CHINTALA',
    title: clampStr(profile.title, 200),
    headline: clampStr(profile.headline, 400),
    bio: clampStr(profile.bio, 2000),
    email: clampStr(profile.email, 200),
    phone: clampStr(profile.phone, 60),
    whatsapp: clampStr(profile.whatsapp, 60),
    location: clampStr(profile.location, 400),
    githubUrl: clampStr(profile.githubUrl, 500),
    linkedinUrl: clampStr(profile.linkedinUrl, 500),
    portfolioUrl: clampStr(profile.portfolioUrl, 500),
    yearsExperience: clampNumber(profile.yearsExperience, 0, 80, 1),
    availabilityStatus: validAvailability,
    availableFor: Array.isArray(profile.availableFor) ? profile.availableFor.slice(0, 30) : [],
    preferredLocations: Array.isArray(profile.preferredLocations)
      ? profile.preferredLocations.slice(0, 30)
      : [],
    salaryExpectation: clampStr(profile.salaryExpectation, 200),
    aboutHighlights: Array.isArray(profile.aboutHighlights)
      ? profile.aboutHighlights.slice(0, 30)
      : [],
    resumePdfUrl: clampStr(profile.resumePdfUrl, 1000),
    avatarUrl: safeAvatar,
    photoLayout,
    photoPosition,
    softSkills: Array.isArray(profile.softSkills) ? profile.softSkills.slice(0, 40) : [],
    languages: Array.isArray(profile.languages) ? profile.languages.slice(0, 30) : [],
    updatedAt: serverTimestamp(),
  };
};

const sanitizeSectionBgPayload = (sectionId: string, bg: SectionBackground) => {
  const safeId = sanitizeId(sectionId);
  const rawImg = typeof bg.imageUrl === 'string' ? bg.imageUrl : '';
  const safeImageUrl = rawImg.length <= MAX_BG_IMAGE_CHARS ? rawImg : '';
  const repeat = ['no-repeat', 'repeat', 'repeat-x', 'repeat-y'].includes(bg.repeat || '')
    ? bg.repeat
    : 'no-repeat';
  const size = ['cover', 'contain', 'auto'].includes(bg.size || '') ? bg.size : 'cover';

  return {
    sectionId: safeId,
    imageUrl: safeImageUrl,
    overlayOpacity: clampNumber(bg.overlayOpacity, 0, 100, 85),
    blur: clampNumber(bg.blur, 0, 20, 0),
    repeat,
    size,
    position: clampStr(bg.position || 'center', 60) || 'center',
    updatedAt: serverTimestamp(),
  };
};

export const checkIsAdminUser = async (user: User | null): Promise<boolean> => {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
};

export const ensureOwnerAdminRoleDoc = async (user: User, targetEmail?: string): Promise<void> => {
  if (!user.emailVerified) return;
  if (user.email?.toLowerCase() !== OWNER_ADMIN_EMAIL.toLowerCase()) return;
  const path = `admins/${user.uid}`;
  try {
    const ref = doc(db, 'admins', user.uid);
    await setDoc(ref, {
      email: clampStr(targetEmail || user.email || OWNER_ADMIN_EMAIL, 200),
      grantedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

const DEFAULT_SECTION_IDS = [
  'overview',
  'skills',
  'projects',
  'experience',
  'certifications',
  'education',
  'contact',
  'navbar-logo',
  'footer-logo',
  'site-favicon',
  'admin-logo',
];

export const fetchPublicPortfolioFromCloud = async (): Promise<CloudPortfolioData> => {
  const result: CloudPortfolioData = {};

  const [
    profileSnap,
    skillsSnap,
    projectsSnap,
    experienceSnap,
    certificationsSnap,
    educationSnap,
    navbarSnap,
  ] = await Promise.all([
    getDoc(doc(db, 'portfolio', 'profile')).catch((e) =>
      handleFirestoreError(e, OperationType.GET, 'portfolio/profile')
    ),
    getDoc(doc(db, 'portfolio', 'skills')).catch((e) =>
      handleFirestoreError(e, OperationType.GET, 'portfolio/skills')
    ),
    getDoc(doc(db, 'portfolio', 'projects')).catch((e) =>
      handleFirestoreError(e, OperationType.GET, 'portfolio/projects')
    ),
    getDoc(doc(db, 'portfolio', 'experience')).catch((e) =>
      handleFirestoreError(e, OperationType.GET, 'portfolio/experience')
    ),
    getDoc(doc(db, 'portfolio', 'certifications')).catch((e) =>
      handleFirestoreError(e, OperationType.GET, 'portfolio/certifications')
    ),
    getDoc(doc(db, 'portfolio', 'education')).catch((e) =>
      handleFirestoreError(e, OperationType.GET, 'portfolio/education')
    ),
    getDoc(doc(db, 'portfolio', 'navbar')).catch((e) =>
      handleFirestoreError(e, OperationType.GET, 'portfolio/navbar')
    ),
  ]);

  if (profileSnap.exists()) {
    const data = profileSnap.data() as Record<string, unknown>;
    const { updatedAt: _u, ...rest } = data;
    result.profile = rest as unknown as Profile;
  }
  if (skillsSnap.exists()) {
    const data = skillsSnap.data() as { items?: Skill[]; highlights?: SkillHighlight[] };
    if (Array.isArray(data.items)) result.skills = data.items;
    if (Array.isArray(data.highlights)) result.skillHighlights = data.highlights;
  }
  if (projectsSnap.exists()) {
    const data = projectsSnap.data() as { items?: Project[] };
    if (Array.isArray(data.items)) result.projects = data.items;
  }
  if (experienceSnap.exists()) {
    const data = experienceSnap.data() as { items?: Experience[] };
    if (Array.isArray(data.items)) result.experience = data.items;
  }
  if (certificationsSnap.exists()) {
    const data = certificationsSnap.data() as { items?: Certification[] };
    if (Array.isArray(data.items)) result.certifications = data.items;
  }
  if (educationSnap.exists()) {
    const data = educationSnap.data() as { items?: Education[] };
    if (Array.isArray(data.items)) result.education = data.items;
  }

  const sectionIds = new Set<string>(DEFAULT_SECTION_IDS);
  if (navbarSnap.exists()) {
    const data = navbarSnap.data() as { tabs?: NavbarTab[] };
    if (Array.isArray(data.tabs)) {
      result.navbarTabs = data.tabs;
      for (const tab of data.tabs) {
        if (tab?.id && typeof tab.id === 'string') {
          sectionIds.add(sanitizeId(tab.id));
        }
      }
    }
  }

  const ids = Array.from(sectionIds).slice(0, 20);
  const bgSnaps = await Promise.all(
    ids.map((id) =>
      getDoc(doc(db, 'section_backgrounds', id)).catch((e) =>
        handleFirestoreError(e, OperationType.GET, `section_backgrounds/${id}`)
      )
    )
  );

  const map: SectionBackgroundMap = {};
  bgSnaps.forEach((snap) => {
    if (!snap.exists()) return;
    const data = snap.data() as Record<string, unknown>;
    const id = typeof data.sectionId === 'string' ? data.sectionId : snap.id;
    map[id] = {
      imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
      overlayOpacity: typeof data.overlayOpacity === 'number' ? data.overlayOpacity : 85,
      blur: typeof data.blur === 'number' ? data.blur : 0,
      repeat: (data.repeat as SectionBackground['repeat']) || 'no-repeat',
      size: (data.size as SectionBackground['size']) || 'cover',
      position: typeof data.position === 'string' ? data.position : 'center',
    };
  });
  if (Object.keys(map).length > 0) {
    result.sectionBackgrounds = map;
  }

  return result;
};

export const saveProfileToCloud = async (profile: Profile) => {
  const path = 'portfolio/profile';
  try {
    await setDoc(doc(db, 'portfolio', 'profile'), sanitizeProfilePayload(profile));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const saveSkillsToCloud = async (items: Skill[], highlights: SkillHighlight[]) => {
  const path = 'portfolio/skills';
  try {
    await setDoc(doc(db, 'portfolio', 'skills'), {
      items: stripUndefinedDeep(items.slice(0, 150)),
      highlights: stripUndefinedDeep(highlights.slice(0, 30)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const saveProjectsToCloud = async (items: Project[]) => {
  const path = 'portfolio/projects';
  try {
    await setDoc(doc(db, 'portfolio', 'projects'), {
      items: stripUndefinedDeep(items.slice(0, 100)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const saveExperienceToCloud = async (items: Experience[]) => {
  const path = 'portfolio/experience';
  try {
    await setDoc(doc(db, 'portfolio', 'experience'), {
      items: stripUndefinedDeep(items.slice(0, 100)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const saveCertificationsToCloud = async (items: Certification[]) => {
  const path = 'portfolio/certifications';
  try {
    await setDoc(doc(db, 'portfolio', 'certifications'), {
      items: stripUndefinedDeep(items.slice(0, 100)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const saveEducationToCloud = async (items: Education[]) => {
  const path = 'portfolio/education';
  try {
    await setDoc(doc(db, 'portfolio', 'education'), {
      items: stripUndefinedDeep(items.slice(0, 50)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const saveNavbarToCloud = async (tabs: NavbarTab[]) => {
  const path = 'portfolio/navbar';
  try {
    await setDoc(doc(db, 'portfolio', 'navbar'), {
      tabs: stripUndefinedDeep(tabs.slice(0, 30)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const saveSectionBackgroundToCloud = async (sectionId: string, bg: SectionBackground) => {
  const safeId = sanitizeId(sectionId);
  const path = `section_backgrounds/${safeId}`;
  try {
    await setDoc(doc(db, 'section_backgrounds', safeId), sanitizeSectionBgPayload(safeId, bg));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const deleteSectionBackgroundFromCloud = async (sectionId: string) => {
  const safeId = sanitizeId(sectionId);
  const path = `section_backgrounds/${safeId}`;
  try {
    await deleteDoc(doc(db, 'section_backgrounds', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
};

export const saveAdminMetadataToCloud = async (adminEmail: string, adminPhone?: string) => {
  const path = 'admin_settings/security';
  try {
    await setDoc(doc(db, 'admin_settings', 'security'), {
      adminEmail: clampStr(adminEmail, 200),
      adminPhone: clampStr(adminPhone || '', 60),
      lastUpdated: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const fetchAdminMetadataFromCloud = async (): Promise<{
  adminEmail?: string;
  adminPhone?: string;
  lastUpdated?: string;
} | null> => {
  const path = 'admin_settings/security';
  try {
    const snap = await getDoc(doc(db, 'admin_settings', 'security'));
    if (!snap.exists()) return null;
    const data = snap.data() as {
      adminEmail?: string;
      adminPhone?: string;
      lastUpdated?: { toDate?: () => Date } | string;
    };
    return {
      adminEmail: data.adminEmail,
      adminPhone: data.adminPhone,
      lastUpdated:
        typeof data.lastUpdated === 'string'
          ? data.lastUpdated
          : data.lastUpdated?.toDate?.().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
};

export const syncEntirePortfolioToCloud = async (payload: {
  profile: Profile;
  skills: Skill[];
  skillHighlights: SkillHighlight[];
  projects: Project[];
  experience: Experience[];
  certifications: Certification[];
  education: Education[];
  navbarTabs: NavbarTab[];
  sectionBackgrounds: SectionBackgroundMap;
}) => {
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'portfolio', 'profile'), sanitizeProfilePayload(payload.profile));
    batch.set(doc(db, 'portfolio', 'skills'), {
      items: stripUndefinedDeep(payload.skills.slice(0, 150)),
      highlights: stripUndefinedDeep(payload.skillHighlights.slice(0, 30)),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'portfolio', 'projects'), {
      items: stripUndefinedDeep(payload.projects.slice(0, 100)),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'portfolio', 'experience'), {
      items: stripUndefinedDeep(payload.experience.slice(0, 100)),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'portfolio', 'certifications'), {
      items: stripUndefinedDeep(payload.certifications.slice(0, 100)),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'portfolio', 'education'), {
      items: stripUndefinedDeep(payload.education.slice(0, 50)),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'portfolio', 'navbar'), {
      tabs: stripUndefinedDeep(payload.navbarTabs.slice(0, 30)),
      updatedAt: serverTimestamp(),
    });

    const bgEntries = Object.entries(payload.sectionBackgrounds).slice(0, 20);
    for (const [sectionId, bg] of bgEntries) {
      const safeId = sanitizeId(sectionId);
      batch.set(
        doc(db, 'section_backgrounds', safeId),
        sanitizeSectionBgPayload(safeId, bg)
      );
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'portfolio/batch_sync');
  }
};
