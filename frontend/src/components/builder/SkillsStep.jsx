import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { HiOutlineSparkles } from 'react-icons/hi';
import { aiAPI } from '../../services/api';
import useResumeStore from '../../store/resumeStore';
import SkillsEditor from './SkillsEditor';
import Spinner from '../ui/Spinner';

// Each chip appears only once, in the first group that lists it
function dedupeGroups(groups) {
  const seen = new Set();
  return groups.map((g) => ({
    ...g,
    items: (g.items || []).filter((s) => {
      const k = s.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    }),
  }));
}

export default function SkillsStep() {
  const resume = useResumeStore((s) => s.currentResume);
  const updateField = useResumeStore((s) => s.updateField);
  const [roleSkills, setRoleSkills] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const autoFetched = useRef(false);

  const role = resume?.selectedRole || '';
  const skills = resume?.skills || [];
  const aiSkills = resume?.aiGeneratedContent?.suggestedSkills || [];
  const aiIsReal = resume?.aiGeneratedContent?.suggestedSkillsProvider !== 'fallback';

  useEffect(() => {
    if (!role) { setRoleSkills([]); return; }
    aiAPI.getSkillsForRole(role)
      .then((res) => setRoleSkills(res.data.skills || []))
      .catch(() => setRoleSkills([]));
  }, [role]);

  const fromProjects = (resume?.projects || [])
    .flatMap((p) => String(p.techStack || '').split(/[,/|]/))
    .map((s) => s.trim())
    .filter(Boolean);

  const fetchAISuggestions = async ({ silent = false } = {}) => {
    const r = useResumeStore.getState().currentResume;
    if (!r) return;
    setAiLoading(true);
    try {
      const res = await aiAPI.suggestSkills({
        role: r.selectedRole,
        skills: r.skills,
        projects: r.projects,
        experience: r.experience,
      });
      const suggested = res.data.skills || [];
      const latest = useResumeStore.getState().currentResume;
      updateField('aiGeneratedContent', {
        ...(latest?.aiGeneratedContent || {}),
        suggestedSkills: suggested,
        suggestedSkillsProvider: res.data.provider || 'fallback',
      });
      if (!silent) {
        if (res.data.provider === 'fallback') toast('AI is busy right now — showing standard suggestions instead. Try again in a minute.');
        else toast.success(suggested.length ? `${suggested.length} skill suggestions ready — tap to add` : 'No new skills to suggest right now');
      }
    } catch (err) {
      if (!silent) toast.error(err.response?.data?.error || 'Could not get AI suggestions');
    }
    setAiLoading(false);
  };

  // Fetch AI suggestions automatically the first time, if there's something to go on
  useEffect(() => {
    if (autoFetched.current || aiSkills.length) return;
    if (role || (resume?.projects || []).length || (resume?.experience || []).length) {
      autoFetched.current = true;
      fetchAISuggestions({ silent: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-5">
      <SkillsEditor
        skills={skills}
        onChange={(data) => updateField('skills', data)}
        suggestionGroups={dedupeGroups([
          { label: 'Used in your projects', items: fromProjects },
          aiIsReal
            ? { label: 'AI suggestions for you', items: aiSkills, accent: 'ai' }
            : { label: 'Suggested for you', items: aiSkills },
          { label: role ? `Common for ${role}` : 'Common skills', items: roleSkills },
        ])}
      />

      <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-primary-50/60 border border-primary-100">
        <p className="text-xs text-surface-600">
          {role
            ? 'AI looks at your target role, projects and experience to suggest skills you might have missed.'
            : 'Tip: pick a Target Role in step 1 to get role-specific suggestions.'}
        </p>
        <button
          type="button"
          onClick={() => fetchAISuggestions()}
          disabled={aiLoading}
          className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-gradient-to-r from-primary-500 to-accent-500 text-white disabled:opacity-60"
        >
          {aiLoading ? <Spinner className="h-3.5 w-3.5" /> : <HiOutlineSparkles />}
          {aiLoading ? 'Finding skills…' : aiSkills.length ? 'Refresh AI suggestions' : 'Suggest skills with AI'}
        </button>
      </div>
    </div>
  );
}
