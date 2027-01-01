import { useEffect } from 'react';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext';
import { FAVICON_LOGO_ID } from './components/LogoTab';
import { LiveEditBar } from './components/LiveEditBar';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { SkillsSection } from './components/SkillsSection';
import { ProjectsSection } from './components/ProjectsSection';
import { ResumeSection } from './components/ResumeSection';
import { EducationSection } from './components/EducationSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { AdminModal } from './components/AdminModal';
import { ResumeModal } from './components/ResumeModal';
import { QuickEditModal } from './components/QuickEditModal';
import { SectionBackgroundModal } from './components/SectionBackgroundModal';
import { ToastContainer } from './components/ToastContainer';
import { ErrorBoundary } from './components/ErrorBoundary';

function PortfolioApp() {
  const { sectionBackgrounds } = usePortfolio();
  const faviconUrl = sectionBackgrounds[FAVICON_LOGO_ID]?.imageUrl?.trim() || '';

  useEffect(() => {
    const href = faviconUrl || '/favicon.ico';
    let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = href;
  }, [faviconUrl]);

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col font-sans selection:bg-indigo-100 selection:text-indigo-900">

      {/* Top Banner for authenticated sessions */}
      <LiveEditBar />

      {/* Main Navigation */}
      <Navbar />

      {/* Main Content Areas */}
      <main className="flex-1">
        <Hero />
        <SkillsSection />
        <ProjectsSection />
        <ResumeSection />
        <EducationSection />
        <ContactSection />
      </main>

      {/* Footer */}
      <Footer />

      {/* Global Modals & Notifications */}
      <AdminModal />
      <ResumeModal />
      <QuickEditModal />
      <SectionBackgroundModal />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortfolioProvider>
        <PortfolioApp />
      </PortfolioProvider>
    </ErrorBoundary>
  );
}
