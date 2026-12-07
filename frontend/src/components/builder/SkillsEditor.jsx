import { useState } from 'react';
import { HiOutlinePlus, HiOutlineX } from 'react-icons/hi';

// Chip editor: type-and-enter, plus clickable suggestion groups.
// suggestionGroups: [{ label, items: string[], accent?: 'ai' }]
export default function SkillsEditor({
  skills = [],
  onChange,
  suggestionGroups = [],
  label = 'Your Skills',
  placeholder = 'Type a skill and press Enter...',
  emptyText = 'No skills added yet. Tap a suggestion below or type your own.',
}) {
  const [input, setInput] = useState('');
  const list = Array.isArray(skills) ? skills : [];
  const has = (s) => list.some((x) => x.toLowerCase() === s.toLowerCase());

  const addItems = (items) => {
    const toAdd = [];
    for (const raw of items) {
      const t = raw.trim();
      if (t && !has(t) && !toAdd.some((x) => x.toLowerCase() === t.toLowerCase())) toAdd.push(t);
    }
    if (toAdd.length) onChange([...list, ...toAdd]);
  };

  const addFromInput = () => {
    addItems(input.split(','));
    setInput('');
  };

  const removeSkill = (skill) => onChange(list.filter((s) => s !== skill));

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addFromInput();
    } else if (e.key === 'Backspace' && !input && list.length) {
      removeSkill(list[list.length - 1]);
    }
  };

  const groups = suggestionGroups
    .map((g) => ({ ...g, items: [...new Set(g.items || [])].filter((s) => s && !has(s)) }))
    .filter((g) => g.items.length);

  return (
    <div className="space-y-4">
      <div>
        {label && <label className="block text-sm font-semibold text-surface-700 mb-2">{label}</label>}
        <div className="flex flex-wrap gap-2 mb-3 min-h-[44px] p-3 rounded-xl border border-surface-200 bg-surface-50/50">
          {list.length === 0 && <span className="text-sm text-surface-400">{emptyText}</span>}
          {list.map((skill) => (
            <span key={skill} className="flex items-center gap-1 pl-3 pr-1.5 py-1 rounded-lg bg-primary-100 text-primary-700 text-sm font-medium">
              {skill}
              <button
                type="button"
                onClick={() => removeSkill(skill)}
                aria-label={`Remove ${skill}`}
                className="p-0.5 rounded hover:bg-primary-200 hover:text-primary-900 transition-colors"
              >
                <HiOutlineX className="text-xs" />
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            // Don't lose a half-typed entry when the student moves on without pressing Enter
            onBlur={() => { if (input.trim()) addFromInput(); }}
            placeholder={placeholder}
            aria-label={placeholder}
            className="flex-1 px-4 py-2 rounded-lg border border-surface-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none text-base sm:text-sm"
          />
          <button
            type="button"
            onClick={addFromInput}
            disabled={!input.trim()}
            aria-label="Add"
            className="px-4 py-2 rounded-xl bg-primary-600 text-white text-sm font-medium hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <HiOutlinePlus />
          </button>
        </div>
      </div>

      {groups.map((g) => (
        <div key={g.label}>
          <div className="flex items-center justify-between mb-2">
            <p className={`text-xs font-semibold ${g.accent === 'ai' ? 'text-accent-500' : 'text-surface-500'}`}>
              {g.label} <span className="font-normal text-surface-500">(tap to add)</span>
            </p>
            {g.items.length > 1 && (
              <button type="button" onClick={() => addItems(g.items)} className="text-xs font-medium text-primary-600 hover:text-primary-700">
                Add all
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {g.items.map((skill) => (
              <button
                key={skill}
                type="button"
                onClick={() => addItems([skill])}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors border ${
                  g.accent === 'ai'
                    ? 'bg-accent-500/5 border-accent-400/40 text-accent-500 hover:bg-accent-500/15'
                    : 'bg-white border-surface-200 text-surface-600 hover:border-primary-300 hover:bg-primary-50 hover:text-primary-600'
                }`}
              >
                + {skill}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
