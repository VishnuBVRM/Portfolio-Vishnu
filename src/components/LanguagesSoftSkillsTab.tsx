import React, { useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import {
  Languages,
  Sparkles,
  Plus,
  Edit2,
  Trash2,
  Check,
  X,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';

const MAX_LANGUAGES = 30;
const MAX_SOFT_SKILLS = 40;

interface EditableListCardProps {
  title: string;
  subtitle: string;
  items: string[];
  maxItems: number;
  placeholder: string;
  emptyText: string;
  accent: 'indigo' | 'sky';
  icon: React.ReactNode;
  onSave: (nextItems: string[]) => void;
  onToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

const EditableListCard: React.FC<EditableListCardProps> = ({
  title,
  subtitle,
  items,
  maxItems,
  placeholder,
  emptyText,
  accent,
  icon,
  onSave,
  onToast,
}) => {
  const [newValue, setNewValue] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState('');

  const accentButton =
    accent === 'indigo'
      ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
      : 'bg-sky-600 hover:bg-sky-700 text-white';
  const accentFocus =
    accent === 'indigo' ? 'focus:border-indigo-500' : 'focus:border-sky-600';
  const accentIconBg =
    accent === 'indigo'
      ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
      : 'bg-sky-50 border-sky-200 text-sky-700';

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newValue.trim();
    if (!trimmed) return;
    if (items.length >= maxItems) {
      onToast(`Maximum of ${maxItems} items reached for ${title}.`, 'error');
      return;
    }
    if (items.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
      onToast(`"${trimmed}" is already in ${title}.`, 'info');
      return;
    }
    onSave([...items, trimmed]);
    setNewValue('');
  };

  const startEdit = (index: number) => {
    setEditingIndex(index);
    setEditingValue(items[index]);
  };

  const cancelEdit = () => {
    setEditingIndex(null);
    setEditingValue('');
  };

  const commitEdit = (index: number) => {
    const trimmed = editingValue.trim();
    if (!trimmed) {
      onToast('Entry cannot be empty.', 'error');
      return;
    }
    if (
      items.some(
        (item, idx) => idx !== index && item.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      onToast(`"${trimmed}" is already in ${title}.`, 'info');
      return;
    }
    const next = items.map((item, idx) => (idx === index ? trimmed : item));
    onSave(next);
    cancelEdit();
  };

  const handleDelete = (index: number) => {
    const next = items.filter((_, idx) => idx !== index);
    onSave(next);
    if (editingIndex === index) cancelEdit();
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onSave(next);
    if (editingIndex === index) {
      setEditingIndex(target);
    } else if (editingIndex === target) {
      setEditingIndex(index);
    }
  };

  return (
    <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${accentIconBg}`}
          >
            {icon}
          </div>
          <div className="min-w-0">
            <h5 className="text-sm font-bold text-slate-900">{title}</h5>
            <p className="text-xs text-slate-600">{subtitle}</p>
          </div>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0 pt-1">
          {items.length} / {maxItems}
        </span>
      </div>

      {/* Add form */}
      <form onSubmit={handleAdd} className="flex items-center gap-2">
        <input
          type="text"
          value={newValue}
          onChange={(e) => setNewValue(e.target.value)}
          placeholder={placeholder}
          maxLength={120}
          className={`flex-1 min-w-0 px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none ${accentFocus}`}
        />
        <button
          type="submit"
          disabled={!newValue.trim() || items.length >= maxItems}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 shrink-0 disabled:opacity-50 ${accentButton}`}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </form>

      {/* Saved items */}
      {items.length === 0 ? (
        <div className="py-8 px-4 rounded-xl bg-white border border-dashed border-slate-300 text-center text-xs text-slate-500">
          {emptyText}
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((item, idx) => (
            <li
              key={`${item}-${idx}`}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-slate-300 transition"
            >
              {editingIndex === idx ? (
                <>
                  <input
                    type="text"
                    value={editingValue}
                    onChange={(e) => setEditingValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitEdit(idx);
                      } else if (e.key === 'Escape') {
                        cancelEdit();
                      }
                    }}
                    maxLength={120}
                    autoFocus
                    className={`flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none ${accentFocus}`}
                  />
                  <button
                    type="button"
                    onClick={() => commitEdit(idx)}
                    className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition shrink-0"
                    title="Save"
                    aria-label="Save"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition shrink-0"
                    title="Cancel"
                    aria-label="Cancel"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <>
                  <span className="flex-1 min-w-0 text-xs font-medium text-slate-800 break-words">
                    {item}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleMove(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 transition"
                      title="Move up"
                      aria-label="Move up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, 1)}
                      disabled={idx === items.length - 1}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 transition"
                      title="Move down"
                      aria-label="Move down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(idx)}
                      className="p-1.5 rounded-lg text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 transition"
                      title="Edit"
                      aria-label="Edit"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(idx)}
                      className="p-1.5 rounded-lg text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition"
                      title="Remove"
                      aria-label="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export const LanguagesSoftSkillsTab: React.FC = () => {
  const { profile, updateProfile, showToast } = usePortfolio();
  const languages = Array.isArray(profile.languages) ? profile.languages : [];
  const softSkills = Array.isArray(profile.softSkills) ? profile.softSkills : [];

  return (
    <div className="space-y-6">
      <div>
        <h4 className="text-base font-bold text-slate-900 font-mono flex items-center gap-2">
          <Languages className="w-4 h-4 text-indigo-700" />
          <span>Languages & Soft Skills</span>
        </h4>
        <p className="text-xs text-slate-600 mt-0.5">
          Add, rename, reorder, or remove languages and soft skills displayed on your portfolio and resume.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <EditableListCard
          title="Languages"
          subtitle="Spoken and written proficiency"
          items={languages}
          maxItems={MAX_LANGUAGES}
          placeholder="e.g. English (Fluent)"
          emptyText="No languages added yet. Add your first language above."
          accent="indigo"
          icon={<Languages className="w-4 h-4" />}
          onSave={(next) => updateProfile({ languages: next })}
          onToast={showToast}
        />

        <EditableListCard
          title="Soft Skills"
          subtitle="Collaboration, leadership, and work style"
          items={softSkills}
          maxItems={MAX_SOFT_SKILLS}
          placeholder="e.g. Cross-Functional Collaboration"
          emptyText="No soft skills added yet. Add your first soft skill above."
          accent="sky"
          icon={<Sparkles className="w-4 h-4" />}
          onSave={(next) => updateProfile({ softSkills: next })}
          onToast={showToast}
        />
      </div>
    </div>
  );
};
