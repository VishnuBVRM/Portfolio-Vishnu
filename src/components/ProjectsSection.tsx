import React, { useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { ProjectModal } from './ProjectModal';
import {
  Database,
  Github,
  Zap,
  ArrowRight,
  Edit2,
  Plus,
  Activity,
  Image as ImageIcon
} from 'lucide-react';

export const ProjectsSection: React.FC = () => {
  const {
    projects,
    selectedProjectForModal,
    setSelectedProjectForModal,
    isLoggedIn,
    liveEditMode,
    setQuickEditTarget,
    setIsAdminModalOpen,
    setActiveAdminTab,
    sectionBackgrounds,
    openBackgroundModal
  } = usePortfolio();

  const [filter, setFilter] = useState<string>('all');

  const baseFilterOptions = [
    { id: 'all', label: 'All Enterprise Projects' },
  ];
  const hiddenCategories = new Set(['fullstack', 'backend', 'database', 'frontend']);
  // Add a filter tab for any other manually typed category
  const customCategories = Array.from(
    new Set(
      projects
        .map((p) => (p.category || '').trim())
        .filter((c) => c && !baseFilterOptions.some((o) => o.id === c) && !hiddenCategories.has(c.toLowerCase()))
    )
  );
  const filterOptions = [
    ...baseFilterOptions,
    ...customCategories.map((c) => ({ id: c, label: c })),
  ];

  const filteredProjects = filter === 'all'
    ? projects
    : projects.filter((p) => p.category === filter || (filter === 'backend' && p.coreStack.backend.includes('Spring')));

  const bgConfig = sectionBackgrounds['projects'] || {
    imageUrl: '',
    overlayOpacity: 85,
    blur: 0,
    size: 'cover',
    position: 'center'
  };
  const activeBgImage = bgConfig.imageUrl || '';
  const overlayOpacity = (bgConfig.overlayOpacity ?? 85) / 100;
  const blurVal = bgConfig.blur ?? 0;

  return (
    <section id="projects" className="py-20 bg-white relative isolate overflow-hidden">
      {/* Background Photo Layer */}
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 mb-3">
              <Activity className="w-3.5 h-3.5" />
              <span>Production Systems Architecture</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Featured Engineering Projects
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-2 max-w-2xl">
              High-throughput architectures, ACID financial ledgers, and low-latency reactive frontends engineered for enterprise scale.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isLoggedIn && liveEditMode && (
              <>
                <button
                  type="button"
                  onClick={() => openBackgroundModal('projects')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200 hover:bg-cyan-100 transition shadow-sm"
                  title="Choose or upload background photo for Projects section"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Change Projects Background</span>
                </button>
                <button
                  onClick={() => {
                    setActiveAdminTab('projects');
                    setIsAdminModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add New Project</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 mb-8">
          {filterOptions.map((opt) => (
            <button
              key={opt.id}
              onClick={() => setFilter(opt.id)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
                filter === opt.id
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20 border border-indigo-600'
                  : 'bg-slate-50 text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Project Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {filteredProjects.map((project) => (
            <div
              key={project.id}
              className="rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 transition-all duration-300 flex flex-col justify-between overflow-hidden shadow-sm hover:shadow-xl hover:shadow-slate-200/80 group relative"
            >
              {/* Quick Edit in Live Mode */}
              {isLoggedIn && liveEditMode && (
                <button
                  onClick={() => setQuickEditTarget({ type: 'project', id: project.id })}
                  className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition"
                  title="Quick Edit Project"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Card Top */}
              <div className="p-6 sm:p-7 space-y-4">
                
                {/* Category & Stack Tagline */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase tracking-wide">
                    {project.category}
                  </span>
                  <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    Java 17 • Spring Boot 4.1.1
                  </span>
                </div>

                {/* Title & Subtitle */}
                <div>
                  <h3 className="text-xl sm:text-2xl font-bold text-slate-900 group-hover:text-indigo-700 transition">
                    {project.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {project.subtitle}
                  </p>
                </div>

                {/* Core Stack Matrix */}
                <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-[11px]">
                  <div>
                    <span className="text-slate-500 text-[10px] uppercase font-sans">Frontend</span>
                    <div className="font-semibold text-sky-700 truncate">{project.coreStack.frontend}</div>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] uppercase font-sans">Backend</span>
                    <div className="font-semibold text-emerald-700 truncate">{project.coreStack.backend}</div>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] uppercase font-sans">Language</span>
                    <div className="font-semibold text-indigo-700 truncate">{project.coreStack.javaVersion}</div>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] uppercase font-sans">Database</span>
                    <div className="font-semibold text-amber-700 truncate">{project.coreStack.database}</div>
                  </div>
                </div>

                {/* Key Metrics Chips */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-mono uppercase text-slate-500 font-semibold">
                    Benchmarked Performance:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {project.metrics.slice(0, 2).map((metric, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 text-xs font-mono font-medium px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200"
                      >
                        <Zap className="w-3 h-3 text-emerald-600" />
                        <span>{metric}</span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Tech Badges */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {project.techStack.map((tech) => (
                    <span
                      key={tech}
                      className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

              </div>

              {/* Card Bottom / Actions */}
              <div className="p-4 sm:px-7 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
                <button
                  onClick={() => setSelectedProjectForModal(project)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs sm:text-sm transition shadow-md shadow-indigo-600/20"
                >
                  <Database className="w-4 h-4" />
                  <span>Inspect Architecture & Schema</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                {project.repoUrl && (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-xl text-slate-600 hover:text-slate-950 hover:bg-slate-200 border border-slate-200 bg-white transition"
                    title="View GitHub Repository"
                  >
                    <Github className="w-4 h-4" />
                  </a>
                )}
              </div>

            </div>
          ))}
        </div>

      </div>

      {/* Deep-Dive Architectural & Schema Modal */}
      {selectedProjectForModal && (
        <ProjectModal
          project={selectedProjectForModal}
          onClose={() => setSelectedProjectForModal(null)}
        />
      )}
    </section>
  );
};
