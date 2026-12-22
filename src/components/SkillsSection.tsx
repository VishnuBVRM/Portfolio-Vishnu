import React from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { SkillHighlightColor, SkillHighlightIcon } from '../types';
import {
  Cpu,
  Server,
  Code2,
  Database,
  Edit2,
  Trash2,
  Plus,
  Shield,
  FileSpreadsheet,
  Image as ImageIcon
} from 'lucide-react';

const HIGHLIGHT_COLOR_STYLES: Record<
  SkillHighlightColor,
  { cardHover: string; iconWrap: string; badge: string }
> = {
  emerald: {
    cardHover: 'hover:border-emerald-300',
    iconWrap: 'bg-emerald-50 border-emerald-200 text-emerald-600',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  sky: {
    cardHover: 'hover:border-sky-300',
    iconWrap: 'bg-sky-50 border-sky-200 text-sky-600',
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  amber: {
    cardHover: 'hover:border-amber-300',
    iconWrap: 'bg-amber-50 border-amber-200 text-amber-600',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  violet: {
    cardHover: 'hover:border-violet-300',
    iconWrap: 'bg-violet-50 border-violet-200 text-violet-600',
    badge: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  indigo: {
    cardHover: 'hover:border-indigo-300',
    iconWrap: 'bg-indigo-50 border-indigo-200 text-indigo-600',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  rose: {
    cardHover: 'hover:border-rose-300',
    iconWrap: 'bg-rose-50 border-rose-200 text-rose-600',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

const HIGHLIGHT_ICONS: Record<SkillHighlightIcon, React.ComponentType<{ className?: string }>> = {
  server: Server,
  code: Code2,
  shield: Shield,
  spreadsheet: FileSpreadsheet,
  cpu: Cpu,
  database: Database,
};

export const SkillsSection: React.FC = () => {
  const {
    skills,
    skillHighlights,
    deleteSkillHighlight,
    isLoggedIn,
    liveEditMode,
    setQuickEditTarget,
    setIsAdminModalOpen,
    setActiveAdminTab,
    sectionBackgrounds,
    openBackgroundModal
  } = usePortfolio();

  const filteredSkills = skills;

  const bgConfig = sectionBackgrounds['skills'] || {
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
    <section id="skills" className="py-20 bg-slate-50/70 border-y border-slate-200 relative isolate overflow-hidden scroll-mt-16">
      {/* Background Photo Layer */}
      {activeBgImage && (
        <>
          <div
            className="absolute inset-0 -z-20 bg-no-repeat transition-all duration-700"
            style={{
              backgroundImage: `url(${activeBgImage})`,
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
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 mb-3">
              <Cpu className="w-3.5 h-3.5" />
              <span>Technical & Core Skills Matrix</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Skills
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-2 max-w-2xl">
              Certified across Java Full Stack Development (Capgemini), Cisco CCNA R&D and Security (Zoom Technologies), Angular MEAN stack, and MySQL.
            </p>
          </div>

          {isLoggedIn && liveEditMode && (
            <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
              <button
                type="button"
                onClick={() => openBackgroundModal('skills')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200 hover:bg-cyan-100 transition shadow-sm"
                title="Choose or upload background photo for Skills section"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Change Skills Background</span>
              </button>
              <button
                type="button"
                onClick={() => setQuickEditTarget({ type: 'skillHighlight' })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition shadow-sm"
                title="Add a new highlight card to the Skills dashboard"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Highlight Card</span>
              </button>
              <button
                onClick={() => {
                  setActiveAdminTab('skills');
                  setIsAdminModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                Add / Manage Skills
              </button>
            </div>
          )}
        </div>

        {/* Editable Core Highlight Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          {skillHighlights.map((item) => {
            const styles = HIGHLIGHT_COLOR_STYLES[item.color] || HIGHLIGHT_COLOR_STYLES.emerald;
            const Icon = HIGHLIGHT_ICONS[item.iconName] || Server;
            return (
              <div
                key={item.id}
                className={`p-6 rounded-2xl bg-white border border-slate-200 ${styles.cardHover} shadow-sm hover:shadow-md transition group flex flex-col relative`}
              >
                {isLoggedIn && liveEditMode && (
                  <div className="absolute top-4 right-4 flex items-center gap-1.5 z-10">
                    <button
                      type="button"
                      onClick={() => setQuickEditTarget({ type: 'skillHighlight', id: item.id })}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition text-xs font-semibold shadow-xs"
                      title="Edit highlight card"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSkillHighlight(item.id)}
                      className="p-1.5 rounded-lg bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 transition shadow-xs"
                      title="Delete highlight card"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-4 group-hover:scale-110 transition ${styles.iconWrap}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2 font-mono flex flex-wrap items-center justify-between gap-2">
                  <span>{item.title}</span>
                  {item.badge && (
                    <span className={`text-xs px-2 py-0.5 rounded border ${styles.badge}`}>
                      {item.badge}
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed flex-1">
                  {item.description}
                </p>
                {item.tags && item.tags.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-1.5">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Skills Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSkills.map((skill) => (
            <div
              key={skill.id}
              className="p-5 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 shadow-sm hover:shadow-md transition relative group"
            >
              {isLoggedIn && liveEditMode && (
                <button
                  onClick={() => setQuickEditTarget({ type: 'skill', id: skill.id })}
                  className="absolute top-3 right-3 p-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition opacity-0 group-hover:opacity-100"
                  title="Edit Skill"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              )}

              <div className="pr-8">
                <h4 className="font-bold text-slate-900 text-base">
                  {skill.name}
                </h4>
                <p className="text-xs text-slate-500 font-mono capitalize mt-1">
                  {skill.category.replace('_', ' ')}
                </p>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
