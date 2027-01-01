import React, { useState, useRef, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { openDocument } from '../utils/openDocument';
import { saveDocument, deleteStoredDocument, DOCUMENT_ACCEPT } from '../utils/documentStore';
import { compressImageFile } from '../utils/imageCompressor';
import { GithubLinkTab } from './GithubLinkTab';
import { GoogleDriveTab } from './GoogleDriveTab';
import { GmailTab } from './GmailTab';
import { LanguagesSoftSkillsTab } from './LanguagesSoftSkillsTab';
import { LogoTab, ADMIN_LOGO_ID } from './LogoTab';
import { presetBackgrounds, BackgroundPreset } from '../data/initialData';
import { Project, SkillHighlight, SkillHighlightColor, SkillHighlightIcon, Experience } from '../types';
import {
  X,
  LayoutDashboard,
  Layers,
  Cpu,
  Briefcase,
  Mail,
  User,
  Plus,
  Trash2,
  Edit2,
  Github,
  Save,
  Download,
  Upload,
  RotateCcw,
  CheckCircle,
  Clock,
  Building,
  DollarSign,
  Database,
  ShieldCheck,
  LogOut,
  Key,
  Lock,
  Eye,
  EyeOff,
  GraduationCap,
  Award,
  FileText,
  Phone,
  MessageCircle,
  Linkedin,
  Palette,
  Menu,
  Sliders,
  Sparkles,
  ArrowUp,
  ArrowDown,
  Check,
  Image as ImageIcon,
  HardDrive,
  Languages,
  MapPin
} from 'lucide-react';

export const AdminModal: React.FC = () => {
  const {
    isLoggedIn,
    isAdminModalOpen,
    setIsAdminModalOpen,
    activeAdminTab,
    setActiveAdminTab,
    profile,
    updateProfile,
    projects,
    addProject,
    updateProject,
    deleteProject,
    skillHighlights,
    addSkillHighlight,
    updateSkillHighlight,
    deleteSkillHighlight,
    experience,
    addExperience,
    updateExperience,
    deleteExperience,
    education,
    addEducation,
    updateEducation,
    deleteEducation,
    certifications,
    addCertification,
    updateCertification,
    deleteCertification,
    navbarTabs,
    updateNavbarTab,
    addNavbarTab,
    deleteNavbarTab,
    reorderNavbarTabs,
    resetNavbarTabs,
    sectionBackgrounds,
    updateSectionBackground,
    resetSectionBackground,
    resetAllSectionBackgrounds,
    activeBackgroundSection,
    setActiveBackgroundSection,
    openBackgroundModal,
    exportBackup,
    importBackup,
    resetToDefaults,
    logout,
    showToast,
    securitySettings,
    updateAdminSecurity,
    userEmail,
    changeAdminEmail,
    changeAdminPassword,
    resetPassword,
    syncAllToCloud,
    isSyncingCloud
  } = usePortfolio();

  // Security panel state (auth is enforced via Firebase Email & Password Auth)
  const [securitySubTab, setSecuritySubTab] = useState<'contact' | 'credentials'>('contact');
  const [adminEmailInput, setAdminEmailInput] = useState(securitySettings?.adminEmail || 'chvishnuvardhan371@gmail.com');
  const [adminPhoneInput, setAdminPhoneInput] = useState(securitySettings?.adminPhone || '+91 9290105665');

  // Change Admin Email state (Firebase Auth verifyBeforeUpdateEmail)
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [emailCurrentPassword, setEmailCurrentPassword] = useState('');
  const [showEmailCurrentPassword, setShowEmailCurrentPassword] = useState(false);
  const [emailUpdateError, setEmailUpdateError] = useState('');
  const [emailUpdateSuccess, setEmailUpdateSuccess] = useState('');
  const [isUpdatingEmail, setIsUpdatingEmail] = useState(false);

  // Change Admin Password state (Firebase Auth updatePassword)
  const [pwdCurrentPassword, setPwdCurrentPassword] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [confirmNewAdminPassword, setConfirmNewAdminPassword] = useState('');
  const [showPwdCurrent, setShowPwdCurrent] = useState(false);
  const [showPwdNew, setShowPwdNew] = useState(false);
  const [showPwdConfirm, setShowPwdConfirm] = useState(false);
  const [pwdUpdateError, setPwdUpdateError] = useState('');
  const [pwdUpdateSuccess, setPwdUpdateSuccess] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [isSendingReset, setIsSendingReset] = useState(false);

  const handleChangeAdminEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailUpdateError('');
    setEmailUpdateSuccess('');
    setIsUpdatingEmail(true);
    try {
      const targetEmail = newAdminEmail.trim();
      const res = await changeAdminEmail(targetEmail, emailCurrentPassword);
      if (res.ok) {
        setEmailUpdateSuccess(
          `Verification link sent to ${targetEmail}. Open that email to complete the switch, then sign in with your new email.`
        );
        setAdminEmailInput(targetEmail);
        setNewAdminEmail('');
        setEmailCurrentPassword('');
        setShowEmailCurrentPassword(false);
      } else {
        setEmailUpdateError(res.error || 'Could not update admin email.');
      }
    } finally {
      setIsUpdatingEmail(false);
    }
  };

  const handleChangeAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdUpdateError('');
    setPwdUpdateSuccess('');
    if (newAdminPassword !== confirmNewAdminPassword) {
      setPwdUpdateError('New password and confirm password do not match.');
      return;
    }
    setIsUpdatingPassword(true);
    try {
      const res = await changeAdminPassword(pwdCurrentPassword, newAdminPassword);
      if (res.ok) {
        setPwdUpdateSuccess('Your admin password has been updated in Firebase Authentication.');
        setPwdCurrentPassword('');
        setNewAdminPassword('');
        setConfirmNewAdminPassword('');
        setShowPwdCurrent(false);
        setShowPwdNew(false);
        setShowPwdConfirm(false);
      } else {
        setPwdUpdateError(res.error || 'Could not update admin password.');
      }
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleSendPasswordReset = async () => {
    setPwdUpdateError('');
    setPwdUpdateSuccess('');
    setIsSendingReset(true);
    try {
      const res = await resetPassword(userEmail || adminEmailInput);
      if (res.ok) {
        setPwdUpdateSuccess(`Password reset link sent to ${userEmail || adminEmailInput}.`);
      } else {
        setPwdUpdateError(res.error || 'Could not send password reset email.');
      }
    } finally {
      setIsSendingReset(false);
    }
  };

  // Project editing state
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [projectForm, setProjectForm] = useState<Partial<Project>>({});
  const emptyCertForm = { title: '', issuer: '', issueDate: '', expiryDate: '', credentialId: '', verificationUrl: '', documentUrl: '', documentName: '', badgeCode: '' };
  const [certForm, setCertForm] = useState(emptyCertForm);
  const [isAddingCert, setIsAddingCert] = useState(false);
  const [editingCertId, setEditingCertId] = useState<string | null>(null);

  const startEditCert = (cert: any) => {
    setCertForm({
      title: cert.title || '',
      issuer: cert.issuer || '',
      issueDate: cert.issueDate || '',
      expiryDate: cert.expiryDate || '',
      credentialId: cert.credentialId || '',
      verificationUrl: cert.verificationUrl || '',
      documentUrl: cert.documentUrl || '',
      documentName: cert.documentName || '',
      badgeCode: cert.badgeCode || '',
    });
    setEditingCertId(cert.id);
    setIsAddingCert(true);
  };

  const handleCertDocument = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const result = await saveDocument(file);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    setCertForm((prev) => ({ ...prev, documentUrl: result.documentUrl, documentName: result.documentName }));
  };

  const closeCertForm = () => {
    setIsAddingCert(false);
    setEditingCertId(null);
    setCertForm(emptyCertForm);
  };

  const saveCertForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!certForm.title.trim() || !certForm.issuer.trim()) return;
    const certData = {
      title: certForm.title.trim(),
      issuer: certForm.issuer.trim(),
      issueDate: certForm.issueDate.trim(),
      expiryDate: certForm.expiryDate.trim() || undefined,
      credentialId: certForm.credentialId.trim() || undefined,
      verificationUrl: certForm.verificationUrl.trim() || undefined,
      documentUrl: certForm.documentUrl || undefined,
      documentName: certForm.documentName || undefined,
      badgeCode: certForm.badgeCode.trim() || certForm.title.trim(),
    };
    if (editingCertId) {
      updateCertification(editingCertId, certData);
    } else {
      addCertification(certData);
    }
    closeCertForm();
  };
  // Contact details (editable from the admin dashboard)
  const contactFromProfile = () => ({
    email: profile.email || '',
    phone: profile.phone || '',
    whatsapp: profile.whatsapp || '',
    linkedinUrl: profile.linkedinUrl || '',
    githubUrl: profile.githubUrl || '',
  });
  const [contactForm, setContactForm] = useState(contactFromProfile());
  const [isEditingContact, setIsEditingContact] = useState(false);

  const startEditContact = () => {
    setContactForm(contactFromProfile());
    setIsEditingContact(true);
  };

  const saveContactForm = (e: React.FormEvent) => {
    e.preventDefault();
    const f = {
      email: contactForm.email.trim(),
      phone: contactForm.phone.trim(),
      whatsapp: contactForm.whatsapp.trim(),
      linkedinUrl: contactForm.linkedinUrl.trim(),
      githubUrl: contactForm.githubUrl.trim(),
    };
    const digits = (v: string) => v.replace(/\D/g, '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    if (digits(f.phone).length < 8 || digits(f.phone).length > 15) {
      showToast('Please enter a valid mobile number (8–15 digits, with country code).', 'error');
      return;
    }
    if (f.whatsapp && (digits(f.whatsapp).length < 8 || digits(f.whatsapp).length > 15)) {
      showToast('Please enter a valid WhatsApp number (8–15 digits, with country code).', 'error');
      return;
    }
    if (f.linkedinUrl && !/^https?:\/\/([a-z0-9-]+\.)?linkedin\.com\/.+/i.test(f.linkedinUrl)) {
      showToast('Please enter a valid LinkedIn link, e.g. https://www.linkedin.com/in/your-name/', 'error');
      return;
    }
    if (f.githubUrl && !/^https?:\/\/(www\.)?github\.com\/.+/i.test(f.githubUrl)) {
      showToast('Please enter a valid GitHub link, e.g. https://github.com/username', 'error');
      return;
    }
    updateProfile({
      email: f.email,
      phone: f.phone,
      whatsapp: f.whatsapp,
      linkedinUrl: f.linkedinUrl,
      githubUrl: f.githubUrl,
    });
    setIsEditingContact(false);
  };

  // Footer summary text (editable from Overview & Stats tab, persisted in profile.headline)
  const DEFAULT_FOOTER_SUMMARY =
    'Full Stack Developer & Network Engineer with proven skills across Angular, Java Spring Boot, MySQL, and Cisco routing & security. Certified in Java Full Stack (Edu Bridge / Capgemini) and CCNA (Zoom Technologies).';
  const OLD_UNUSED_HEADLINE =
    'Networking Engineer specializing in Routing, Switching, TCP/IP, and Cisco Security • Full Stack Java & Angular Developer';
  const currentFooterSummary =
    profile.headline && profile.headline !== OLD_UNUSED_HEADLINE
      ? profile.headline
      : DEFAULT_FOOTER_SUMMARY;
  const [isEditingSummary, setIsEditingSummary] = useState(false);
  const [summaryDraft, setSummaryDraft] = useState(currentFooterSummary);

  const startEditSummary = () => {
    setSummaryDraft(currentFooterSummary);
    setIsEditingSummary(true);
  };

  const saveSummaryForm = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = summaryDraft.trim();
    if (!trimmed) {
      showToast('Footer summary cannot be empty.', 'error');
      return;
    }
    updateProfile({ headline: trimmed.slice(0, 400) });
    setIsEditingSummary(false);
  };

  const [isCreatingProject, setIsCreatingProject] = useState(false);

  // Skill highlight card editing state
  const [editingHighlightId, setEditingHighlightId] = useState<string | null>(null);
  const [highlightForm, setHighlightForm] = useState<Partial<SkillHighlight>>({});
  const [highlightTagsText, setHighlightTagsText] = useState('');
  const [isCreatingHighlight, setIsCreatingHighlight] = useState(false);

  // Experience editing state
  const [editingExpId, setEditingExpId] = useState<string | null>(null);
  const [expForm, setExpForm] = useState<Partial<Experience>>({});
  const [isCreatingExp, setIsCreatingExp] = useState(false);

  // Education editing state
  const [editingEduId, setEditingEduId] = useState<string | null>(null);
  const [eduForm, setEduForm] = useState<any>({});
  const [isCreatingEdu, setIsCreatingEdu] = useState(false);

  // Profile form state
  const [profileForm, setProfileForm] = useState(profile);
  const [isEditingLocation, setIsEditingLocation] = useState(false);
  const [locationDraft, setLocationDraft] = useState(profile.location || '');

  useEffect(() => {
    if (isAdminModalOpen && activeAdminTab === 'profile') {
      setProfileForm(profile);
      setLocationDraft(profile.location || '');
    }
  }, [isAdminModalOpen, activeAdminTab]);

  const startEditLocation = () => {
    setLocationDraft(profile.location || '');
    setIsEditingLocation(true);
  };

  const saveLocationForm = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = locationDraft.trim();
    if (!trimmed) {
      showToast('Location cannot be empty.', 'error');
      return;
    }
    const nextLocation = trimmed.slice(0, 400);
    updateProfile({ location: nextLocation });
    setProfileForm((prev) => ({ ...prev, location: nextLocation }));
    setIsEditingLocation(false);
  };

  // Import JSON ref
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Menu Bar Tabs & Backgrounds State
  const [selectedBgSection, setSelectedBgSection] = useState<string>('overview');
  const [bgCustomUrlInput, setBgCustomUrlInput] = useState('');
  const [newTabName, setNewTabName] = useState('');
  const [newTabHref, setNewTabHref] = useState('');
  const bgFileInputRef = useRef<HTMLInputElement>(null);

  const handleBgFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const res = await compressImageFile(file, {
      maxWidth: 1440,
      maxHeight: 900,
      maxChars: 750000,
      initialQuality: 0.78,
    });
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }

    const currentBg = sectionBackgrounds[selectedBgSection] || { overlayOpacity: 85 };
    updateSectionBackground(
      selectedBgSection,
      {
        imageUrl: res.dataUrl,
        overlayOpacity: currentBg.overlayOpacity ?? 85,
      },
      { immediateCloud: true, silent: true }
    );
    showToast(`Compressed & saved photo for "${selectedBgSection}" to cloud!`, 'success');
  };

  // Strictly Admin-Only Guard
  if (!isAdminModalOpen || !isLoggedIn) return null;

  const handleProfilePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
    setProfileForm((prev) => ({ ...prev, avatarUrl: res.dataUrl }));
    updateProfile({ avatarUrl: res.dataUrl });
    showToast('Profile photo compressed and saved to cloud!', 'success');
  };

  const handleProfileResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = await saveDocument(file);
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    setProfileForm((prev) => ({ ...prev, resumePdfUrl: res.documentUrl }));
    updateProfile({ resumePdfUrl: res.documentUrl });
    showToast(`Resume "${res.documentName}" uploaded successfully`, 'success');
  };

  // Handlers for Project
  const startEditProject = (proj: Project) => {
    setEditingProjectId(proj.id);
    setProjectForm({ ...proj });
    setIsCreatingProject(false);
  };

  const startCreateProject = () => {
    setIsCreatingProject(true);
    setEditingProjectId(null);
    setProjectForm({
      title: 'New Distributed Service',
      slug: `service-${Date.now()}`,
      subtitle: 'Engineered with Spring Boot 4.1.1 and MySQL',
      category: '',
      description: 'High-performance microservice architecture designed for resilient throughput.',
      problemSolved: 'Eliminated bottlenecks and enabled real-time consistency.',
      architectureOverview: 'Angular UI -> Spring Cloud Gateway -> Spring Boot 4.1.1 -> MySQL InnoDB.',
      keyFeatures: ['Feature 1', 'Feature 2'],
      techStack: ['Spring Boot 4.1.1', 'Java JDK 17', 'MySQL', 'Docker'],
      coreStack: {
        frontend: 'Angular 18',
        backend: 'Spring Boot 4.1.1',
        javaVersion: 'Java JDK 17 LTS',
        database: 'MySQL 8.4 InnoDB'
      },
      metrics: ['20,000 TPS', '99.99% Uptime'],
      schemaHighlights: [
        {
          tableName: 'audit_records',
          purpose: 'Stores immutable system audit events.',
          columns: ['record_id BIGINT PRIMARY KEY', 'payload JSON', 'created_at TIMESTAMP'],
          keys: 'PRIMARY KEY (record_id)'
        }
      ],
      architectureSteps: [
        { title: '1. Ingestion', desc: 'Secure API request passed through gateway.' },
        { title: '2. Processing', desc: 'Spring Boot 4.1.1 worker completes mutation.' }
      ],
      featured: true,
      order: projects.length + 1
    });
  };

  const saveProjectForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreatingProject) {
      addProject(projectForm as any);
      setIsCreatingProject(false);
    } else if (editingProjectId) {
      updateProject(editingProjectId, projectForm);
      setEditingProjectId(null);
    }
  };

  // Handlers for Skill Highlight Cards
  const startEditHighlight = (item: SkillHighlight) => {
    setEditingHighlightId(item.id);
    setHighlightForm({ ...item });
    setHighlightTagsText((item.tags || []).join(', '));
    setIsCreatingHighlight(false);
  };

  const startCreateHighlight = () => {
    setIsCreatingHighlight(true);
    setEditingHighlightId(null);
    setHighlightTagsText('');
    setHighlightForm({
      title: '',
      badge: '',
      description: '',
      tags: [],
      color: 'indigo',
      iconName: 'cpu',
    });
  };

  const saveHighlightForm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = {
      title: (highlightForm.title || '').trim(),
      badge: (highlightForm.badge || '').trim(),
      description: (highlightForm.description || '').trim(),
      tags: highlightTagsText.split(',').map((t) => t.trim()).filter(Boolean),
      color: (highlightForm.color || 'indigo') as SkillHighlightColor,
      iconName: (highlightForm.iconName || 'cpu') as SkillHighlightIcon,
    };
    if (!cleaned.title || !cleaned.description) return;
    if (isCreatingHighlight) {
      addSkillHighlight(cleaned);
      setIsCreatingHighlight(false);
    } else if (editingHighlightId) {
      updateSkillHighlight(editingHighlightId, cleaned);
      setEditingHighlightId(null);
    }
  };

  // Handlers for Experience
  const startEditExp = (exp: Experience) => {
    setEditingExpId(exp.id);
    setExpForm({ ...exp });
    setIsCreatingExp(false);
  };

  const startCreateExp = () => {
    setIsCreatingExp(true);
    setEditingExpId(null);
    setExpForm({
      role: 'Senior Full Stack Software Engineer',
      company: 'Enterprise Cloud Corp',
      location: 'San Francisco, CA',
      type: 'Full-time',
      startDate: '2023-01',
      endDate: 'Present',
      isCurrent: true,
      description: 'Engineered distributed microservices using Spring Boot 4.1.1, Angular, and MySQL.',
      bulletPoints: ['Architected scalable services with 99.99% availability.'],
      techStack: ['Spring Boot 4.1.1', 'Java 17', 'Angular 18', 'MySQL'],
      keyMetric: '35% Latency Reduction'
    });
  };

  const handleExpDocument = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const result = await saveDocument(file);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    setExpForm((prev) => ({ ...prev, documentUrl: result.documentUrl, documentName: result.documentName }));
  };

  const saveExpForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreatingExp) {
      addExperience(expForm as any);
      setIsCreatingExp(false);
    } else if (editingExpId) {
      updateExperience(editingExpId, expForm);
      setEditingExpId(null);
    }
  };

  // Handlers for Education
  const startEditEdu = (edu: any) => {
    setEditingEduId(edu.id);
    setEduForm({ ...edu });
    setIsCreatingEdu(false);
  };

  const startCreateEdu = () => {
    setIsCreatingEdu(true);
    setEditingEduId(null);
    setEduForm({
      degree: 'Bachelor of Technology (B.Tech)',
      field: 'Computer Science & Engineering',
      institution: 'DNR College of Engineering & Technology',
      location: 'Bhimavaram, AP',
      year: '2019 – 2023',
      score: 'CGPA: 8.2 / 10',
      honors: 'Specialization in Distributed Systems & Database Architecture'
    });
  };

  const saveEduForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreatingEdu) {
      addEducation(eduForm);
      setIsCreatingEdu(false);
    } else if (editingEduId) {
      updateEducation(editingEduId, eduForm);
      setEditingEduId(null);
    }
  };

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: profileForm.name,
      title: profileForm.title,
      email: profileForm.email,
      phone: profileForm.phone,
      location: profileForm.location,
      githubUrl: profileForm.githubUrl,
      linkedinUrl: profileForm.linkedinUrl,
      bio: profileForm.bio,
      avatarUrl: profileForm.avatarUrl,
      resumePdfUrl: profileForm.resumePdfUrl,
      photoLayout: profileForm.photoLayout,
      photoPosition: profileForm.photoPosition,
    });
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        importBackup(content);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/45 backdrop-blur-md overflow-y-auto no-print">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-6xl w-full my-auto shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Dashboard Top Header */}
        <div className="p-5 bg-gradient-to-r from-white via-indigo-50/70 to-slate-50 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            {sectionBackgrounds[ADMIN_LOGO_ID]?.imageUrl?.trim() ? (
              <img
                src={sectionBackgrounds[ADMIN_LOGO_ID].imageUrl.trim()}
                alt="Admin Dashboard Logo"
                className="w-10 h-10 rounded-xl object-contain bg-white border border-slate-200 p-1 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700">
                <ShieldCheck className="w-6 h-6 text-emerald-700" />
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-slate-900">Engineering Admin & Dashboard</h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Live Persistence
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Manage projects, skills, resume credentials, and certifications
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={logout}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-rose-800 text-xs font-medium transition flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
            <button
              onClick={() => setIsAdminModalOpen(false)}
              className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200 transition"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Dashboard Navigation Tabs */}
        <div className="flex items-center gap-1 px-6 pt-2 bg-slate-50 border-b border-slate-200 overflow-x-auto shrink-0 font-mono text-xs">
          <button
            onClick={() => setActiveAdminTab('overview')}
            className={`pb-3 px-3 font-semibold transition border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeAdminTab === 'overview'
                ? 'border-indigo-500 text-indigo-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Overview & Stats</span>
          </button>

          <button
            onClick={() => setActiveAdminTab('projects')}
            className={`pb-3 px-3 font-semibold transition border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeAdminTab === 'projects'
                ? 'border-indigo-500 text-indigo-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Projects ({projects.length})</span>
          </button>

          <button
            onClick={() => setActiveAdminTab('skills')}
            className={`pb-3 px-3 font-semibold transition border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeAdminTab === 'skills'
                ? 'border-indigo-500 text-indigo-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Skills ({skillHighlights.length})</span>
          </button>

          <button
            onClick={() => setActiveAdminTab('languages')}
            className={`pb-3 px-3 font-semibold transition border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeAdminTab === 'languages'
                ? 'border-indigo-500 text-indigo-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Languages className="w-3.5 h-3.5" />
            <span>Languages & Soft Skills</span>
          </button>

          <button
            onClick={() => setActiveAdminTab('experience')}
            className={`pb-3 px-3 font-semibold transition border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeAdminTab === 'experience'
                ? 'border-indigo-500 text-indigo-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Experience & Career</span>
          </button>

          <button
            onClick={() => setActiveAdminTab('education')}
            className={`pb-3 px-3 font-semibold transition border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeAdminTab === 'education'
                ? 'border-indigo-500 text-indigo-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Education ({education.length})</span>
          </button>

          <button
            onClick={() => setActiveAdminTab('certifications')}
            className={`pb-3 px-3 font-semibold transition border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeAdminTab === 'certifications'
                ? 'border-indigo-500 text-indigo-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Certifications ({certifications.length})</span>
          </button>

          <button
            onClick={() => setActiveAdminTab('contact')}
            className={`pb-3 px-3 font-semibold transition border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeAdminTab === 'contact'
                ? 'border-indigo-500 text-indigo-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Contact Details</span>
          </button>

          <button
            onClick={() => setActiveAdminTab('profile')}
            className={`pb-3 px-3 font-semibold transition border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeAdminTab === 'profile'
                ? 'border-indigo-500 text-indigo-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Profile & Data Backup</span>
          </button>

          <button
            onClick={() => setActiveAdminTab('navbar')}
            className={`pb-3 px-3 font-semibold transition border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeAdminTab === 'navbar'
                ? 'border-indigo-500 text-indigo-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Menu className="w-3.5 h-3.5" />
            <span>Menu Bar Tabs ({navbarTabs.length})</span>
          </button>

          <button
            onClick={() => setActiveAdminTab('backgrounds')}
            className={`pb-3 px-3 font-semibold transition border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeAdminTab === 'backgrounds'
                ? 'border-indigo-500 text-indigo-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Section Backgrounds</span>
          </button>

          <button
            onClick={() => setActiveAdminTab('logo')}
            className={`pb-3 px-3 font-semibold transition border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeAdminTab === 'logo'
                ? 'border-indigo-500 text-indigo-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Logo</span>
          </button>

          <button
            onClick={() => setActiveAdminTab('drive')}
            className={`pb-3 px-3 font-semibold transition border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeAdminTab === 'drive'
                ? 'border-sky-600 text-sky-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>Google Drive</span>
          </button>

          <button
            onClick={() => setActiveAdminTab('gmail')}
            className={`pb-3 px-3 font-semibold transition border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeAdminTab === 'gmail'
                ? 'border-rose-500 text-rose-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Gmail</span>
          </button>
        </div>

        {/* Dashboard Content Area */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          
          {/* TAB 1: OVERVIEW & STATS */}
          {activeAdminTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-600 font-mono">PUBLISHED PROJECTS</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 font-mono">{projects.length}</div>
                  <div className="text-[11px] text-indigo-700 mt-1">Spring Boot 4.1.1 & Angular</div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-600 font-mono">SKILL HIGHLIGHT CARDS</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 font-mono">{skillHighlights.length}</div>
                  <div className="text-[11px] text-sky-700 mt-1">Featured Skills Dashboard Cards</div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-600 font-mono">EXPERIENCE LEVEL</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 font-mono">{profile.yearsExperience}+ Years</div>
                  <div className="text-[11px] text-amber-700 mt-1">Senior / Lead Architect</div>
                </div>
              </div>

              {/* Editable Portfolio / Footer Summary */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 font-mono flex items-center gap-2">
                      <FileText className="w-4 h-4 text-indigo-700" />
                      <span>Portfolio Footer Summary</span>
                    </h4>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Displayed under your name in the portfolio footer
                    </p>
                  </div>
                  {!isEditingSummary && (
                    <button
                      type="button"
                      onClick={startEditSummary}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition flex items-center gap-1.5"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  )}
                </div>

                {isEditingSummary ? (
                  <form onSubmit={saveSummaryForm} className="space-y-3">
                    <textarea
                      rows={3}
                      maxLength={400}
                      value={summaryDraft}
                      onChange={(e) => setSummaryDraft(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs leading-relaxed focus:border-indigo-500 focus:outline-none resize-y"
                      placeholder="Write a short summary for your portfolio footer..."
                      autoFocus
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono tabular-nums text-slate-500">
                        {summaryDraft.length} / 400
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setIsEditingSummary(false)}
                          className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition flex items-center gap-1.5"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Save Summary</span>
                        </button>
                      </div>
                    </div>
                  </form>
                ) : (
                  <p className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 leading-relaxed">
                    {currentFooterSummary}
                  </p>
                )}
              </div>

              {/* Quick Actions Card */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <h4 className="text-sm font-bold text-slate-900 font-mono flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-indigo-700" />
                  <span>Quick Management Shortcuts</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    onClick={() => {
                      setActiveAdminTab('projects');
                      startCreateProject();
                    }}
                    className="p-3.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-left transition group"
                  >
                    <div className="font-semibold text-xs text-slate-900 group-hover:text-indigo-700">
                      + Add New Project
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      Showcase a new service or architecture
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      setActiveAdminTab('skills');
                      startCreateHighlight();
                    }}
                    className="p-3.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-left transition group"
                  >
                    <div className="font-semibold text-xs text-slate-900 group-hover:text-violet-700">
                      + Add Highlight Card
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      Add or edit Skills dashboard cards (e.g. MS Office)
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      setActiveAdminTab('education');
                      startCreateEdu();
                    }}
                    className="p-3.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-left transition group"
                  >
                    <div className="font-semibold text-xs text-slate-900 group-hover:text-sky-700">
                      + Manage Education
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      Add degrees, college scores, or honors
                    </div>
                  </button>

                  <button
                    onClick={() => setActiveAdminTab('navbar')}
                    className="p-3.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-left transition group"
                  >
                    <div className="font-semibold text-xs text-slate-900 group-hover:text-indigo-700 flex items-center gap-1.5">
                      <Menu className="w-3.5 h-3.5 text-indigo-700" />
                      <span>Edit Menu Bar Tabs</span>
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      Rename tabs, reorder navigation links, add custom routes
                    </div>
                  </button>

                  <button
                    onClick={() => setActiveAdminTab('backgrounds')}
                    className="p-3.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-left transition group"
                  >
                    <div className="font-semibold text-xs text-slate-900 group-hover:text-sky-700 flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5 text-sky-700" />
                      <span>Section Background Photos</span>
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      Manually choose or upload photos for each section with contrast controls
                    </div>
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: PROJECTS MANAGER */}
          {activeAdminTab === 'projects' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-base font-bold text-slate-900 font-mono">
                    Enterprise Projects Catalog
                  </h4>
                  <p className="text-xs text-slate-600">
                    Add, edit, or adjust architecture diagrams and MySQL table schemas
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <GithubLinkTab />
                  {!isCreatingProject && !editingProjectId && (
                    <button
                      onClick={startCreateProject}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Create Project</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Project Editor Form */}
              {(isCreatingProject || editingProjectId) && (
                <form onSubmit={saveProjectForm} className="p-5 rounded-2xl bg-slate-50 border border-indigo-200 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <h5 className="text-sm font-bold text-indigo-700 font-mono">
                      {isCreatingProject ? 'Add New Project' : `Editing: ${projectForm.title}`}
                    </h5>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCreatingProject(false);
                        setEditingProjectId(null);
                      }}
                      className="text-xs text-slate-600 hover:text-slate-900"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Project Title</label>
                      <input
                        type="text"
                        required
                        value={projectForm.title || ''}
                        onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                      <input
                        type="text"
                        list="project-category-options"
                        placeholder="Type a category (e.g. Networking, Machine Learning)"
                        value={projectForm.category || ''}
                        onChange={(e) => setProjectForm({ ...projectForm, category: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                      />
                      <datalist id="project-category-options">
                        <option value="fullstack" />
                        <option value="backend" />
                        <option value="database" />
                        {Array.from(new Set(projects.map((p) => p.category).filter(Boolean))).map((c) => (
                          <option key={c} value={c} />
                        ))}
                      </datalist>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">GitHub Link (optional)</label>
                    <input
                      type="url"
                      placeholder="https://github.com/username/repository"
                      value={projectForm.repoUrl || ''}
                      onChange={(e) => setProjectForm({ ...projectForm, repoUrl: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Subtitle / Elevator Pitch</label>
                    <input
                      type="text"
                      value={projectForm.subtitle || ''}
                      onChange={(e) => setProjectForm({ ...projectForm, subtitle: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1 font-mono">Frontend</label>
                      <input
                        type="text"
                        value={projectForm.coreStack?.frontend || ''}
                        onChange={(e) => setProjectForm({
                          ...projectForm,
                          coreStack: { ...(projectForm.coreStack as any), frontend: e.target.value }
                        })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1 font-mono">Backend</label>
                      <input
                        type="text"
                        value={projectForm.coreStack?.backend || ''}
                        onChange={(e) => setProjectForm({
                          ...projectForm,
                          coreStack: { ...(projectForm.coreStack as any), backend: e.target.value }
                        })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1 font-mono">Java Version</label>
                      <input
                        type="text"
                        value={projectForm.coreStack?.javaVersion || ''}
                        onChange={(e) => setProjectForm({
                          ...projectForm,
                          coreStack: { ...(projectForm.coreStack as any), javaVersion: e.target.value }
                        })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1 font-mono">Database</label>
                      <input
                        type="text"
                        value={projectForm.coreStack?.database || ''}
                        onChange={(e) => setProjectForm({
                          ...projectForm,
                          coreStack: { ...(projectForm.coreStack as any), database: e.target.value }
                        })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Architecture Overview</label>
                    <textarea
                      rows={2}
                      value={projectForm.architectureOverview || ''}
                      onChange={(e) => setProjectForm({ ...projectForm, architectureOverview: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Bottlenecks & Problem Solved</label>
                    <textarea
                      rows={2}
                      value={projectForm.problemSolved || ''}
                      onChange={(e) => setProjectForm({ ...projectForm, problemSolved: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsCreatingProject(false);
                        setEditingProjectId(null);
                      }}
                      className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Project</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Projects List */}
              <div className="space-y-3">
                {projects.map((proj) => (
                  <div
                    key={proj.id}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{proj.title}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                          {proj.category}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-1">{proj.subtitle}</p>
                      <div className="text-[11px] font-mono text-emerald-700">
                        {proj.coreStack.backend} • {proj.coreStack.database}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {proj.repoUrl ? (
                        <a
                          href={proj.repoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 rounded-lg bg-white hover:bg-slate-200 text-slate-700 hover:text-slate-900 transition"
                          title="Open project GitHub repository"
                        >
                          <Github className="w-4 h-4" />
                        </a>
                      ) : (
                        <button
                          onClick={() => startEditProject(proj)}
                          className="p-2 rounded-lg bg-white hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition"
                          title="No GitHub link yet – click to add one"
                        >
                          <Github className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => startEditProject(proj)}
                        className="p-2 rounded-lg bg-white hover:bg-slate-200 text-slate-700 hover:text-slate-900 transition"
                        title="Edit Project"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteProject(proj.id)}
                        className="p-2 rounded-lg bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-700 transition"
                        title="Delete Project"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: SKILLS MANAGER */}
          {activeAdminTab === 'skills' && (
            <div className="space-y-6">
              {/* Skill Highlight Cards Manager (Admin Only) */}
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-base font-bold text-slate-900 font-mono">Skills Dashboard Highlight Cards</h4>
                    <p className="text-xs text-slate-600">Add, edit, or delete the featured cards on your Skills dashboard (Java, Angular, CCNA, MS Office, etc.)</p>
                  </div>

                  {!isCreatingHighlight && !editingHighlightId && (
                    <button
                      type="button"
                      onClick={startCreateHighlight}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Highlight Card</span>
                    </button>
                  )}
                </div>

                {(isCreatingHighlight || editingHighlightId) && (
                  <form onSubmit={saveHighlightForm} className="p-5 rounded-2xl bg-slate-50 border border-violet-200 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                      <h5 className="text-sm font-bold text-violet-700 font-mono">
                        {isCreatingHighlight ? 'Add Highlight Card' : `Edit Card: ${highlightForm.title}`}
                      </h5>
                      <button
                        type="button"
                        onClick={() => {
                          setIsCreatingHighlight(false);
                          setEditingHighlightId(null);
                        }}
                        className="text-xs text-slate-600 hover:text-slate-900"
                      >
                        Cancel
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Card Title</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. MS Office Suite"
                          value={highlightForm.title || ''}
                          onChange={(e) => setHighlightForm({ ...highlightForm, title: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Badge Label</label>
                        <input
                          type="text"
                          placeholder="e.g. Capgemini, Productivity"
                          value={highlightForm.badge || ''}
                          onChange={(e) => setHighlightForm({ ...highlightForm, badge: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                      <textarea
                        rows={3}
                        required
                        placeholder="Describe your skills and experience in this area"
                        value={highlightForm.description || ''}
                        onChange={(e) => setHighlightForm({ ...highlightForm, description: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs resize-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Skill Tags (comma separated)</label>
                      <input
                        type="text"
                        placeholder="e.g. MS Word, MS Excel, PowerPoint"
                        value={highlightTagsText}
                        onChange={(e) => setHighlightTagsText(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Color Theme</label>
                        <select
                          value={highlightForm.color || 'indigo'}
                          onChange={(e) => setHighlightForm({ ...highlightForm, color: e.target.value as SkillHighlightColor })}
                          className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                        >
                          <option value="emerald">Emerald (Green)</option>
                          <option value="sky">Sky (Blue)</option>
                          <option value="amber">Amber (Orange)</option>
                          <option value="violet">Violet (Purple)</option>
                          <option value="indigo">Indigo</option>
                          <option value="rose">Rose (Pink/Red)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Icon</label>
                        <select
                          value={highlightForm.iconName || 'cpu'}
                          onChange={(e) => setHighlightForm({ ...highlightForm, iconName: e.target.value as SkillHighlightIcon })}
                          className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                        >
                          <option value="server">Server</option>
                          <option value="code">Code</option>
                          <option value="shield">Shield</option>
                          <option value="spreadsheet">Spreadsheet (MS Office)</option>
                          <option value="cpu">CPU</option>
                          <option value="database">Database</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCreatingHighlight(false);
                          setEditingHighlightId(null);
                        }}
                        className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save Highlight Card</span>
                      </button>
                    </div>
                  </form>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {skillHighlights.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-bold text-slate-900 text-xs flex flex-wrap items-center gap-2">
                              <span>{item.title}</span>
                              {item.badge && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white text-slate-700 border border-slate-300">
                                  {item.badge}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditHighlight(item)}
                              className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                              title="Edit Highlight Card"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteSkillHighlight(item.id)}
                              className="p-1.5 rounded-lg text-slate-600 hover:text-rose-700 hover:bg-slate-100"
                              title="Delete Highlight Card"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-600 line-clamp-2">{item.description}</p>
                        {item.tags && item.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {item.tags.map((tag) => (
                              <span key={tag} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white text-slate-700 border border-slate-200">
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: EXPERIENCE & RESUME MANAGER */}
          {activeAdminTab === 'experience' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-base font-bold text-slate-900 font-mono">Work Experience & Timeline</h4>
                  <p className="text-xs text-slate-600">Update professional positions and engineering bullet points</p>
                </div>

                <div className="flex items-center gap-2">
                  <GithubLinkTab />
                  {!isCreatingExp && !editingExpId && (
                    <button
                      onClick={startCreateExp}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Position</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Experience Form */}
              {(isCreatingExp || editingExpId) && (
                <form onSubmit={saveExpForm} className="p-5 rounded-2xl bg-slate-50 border border-indigo-200 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h5 className="text-sm font-bold text-indigo-700 font-mono">
                      {isCreatingExp ? 'Add Experience' : `Edit: ${expForm.role}`}
                    </h5>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCreatingExp(false);
                        setEditingExpId(null);
                      }}
                      className="text-xs text-slate-600 hover:text-slate-900"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Role Title</label>
                      <input
                        type="text"
                        required
                        value={expForm.role || ''}
                        onChange={(e) => setExpForm({ ...expForm, role: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Company</label>
                      <input
                        type="text"
                        required
                        value={expForm.company || ''}
                        onChange={(e) => setExpForm({ ...expForm, company: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date</label>
                      <input
                        type="text"
                        value={expForm.startDate || ''}
                        onChange={(e) => setExpForm({ ...expForm, startDate: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">End Date</label>
                      <input
                        type="text"
                        value={expForm.endDate || ''}
                        onChange={(e) => setExpForm({ ...expForm, endDate: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Key Metric</label>
                      <input
                        type="text"
                        value={expForm.keyMetric || ''}
                        onChange={(e) => setExpForm({ ...expForm, keyMetric: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Role Description</label>
                    <textarea
                      rows={2}
                      value={expForm.description || ''}
                      onChange={(e) => setExpForm({ ...expForm, description: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">GitHub Link (optional)</label>
                    <input
                      type="url"
                      placeholder="https://github.com/username/repository"
                      value={expForm.githubUrl || ''}
                      onChange={(e) => setExpForm({ ...expForm, githubUrl: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Document (optional – PNG, JPEG, PDF, ZIP or RAR, max 5 MB)</label>
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="file"
                        accept={DOCUMENT_ACCEPT}
                        onChange={handleExpDocument}
                        className="text-xs text-slate-700 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-indigo-600 file:text-white file:text-xs file:font-semibold hover:file:bg-indigo-500"
                      />
                      {expForm.documentUrl && (
                        <span className="flex items-center gap-2 text-[11px] text-emerald-700">
                          <FileText className="w-3.5 h-3.5" />
                          <span className="truncate max-w-[220px]">{expForm.documentName || 'Document attached'}</span>
                          <button
                            type="button"
                            onClick={() => setExpForm({ ...expForm, documentUrl: '', documentName: '' })}
                            className="text-slate-600 hover:text-rose-700"
                            title="Remove document"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsCreatingExp(false);
                        setEditingExpId(null);
                      }}
                      className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Experience</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Experience Entries */}
              <div className="space-y-3">
                {experience.map((exp) => (
                  <div
                    key={exp.id}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-4"
                  >
                    <div>
                      <div className="font-bold text-slate-900 text-sm">
                        {exp.role} — <span className="text-indigo-700 font-mono">{exp.company}</span>
                      </div>
                      <div className="text-xs text-slate-600 font-mono mt-0.5">
                        {exp.startDate} – {exp.endDate} | {exp.location}
                      </div>
                      <p className="text-xs text-slate-700 mt-2 line-clamp-2">
                        {exp.description}
                      </p>
                      {exp.documentUrl && (
                        <button
                          type="button"
                          onClick={() => openDocument(exp.documentUrl!)}
                          className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-emerald-700 hover:text-emerald-900"
                        >
                          <FileText className="w-3 h-3" />
                          <span>{exp.documentName || 'View document'}</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {exp.githubUrl ? (
                        <a
                          href={exp.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                          title="Open GitHub link"
                        >
                          <Github className="w-4 h-4" />
                        </a>
                      ) : (
                        <button
                          onClick={() => startEditExp(exp)}
                          className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                          title="No GitHub link yet – click to add one"
                        >
                          <Github className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => startEditExp(exp)}
                        className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                        title="Edit Role"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => { deleteStoredDocument(exp.documentUrl); deleteExperience(exp.id); }}
                        className="p-2 rounded-lg text-slate-600 hover:text-rose-700 hover:bg-slate-100"
                        title="Delete Role"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: EDUCATION */}
          {activeAdminTab === 'education' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-base font-bold text-slate-900 font-mono flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-sky-700" />
                    <span>Education & Academic Qualifications ({education.length})</span>
                  </h4>
                  <p className="text-xs text-slate-600">
                    Manage degrees, engineering honors, intermediate, and secondary school records
                  </p>
                </div>

                  {!isCreatingEdu && !editingEduId && (
                    <button
                      onClick={startCreateEdu}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Degree / School</span>
                    </button>
                  )}
                </div>

                {/* Education Form */}
                {(isCreatingEdu || editingEduId) && (
                  <form onSubmit={saveEduForm} className="p-5 rounded-2xl bg-slate-50 border border-sky-200 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                      <h5 className="text-sm font-bold text-sky-700 font-mono">
                        {isCreatingEdu ? 'Add New Academic Qualification' : `Edit: ${eduForm.degree}`}
                      </h5>
                      <button
                        type="button"
                        onClick={() => {
                          setIsCreatingEdu(false);
                          setEditingEduId(null);
                        }}
                        className="text-xs text-slate-600 hover:text-slate-900"
                      >
                        Cancel
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Degree / Qualification *</label>
                        <input
                          type="text"
                          required
                          value={eduForm.degree || ''}
                          onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })}
                          placeholder="e.g. Bachelor of Technology (B.Tech)"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Major / Branch / Field</label>
                        <input
                          type="text"
                          value={eduForm.field || ''}
                          onChange={(e) => setEduForm({ ...eduForm, field: e.target.value })}
                          placeholder="e.g. Computer Science & Engineering"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Institution / College / School *</label>
                      <input
                        type="text"
                        required
                        value={eduForm.institution || ''}
                        onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })}
                        placeholder="e.g. DNR College of Engineering & Technology"
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Location</label>
                        <input
                          type="text"
                          value={eduForm.location || ''}
                          onChange={(e) => setEduForm({ ...eduForm, location: e.target.value })}
                          placeholder="e.g. Bhimavaram, AP"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Duration / Years</label>
                        <input
                          type="text"
                          value={eduForm.year || ''}
                          onChange={(e) => setEduForm({ ...eduForm, year: e.target.value })}
                          placeholder="e.g. 2019 – 2023"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Score / CGPA / %</label>
                        <input
                          type="text"
                          value={eduForm.score || ''}
                          onChange={(e) => setEduForm({ ...eduForm, score: e.target.value })}
                          placeholder="e.g. CGPA: 8.2 / 10"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Specialization / Honors / Board</label>
                      <input
                        type="text"
                        value={eduForm.honors || ''}
                        onChange={(e) => setEduForm({ ...eduForm, honors: e.target.value })}
                        placeholder="e.g. Specialization in Distributed Systems & Database Architecture"
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                      />
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCreatingEdu(false);
                          setEditingEduId(null);
                        }}
                        className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save Education</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* Education List */}
                <div className="space-y-3">
                  {education.map((edu) => (
                    <div
                      key={edu.id}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm">{edu.degree}</span>
                          {edu.score && (
                            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {edu.score}
                            </span>
                          )}
                        </div>
                        {edu.field && (
                          <div className="text-xs text-indigo-700 font-mono">
                            {edu.field}
                          </div>
                        )}
                        <div className="text-xs text-slate-700">
                          {edu.institution} {edu.location && `• ${edu.location}`}
                        </div>
                        {edu.honors && (
                          <div className="text-[11px] text-sky-700 font-mono">
                            {edu.honors}
                          </div>
                        )}
                        <div className="text-[11px] font-mono text-slate-500">
                          Period: {edu.year}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => startEditEdu(edu)}
                          className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                          title="Edit Education"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteEducation(edu.id)}
                          className="p-2 rounded-lg text-slate-600 hover:text-rose-700 hover:bg-slate-100"
                          title="Delete Education"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          {activeAdminTab === 'certifications' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-base font-bold text-slate-900 font-mono flex items-center gap-2">
                    <Award className="w-4 h-4 text-amber-700" />
                    <span>Professional Certifications ({certifications.length})</span>
                  </h4>
                  <p className="text-xs text-slate-600">
                    Add, edit or remove certifications shown on your portfolio
                  </p>
                </div>

                {!isAddingCert && (
                  <button
                    onClick={() => { setEditingCertId(null); setCertForm(emptyCertForm); setIsAddingCert(true); }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Certification</span>
                  </button>
                )}
              </div>

              {isAddingCert && (
                <form onSubmit={saveCertForm} className="p-5 rounded-2xl bg-slate-50 border border-amber-200 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h5 className="text-sm font-bold text-slate-900">{editingCertId ? 'Edit Certification' : 'Add New Certification'}</h5>
                    <button
                      type="button"
                      onClick={closeCertForm}
                      className="text-slate-600 hover:text-slate-900"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Certification Title</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Java Full Stack Development"
                          value={certForm.title}
                          onChange={(e) => setCertForm({ ...certForm, title: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Issuer</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Capgemini"
                          value={certForm.issuer}
                          onChange={(e) => setCertForm({ ...certForm, issuer: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Issue Date</label>
                        <input
                          type="text"
                          
                          placeholder="e.g. 2024"
                          value={certForm.issueDate}
                          onChange={(e) => setCertForm({ ...certForm, issueDate: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry Date (optional)</label>
                        <input
                          type="text"
                          
                          placeholder="e.g. 2027"
                          value={certForm.expiryDate}
                          onChange={(e) => setCertForm({ ...certForm, expiryDate: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Credential ID (optional)</label>
                        <input
                          type="text"
                          
                          placeholder=""
                          value={certForm.credentialId}
                          onChange={(e) => setCertForm({ ...certForm, credentialId: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Verification URL (optional)</label>
                        <input
                          type="text"
                          
                          placeholder="https://"
                          value={certForm.verificationUrl}
                          onChange={(e) => setCertForm({ ...certForm, verificationUrl: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Badge Label</label>
                        <input
                          type="text"
                          
                          placeholder="Short label shown on the badge"
                          value={certForm.badgeCode}
                          onChange={(e) => setCertForm({ ...certForm, badgeCode: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Document (optional – PNG, JPEG, PDF, ZIP or RAR, max 5 MB)</label>
                        <div className="flex flex-wrap items-center gap-3">
                          <input
                            type="file"
                            accept={DOCUMENT_ACCEPT}
                            onChange={handleCertDocument}
                            className="text-xs text-slate-700 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-amber-600 file:text-white file:text-xs file:font-semibold hover:file:bg-amber-500"
                          />
                          {certForm.documentUrl && (
                            <span className="flex items-center gap-2 text-[11px] text-emerald-700">
                              <FileText className="w-3.5 h-3.5" />
                              <span className="truncate max-w-[220px]">{certForm.documentName || 'Document attached'}</span>
                              <button
                                type="button"
                                onClick={() => setCertForm({ ...certForm, documentUrl: '', documentName: '' })}
                                className="text-slate-600 hover:text-rose-700"
                                title="Remove document"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </span>
                          )}
                        </div>
                      </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={closeCertForm}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{editingCertId ? 'Update Certification' : 'Save Certification'}</span>
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-3">
                {certifications.length === 0 && (
                  <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-600">
                    No certifications yet. Click "Add Certification" to create one.
                  </div>
                )}
                {certifications.map((cert) => (
                  <div
                    key={cert.id}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-slate-900">{cert.title}</span>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                          {cert.badgeCode}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 mt-1">
                        {cert.issuer} • Issued {cert.issueDate}
                      </div>
                      {cert.documentUrl && (
                        <button
                          type="button"
                          onClick={() => openDocument(cert.documentUrl!)}
                          className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-emerald-700 hover:text-emerald-900"
                        >
                          <FileText className="w-3 h-3" />
                          <span>{cert.documentName || 'View document'}</span>
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => startEditCert(cert)}
                        className="p-2 rounded-lg text-slate-600 hover:text-indigo-800 hover:bg-indigo-50 transition"
                        title="Edit certification"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`Remove certification "${cert.title}"?`)) { deleteStoredDocument(cert.documentUrl); deleteCertification(cert.id); }
                        }}
                        className="p-2 rounded-lg text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition"
                        title="Delete certification"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* LOGO */}
          {activeAdminTab === 'logo' && <LogoTab />}

          {/* LANGUAGES & SOFT SKILLS */}
          {activeAdminTab === 'languages' && <LanguagesSoftSkillsTab />}

          {/* CONTACT DETAILS */}
          {activeAdminTab === 'contact' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-base font-bold text-slate-900 font-mono flex items-center gap-2">
                    <Phone className="w-4 h-4 text-sky-700" />
                    <span>Contact Details</span>
                  </h4>
                  <p className="text-xs text-slate-600">
                    Changes here update the Contact section, footer and resume across the whole portfolio
                  </p>
                </div>

                {!isEditingContact && (
                  <button
                    onClick={startEditContact}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit Contact Details</span>
                  </button>
                )}
              </div>

              {isEditingContact ? (
                <form onSubmit={saveContactForm} className="p-5 rounded-2xl bg-slate-50 border border-indigo-200 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-sky-700" />
                        <span>Gmail / Email</span>
                      </label>
                      <input
                        type="email"
                        required={true}
                        placeholder="name@gmail.com"
                        value={contactForm.email}
                        onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-sky-700" />
                        <span>Mobile Number</span>
                      </label>
                      <input
                        type="tel"
                        required={true}
                        placeholder="+91 90000 00000"
                        value={contactForm.phone}
                        onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                        <MessageCircle className="w-3.5 h-3.5 text-sky-700" />
                        <span>WhatsApp Number</span>
                      </label>
                      <input
                        type="tel"
                        required={false}
                        placeholder="+91 90000 00000 (leave blank to hide)"
                        value={contactForm.whatsapp}
                        onChange={(e) => setContactForm({ ...contactForm, whatsapp: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                        <Linkedin className="w-3.5 h-3.5 text-sky-700" />
                        <span>LinkedIn Link</span>
                      </label>
                      <input
                        type="url"
                        required={false}
                        placeholder="https://www.linkedin.com/in/your-name/"
                        value={contactForm.linkedinUrl}
                        onChange={(e) => setContactForm({ ...contactForm, linkedinUrl: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                        <Github className="w-3.5 h-3.5 text-sky-700" />
                        <span>GitHub Link</span>
                      </label>
                      <input
                        type="url"
                        required={false}
                        placeholder="https://github.com/username"
                        value={contactForm.githubUrl}
                        onChange={(e) => setContactForm({ ...contactForm, githubUrl: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsEditingContact(false)}
                      className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Contact Details</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                    <Mail className="w-4 h-4 text-sky-700 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Gmail / Email</div>
                      <div className="font-mono text-xs text-indigo-700 break-all">{profile.email}</div>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                    <Phone className="w-4 h-4 text-sky-700 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Mobile</div>
                      <div className="font-mono text-xs text-indigo-700 break-all">{profile.phone}</div>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                    <MessageCircle className="w-4 h-4 text-sky-700 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">WhatsApp</div>
                      <div className="font-mono text-xs text-indigo-700 break-all">{profile.whatsapp || 'Not added (hidden on portfolio)'}</div>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                    <Linkedin className="w-4 h-4 text-sky-700 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">LinkedIn</div>
                      <div className="font-mono text-xs text-indigo-700 break-all">{profile.linkedinUrl}</div>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                    <Github className="w-4 h-4 text-sky-700 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">GitHub</div>
                      <div className="font-mono text-xs text-indigo-700 break-all">{profile.githubUrl}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeAdminTab === 'profile' && (
            <div className="space-y-6">
              <div>
                <h4 className="text-base font-bold text-slate-900 font-mono">Profile Details & Backup Tools</h4>
                <p className="text-xs text-slate-600">Modify portfolio identity or export / restore JSON backups</p>
              </div>

              {/* Dedicated Editable Location & Address Card */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h5 className="text-sm font-bold text-slate-900 font-mono flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-indigo-700" />
                      <span>Location & Address</span>
                    </h5>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Displayed in your footer and portfolio profile details
                    </p>
                  </div>
                  {!isEditingLocation && (
                    <button
                      type="button"
                      onClick={startEditLocation}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition flex items-center gap-1.5"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  )}
                </div>

                {isEditingLocation ? (
                  <form onSubmit={saveLocationForm} className="space-y-3">
                    <input
                      type="text"
                      maxLength={400}
                      value={locationDraft}
                      onChange={(e) => setLocationDraft(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:border-indigo-500 focus:outline-none"
                      placeholder="Enter your full location or address..."
                      autoFocus
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingLocation(false)}
                        className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition flex items-center gap-1.5"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save Location</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 font-mono break-words">
                    {profile.location}
                  </p>
                )}
              </div>

              {/* Profile Edit Form */}
              <form onSubmit={handleProfileSave} className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={profileForm.name}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
                    <input
                      type="text"
                      value={profileForm.title}
                      onChange={(e) => setProfileForm({ ...profileForm, title: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Email</label>
                    <input
                      type="email"
                      value={profileForm.email}
                      onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                    <input
                      type="text"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">GitHub Profile Link</label>
                    <input
                      type="url"
                      value={profileForm.githubUrl || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, githubUrl: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">LinkedIn Profile Link</label>
                    <input
                      type="url"
                      value={profileForm.linkedinUrl || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, linkedinUrl: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Executive Summary / Bio</label>
                  <textarea
                    rows={4}
                    value={profileForm.bio}
                    onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs leading-relaxed"
                  />
                </div>

                {/* Profile Photo and Resume File Choosers */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-white/95 border border-slate-200">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                      <span>Choose Hero Profile Photo</span>
                      {profileForm.avatarUrl && <span className="text-[10px] text-emerald-700 font-mono">Custom photo active</span>}
                    </label>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleProfilePhotoUpload}
                      className="text-xs text-slate-700 file:mr-2 file:px-2.5 file:py-1 file:rounded-lg file:border-0 file:bg-indigo-600 file:text-white file:text-xs file:font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                      <span>Choose Downloadable Resume PDF</span>
                      {profileForm.resumePdfUrl && <span className="text-[10px] text-emerald-700 font-mono">PDF attached</span>}
                    </label>
                    <input
                      type="file"
                      accept={DOCUMENT_ACCEPT}
                      onChange={handleProfileResumeUpload}
                      className="text-xs text-slate-700 file:mr-2 file:px-2.5 file:py-1 file:rounded-lg file:border-0 file:bg-emerald-600 file:text-white file:text-xs file:font-semibold"
                    />
                  </div>
                </div>

                {/* Overview Photo Display Style (Overview section only) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-white/95 border border-slate-200">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Overview Photo Layout (Overview Only)
                    </label>
                    <select
                      value={profileForm.photoLayout || 'top-to-bottom'}
                      onChange={(e) => setProfileForm({ ...profileForm, photoLayout: e.target.value as any })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 text-xs"
                    >
                      <option value="top-to-bottom">Top to Bottom (Full Height) - Default</option>
                      <option value="card">Framed Portrait Card</option>
                    </select>
                    <p className="text-[11px] text-slate-600 mt-1">
                      Stretches Vishnu's photo from the top to bottom edge of the overview section only.
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Vertical Framing Align
                    </label>
                    <select
                      value={profileForm.photoPosition || 'top'}
                      onChange={(e) => setProfileForm({ ...profileForm, photoPosition: e.target.value as any })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 text-xs"
                    >
                      <option value="top">Top (Head & Shoulders)</option>
                      <option value="center">Center</option>
                      <option value="bottom">Bottom</option>
                    </select>
                    <p className="text-[11px] text-slate-600 mt-1">
                      Controls how the portrait is centered vertically when cropped.
                    </p>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Profile Updates</span>
                  </button>
                </div>
              </form>

              {/* Admin Security & Firebase Connection Section */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-indigo-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div>
                    <h5 className="text-sm font-bold text-slate-900 font-mono flex items-center gap-2">
                      <Lock className="w-4 h-4 text-emerald-700" />
                      <span>Admin Security &amp; Firebase Firestore</span>
                    </h5>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Manage contact details or change your admin email and password securely via Firebase Auth.
                    </p>
                  </div>

                  {/* Internal Tabs */}
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setSecuritySubTab('contact')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                        securitySubTab === 'contact'
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Contact Settings</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSecuritySubTab('credentials')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                        securitySubTab === 'credentials'
                          ? 'bg-emerald-600 text-white font-bold shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Key className="w-3.5 h-3.5" />
                      <span>Password &amp; Email</span>
                    </button>
                  </div>
                </div>

                {securitySubTab === 'contact' && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Admin Email (Firebase Auth)
                        </label>
                        <div className="relative">
                          <input
                            type="email"
                            value={adminEmailInput}
                            onChange={(e) => setAdminEmailInput(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs font-mono"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Mobile Number
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            value={adminPhoneInput}
                            onChange={(e) => setAdminPhoneInput(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sky-700 text-xs font-mono"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-white/90 border border-slate-200 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                        <span>Protected by Firebase Email &amp; Password Auth and Firestore Security Rules</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          updateAdminSecurity(adminEmailInput, adminPhoneInput);
                        }}
                        className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition shadow-sm"
                      >
                        Save Contact Settings
                      </button>
                    </div>
                  </>
                )}

                {securitySubTab === 'credentials' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Change Admin Email Form */}
                    <form
                      onSubmit={(e) => void handleChangeAdminEmail(e)}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
                        <h6 className="text-xs font-bold text-slate-900 font-mono flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-sky-700" />
                          <span>Change Admin Email</span>
                        </h6>
                      </div>

                      <div className="text-[11px] text-slate-600">
                        Current email:{' '}
                        <span className="text-sky-700 font-mono">{userEmail || adminEmailInput}</span>
                      </div>

                      {emailUpdateError && (
                        <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px]">
                          {emailUpdateError}
                        </div>
                      )}
                      {emailUpdateSuccess && (
                        <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px]">
                          {emailUpdateSuccess}
                        </div>
                      )}

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          New Admin Email
                        </label>
                        <input
                          type="email"
                          required
                          autoComplete="email"
                          placeholder="new-email@example.com"
                          value={newAdminEmail}
                          onChange={(e) => setNewAdminEmail(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono focus:border-sky-600 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Current Password
                        </label>
                        <div className="relative">
                          <input
                            type={showEmailCurrentPassword ? 'text' : 'password'}
                            required
                            autoComplete="current-password"
                            placeholder="Verify current password"
                            value={emailCurrentPassword}
                            onChange={(e) => setEmailCurrentPassword(e.target.value)}
                            className="w-full px-3 pr-9 py-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:border-sky-600 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowEmailCurrentPassword((p) => !p)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-900"
                            aria-label={showEmailCurrentPassword ? 'Hide password' : 'Show password'}
                          >
                            {showEmailCurrentPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        Firebase sends a verification link to the new address. Your current email stays active until you confirm it.
                      </p>

                      <button
                        type="submit"
                        disabled={isUpdatingEmail}
                        className="w-full px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold text-xs transition flex items-center justify-center gap-1.5"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>{isUpdatingEmail ? 'Sending Verification…' : 'Update Admin Email'}</span>
                      </button>
                    </form>

                    {/* Change Admin Password Form */}
                    <form
                      onSubmit={(e) => void handleChangeAdminPassword(e)}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
                        <h6 className="text-xs font-bold text-slate-900 font-mono flex items-center gap-1.5">
                          <Key className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Change Admin Password</span>
                        </h6>
                        <button
                          type="button"
                          disabled={isSendingReset}
                          onClick={() => void handleSendPasswordReset()}
                          className="text-[11px] font-semibold text-indigo-700 hover:text-indigo-800 disabled:opacity-60"
                        >
                          {isSendingReset ? 'Sending…' : 'Send reset email'}
                        </button>
                      </div>

                      {pwdUpdateError && (
                        <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px]">
                          {pwdUpdateError}
                        </div>
                      )}
                      {pwdUpdateSuccess && (
                        <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px]">
                          {pwdUpdateSuccess}
                        </div>
                      )}

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Current Password
                        </label>
                        <div className="relative">
                          <input
                            type={showPwdCurrent ? 'text' : 'password'}
                            required
                            autoComplete="current-password"
                            placeholder="Enter current password"
                            value={pwdCurrentPassword}
                            onChange={(e) => setPwdCurrentPassword(e.target.value)}
                            className="w-full px-3 pr-9 py-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:border-emerald-500 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPwdCurrent((p) => !p)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-900"
                            aria-label={showPwdCurrent ? 'Hide current password' : 'Show current password'}
                          >
                            {showPwdCurrent ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          New Password
                        </label>
                        <div className="relative">
                          <input
                            type={showPwdNew ? 'text' : 'password'}
                            required
                            minLength={6}
                            autoComplete="new-password"
                            placeholder="Minimum 6 characters (8+ recommended)"
                            value={newAdminPassword}
                            onChange={(e) => setNewAdminPassword(e.target.value)}
                            className="w-full px-3 pr-9 py-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:border-emerald-500 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPwdNew((p) => !p)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-900"
                            aria-label={showPwdNew ? 'Hide new password' : 'Show new password'}
                          >
                            {showPwdNew ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Confirm New Password
                        </label>
                        <div className="relative">
                          <input
                            type={showPwdConfirm ? 'text' : 'password'}
                            required
                            minLength={6}
                            autoComplete="new-password"
                            placeholder="Re-enter new password"
                            value={confirmNewAdminPassword}
                            onChange={(e) => setConfirmNewAdminPassword(e.target.value)}
                            className="w-full px-3 pr-9 py-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:border-emerald-500 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPwdConfirm((p) => !p)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-900"
                            aria-label={showPwdConfirm ? 'Hide confirm password' : 'Show confirm password'}
                          >
                            {showPwdConfirm ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={isUpdatingPassword}
                        className="w-full px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs transition flex items-center justify-center gap-1.5"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>{isUpdatingPassword ? 'Updating Password…' : 'Update Admin Password'}</span>
                      </button>
                    </form>
                  </div>
                )}
              </div>

              {/* Data Portability & Reset Section */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <h5 className="text-sm font-bold text-slate-900 font-mono">
                  Cloud Storage &amp; Data Portability
                </h5>
                <p className="text-xs text-slate-600">
                  Push all portfolio sections and background photos to Firestore, export a JSON backup, import a snapshot, or reset to defaults.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isSyncingCloud}
                    onClick={() => void syncAllToCloud()}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold transition"
                  >
                    <Database className="w-3.5 h-3.5" />
                    <span>{isSyncingCloud ? 'Syncing to Cloud…' : 'Sync All to Firestore'}</span>
                  </button>

                  <button
                    onClick={exportBackup}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-semibold transition"
                  >
                    <Download className="w-3.5 h-3.5 text-indigo-700" />
                    <span>Export Data (JSON)</span>
                  </button>

                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-semibold transition"
                  >
                    <Upload className="w-3.5 h-3.5 text-sky-700" />
                    <span>Import JSON Backup</span>
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileImport}
                    accept=".json"
                    className="hidden"
                  />

                  <button
                    onClick={() => {
                      if (confirm('Are you sure you want to reset all portfolio data to factory defaults?')) {
                        resetToDefaults();
                      }
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition ml-auto"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset to Defaults</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB: MENU BAR TABS MANAGER */}
          {activeAdminTab === 'navbar' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h4 className="text-base font-bold text-slate-900 font-mono flex items-center gap-2">
                    <Menu className="w-4 h-4 text-indigo-700" />
                    <span>Menu Bar Navigation Tabs</span>
                  </h4>
                  <p className="text-xs text-slate-600">
                    Customize navigation tabs, labels, target links, ordering, and visibility.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Reset all menu bar navigation tabs to default configuration?')) {
                      resetNavbarTabs();
                      showToast('Reset menu tabs to defaults.', 'info');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Default Tabs</span>
                </button>
              </div>

              {/* Add New Tab Card */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="text-xs font-bold text-slate-700 font-mono flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5 text-indigo-700" />
                  <span>Add New Menu Tab</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-5">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Tab Display Label
                    </label>
                    <input
                      type="text"
                      value={newTabName}
                      onChange={(e) => setNewTabName(e.target.value)}
                      placeholder="e.g. Certifications, Research, Publications"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-indigo-500 font-medium"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Target Link / Anchor URL
                    </label>
                    <input
                      type="text"
                      value={newTabHref}
                      onChange={(e) => setNewTabHref(e.target.value)}
                      placeholder="e.g. #certifications or https://..."
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!newTabName.trim() || !newTabHref.trim()) {
                          showToast('Please provide both Tab Name and Link target URL.', 'error');
                          return;
                        }
                        addNavbarTab({
                          name: newTabName.trim(),
                          href: newTabHref.trim(),
                          visible: true,
                          order: navbarTabs.length
                        });
                        setNewTabName('');
                        setNewTabHref('');
                        showToast('New menu tab added to navbar!', 'success');
                      }}
                      className="w-full py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Tab</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* List of Current Menu Tabs */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-600 font-mono uppercase tracking-wider px-1">
                  Active Menu Tabs ({navbarTabs.length})
                </div>
                <div className="space-y-2">
                  {navbarTabs.map((tab, idx) => (
                    <div
                      key={tab.id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-slate-300 transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                    >
                      {/* Left: Reorder & Name */}
                      <div className="flex items-center gap-2 flex-1 w-full sm:w-auto">
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              if (idx > 0) {
                                const newIds = [...navbarTabs.map((t) => t.id)];
                                [newIds[idx - 1], newIds[idx]] = [newIds[idx], newIds[idx - 1]];
                                reorderNavbarTabs(newIds);
                              }
                            }}
                            className="p-1 rounded text-slate-600 hover:text-slate-900 disabled:opacity-25 hover:bg-slate-200"
                            title="Move Up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === navbarTabs.length - 1}
                            onClick={() => {
                              if (idx < navbarTabs.length - 1) {
                                const newIds = [...navbarTabs.map((t) => t.id)];
                                [newIds[idx], newIds[idx + 1]] = [newIds[idx + 1], newIds[idx]];
                                reorderNavbarTabs(newIds);
                              }
                            }}
                            className="p-1 rounded text-slate-600 hover:text-slate-900 disabled:opacity-25 hover:bg-slate-200"
                            title="Move Down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="w-5 text-center text-xs font-mono text-slate-500 font-bold shrink-0">
                          {idx + 1}
                        </span>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1">
                          <div>
                            <input
                              type="text"
                              value={tab.name}
                              onChange={(e) => updateNavbarTab(tab.id, { name: e.target.value })}
                              placeholder="Tab Name"
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
                            />
                          </div>
                          <div>
                            <input
                              type="text"
                              value={tab.href}
                              onChange={(e) => updateNavbarTab(tab.id, { href: e.target.value })}
                              placeholder="#section or URL"
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-700 focus:outline-none focus:border-indigo-500"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Right: Visibility Toggle & Delete */}
                      <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            updateNavbarTab(tab.id, { visible: tab.visible === false });
                            showToast(
                              `Tab "${tab.name}" is now ${tab.visible === false ? 'visible' : 'hidden'} on navbar`,
                              'info'
                            );
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                            tab.visible !== false
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-300'
                          }`}
                          title="Toggle visibility in header navigation"
                        >
                          {tab.visible !== false ? (
                            <>
                              <Eye className="w-3.5 h-3.5 text-emerald-700" />
                              <span>Visible</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5 text-slate-600" />
                              <span>Hidden</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Delete menu tab "${tab.name}"?`)) {
                              deleteNavbarTab(tab.id);
                              showToast(`Deleted tab "${tab.name}".`, 'info');
                            }
                          }}
                          className="p-1.5 text-rose-700 hover:text-rose-800 hover:bg-rose-50 border border-rose-200 rounded-lg transition"
                          title="Delete tab"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB: SECTION BACKGROUND PHOTOS MANAGER */}
          {activeAdminTab === 'backgrounds' && (() => {
            const currentBg = sectionBackgrounds[selectedBgSection] || {
              imageUrl: '',
              overlayOpacity: 85,
              blur: 0,
              size: 'cover',
              position: 'center'
            };

            const availableSections = [
              { id: 'overview', label: 'Overview / Hero' },
              { id: 'skills', label: 'Technical Skills' },
              { id: 'projects', label: 'Projects Catalog' },
              { id: 'experience', label: 'Experience & Career' },
              { id: 'certifications', label: 'Certifications' },
              { id: 'education', label: 'Education' },
              { id: 'contact', label: 'Contact Details' }
            ];

            return (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h4 className="text-base font-bold text-slate-900 font-mono flex items-center gap-2">
                      <Palette className="w-4 h-4 text-sky-700" />
                      <span>Section Background Photos (Manual Customizer)</span>
                    </h4>
                    <p className="text-xs text-slate-600">
                      Choose or upload high-resolution background photos for each menu bar section with contrast & blur tuning.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm('Reset all section backgrounds to system defaults?')) {
                        resetAllSectionBackgrounds();
                        showToast('Reset all section backgrounds.', 'info');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset All Backgrounds</span>
                  </button>
                </div>

                {/* Section Selector Pills */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {availableSections.map((sec) => {
                    const hasCustom = Boolean(sectionBackgrounds[sec.id]?.imageUrl);
                    const isSelected = selectedBgSection === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => setSelectedBgSection(sec.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                          isSelected
                            ? 'bg-sky-50 text-sky-700 border border-sky-200 shadow-sm'
                            : 'bg-slate-50 text-slate-600 border border-slate-200 hover:text-slate-900 hover:bg-slate-100'
                        }`}
                      >
                        <span>{sec.label}</span>
                        {hasCustom && (
                          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" title="Has custom photo" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Active Section Preview Card */}
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-mono text-sky-700 uppercase tracking-wider font-semibold">
                        Customizing Section: <span className="text-slate-900 capitalize">{selectedBgSection}</span>
                      </div>
                      <div className="text-[11px] text-slate-600 mt-0.5">
                        {currentBg.imageUrl ? 'Custom background photo applied' : 'Using default dark theme pattern'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {currentBg.imageUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            resetSectionBackground(selectedBgSection);
                            showToast(`Removed custom photo from ${selectedBgSection}`, 'info');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs transition"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove Photo</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (!currentBg.imageUrl) {
                            showToast('Please select or upload a photo for this section first.', 'info');
                            return;
                          }
                          availableSections.forEach((s) => {
                            updateSectionBackground(s.id, {
                              imageUrl: currentBg.imageUrl,
                              overlayOpacity: currentBg.overlayOpacity ?? 85,
                              blur: currentBg.blur ?? 0
                            });
                          });
                          showToast('Applied this background photo to ALL sections!', 'success');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold transition"
                      >
                        <Layers className="w-3 h-3" />
                        <span>Apply to All Sections</span>
                      </button>
                    </div>
                  </div>

                  {/* Live Photo Preview Window */}
                  <div className="relative h-44 rounded-xl overflow-hidden border border-slate-200 bg-white flex items-center justify-center">
                    {currentBg.imageUrl ? (
                      <>
                        <div
                          className="absolute inset-0 bg-cover bg-center transition-all duration-300"
                          style={{
                            backgroundImage: `url("${currentBg.imageUrl}")`,
                            filter: currentBg.blur ? `blur(${currentBg.blur}px)` : undefined,
                            transform: currentBg.blur ? 'scale(1.05)' : undefined
                          }}
                        />
                        <div
                          className="absolute inset-0 transition-all duration-300"
                          style={{
                            backgroundColor: `rgba(2, 6, 23, ${(currentBg.overlayOpacity ?? 85) / 100})`
                          }}
                        />
                      </>
                    ) : (
                      <div className="text-slate-500 text-xs flex flex-col items-center gap-1.5">
                        <ImageIcon className="w-6 h-6 opacity-40" />
                        <span>No custom photo chosen yet for this section</span>
                      </div>
                    )}

                    <div className="relative z-10 text-center px-4">
                      <div className="font-mono font-bold text-slate-900 text-sm">
                        {selectedBgSection.toUpperCase()} PREVIEW
                      </div>
                      <div className="text-xs text-slate-700 mt-1">
                        High-contrast text preview with dark veil ({currentBg.overlayOpacity ?? 85}%)
                      </div>
                    </div>
                  </div>

                  {/* Visual Tuning Controls (Contrast & Blur) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
                    <div>
                      <div className="flex items-center justify-between text-xs font-mono mb-1">
                        <span className="text-slate-700 font-semibold flex items-center gap-1.5">
                          <Sliders className="w-3.5 h-3.5 text-sky-700" />
                          <span>Dark Contrast Overlay</span>
                        </span>
                        <span className="text-sky-700 font-bold">{currentBg.overlayOpacity ?? 85}%</span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="95"
                        step="5"
                        value={currentBg.overlayOpacity ?? 85}
                        onChange={(e) => {
                          updateSectionBackground(
                            selectedBgSection,
                            { overlayOpacity: Number(e.target.value) },
                            { silent: true }
                          );
                        }}
                        className="w-full accent-cyan-400 cursor-pointer"
                      />
                      <div className="text-[10px] text-slate-500 mt-1">
                        Higher percentage ensures cards, buttons, and code blocks stand out cleanly.
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs font-mono mb-1">
                        <span className="text-slate-700 font-semibold flex items-center gap-1.5">
                          <Sliders className="w-3.5 h-3.5 text-indigo-700" />
                          <span>Background Soft Blur</span>
                        </span>
                        <span className="text-indigo-700 font-bold">{currentBg.blur ?? 0}px</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="16"
                        step="1"
                        value={currentBg.blur ?? 0}
                        onChange={(e) => {
                          updateSectionBackground(
                            selectedBgSection,
                            { blur: Number(e.target.value) },
                            { silent: true }
                          );
                        }}
                        className="w-full accent-indigo-400 cursor-pointer"
                      />
                      <div className="text-[10px] text-slate-500 mt-1">
                        Softens intricate background patterns for cinematic depth.
                      </div>
                    </div>
                  </div>
                </div>

                {/* Upload & Choose Options */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Option A: Manual File Upload from Computer */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="text-xs font-bold text-slate-900 font-mono flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Option 1: Upload Photo from Device</span>
                    </div>
                    <p className="text-xs text-slate-600">
                      Select any high-resolution wallpaper or architecture screenshot from your computer.
                    </p>

                    <button
                      type="button"
                      onClick={() => bgFileInputRef.current?.click()}
                      className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-xs font-semibold text-slate-900 flex items-center justify-center gap-2 transition shadow-sm group"
                    >
                      <Upload className="w-4 h-4 text-emerald-700 group-hover:scale-110 transition" />
                      <span>Choose Photo File (PNG, JPG, WEBP)</span>
                    </button>
                    <input
                      type="file"
                      ref={bgFileInputRef}
                      onChange={handleBgFileUpload}
                      accept="image/*"
                      className="hidden"
                    />
                  </div>

                  {/* Option B: Enter Custom Photo URL */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="text-xs font-bold text-slate-900 font-mono flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-indigo-700" />
                      <span>Option 2: Enter Image URL</span>
                    </div>
                    <p className="text-xs text-slate-600">
                      Paste a direct image link from Unsplash, Cloud storage, or your CDN.
                    </p>

                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={bgCustomUrlInput}
                        onChange={(e) => setBgCustomUrlInput(e.target.value)}
                        placeholder="https://images.unsplash.com/..."
                        className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-indigo-500 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!bgCustomUrlInput.trim()) return;
                          updateSectionBackground(selectedBgSection, {
                            imageUrl: bgCustomUrlInput.trim(),
                            overlayOpacity: currentBg.overlayOpacity ?? 85
                          });
                          setBgCustomUrlInput('');
                          showToast(`Applied custom photo URL to ${selectedBgSection}`, 'success');
                        }}
                        className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition shrink-0"
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                </div>

                {/* Option C: Curated Tech Presets */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="text-xs font-bold text-slate-900 font-mono flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                    <span>Option 3: Curated Tech & Datacenter Presets</span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Click any curated photo preset to apply instantly to the <strong className="text-slate-900 capitalize">{selectedBgSection}</strong> section:
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 pt-1">
                    {presetBackgrounds.map((preset) => {
                      const isActive = currentBg.imageUrl === preset.url;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            updateSectionBackground(selectedBgSection, {
                              imageUrl: preset.url,
                              overlayOpacity: currentBg.overlayOpacity ?? 85
                            });
                            showToast(`Applied "${preset.name}" to ${selectedBgSection}`, 'success');
                          }}
                          className={`relative rounded-xl overflow-hidden border text-left group transition flex flex-col ${
                            isActive
                              ? 'border-sky-500 ring-2 ring-sky-500/30'
                              : 'border-slate-200 hover:border-slate-400'
                          }`}
                        >
                          <div className="h-20 w-full overflow-hidden bg-white relative">
                            <img
                              src={preset.preview}
                              alt={preset.name}
                              className="w-full h-full object-cover group-hover:scale-110 transition duration-300"
                              loading="lazy"
                            />
                            {isActive && (
                              <div className="absolute top-1 right-1 p-0.5 bg-sky-600 text-white rounded-full">
                                <Check className="w-3 h-3" />
                              </div>
                            )}
                          </div>
                          <div className="p-2 bg-white/95 flex-1">
                            <div className="text-[11px] font-semibold text-slate-900 truncate leading-tight">
                              {preset.name}
                            </div>
                            <div className="text-[10px] text-slate-600 truncate mt-0.5 font-mono">
                              {preset.category}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* GOOGLE DRIVE TAB */}
          {activeAdminTab === 'drive' && <GoogleDriveTab />}

          {/* GMAIL TAB */}
          {activeAdminTab === 'gmail' && <GmailTab />}

        </div>

      </div>
    </div>
  );
};
