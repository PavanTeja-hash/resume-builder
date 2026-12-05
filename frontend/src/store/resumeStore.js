import { create } from 'zustand';
import { resumeAPI, aiAPI } from '../services/api';
import { normalizeResume, emptyResume, mergeAIContent } from '../utils/resumeData';
import { computeATSScore } from '../utils/atsScore';
import { loadRoleSkills } from '../utils/roleSkills';

const SERVER_FIELDS = [
  'title', 'templateId', 'isComplete', 'personalInfo', 'education', 'experience',
  'projects', 'selectedRole', 'skills', 'certifications', 'achievements',
  'languages', 'hobbies', 'freeText', 'aiGeneratedContent', 'summary', 'sectionOrder',
  'atsScore', 'coverLetter',
];

const pickServerFields = (resume) =>
  Object.fromEntries(SERVER_FIELDS.filter((f) => resume[f] !== undefined).map((f) => [f, resume[f]]));

const useResumeStore = create((set, get) => ({
  resumes: [],
  currentResume: null,
  loading: false,
  saving: false,
  dirty: false,
  lastSavedAt: null,
  aiLoading: false,
  error: null,

  // Fetch all resumes
  fetchResumes: async () => {
    set({ loading: true });
    try {
      const res = await resumeAPI.list();
      set({ resumes: res.data.resumes, loading: false });
    } catch {
      set({ error: 'Failed to fetch resumes', loading: false });
    }
  },

  // Fetch a single resume
  fetchResume: async (id) => {
    set({ loading: true, currentResume: null, dirty: false, error: null });
    try {
      const res = await resumeAPI.get(id);
      const resume = normalizeResume(res.data.resume);
      set({ currentResume: resume, loading: false, lastSavedAt: new Date(resume.updatedAt || Date.now()) });
      return resume;
    } catch {
      set({ error: 'Failed to fetch resume', loading: false });
      return null;
    }
  },

  // Create new resume (optionally with full content)
  createResume: async (data = {}) => {
    try {
      const res = await resumeAPI.create({ title: data.title, templateId: data.templateId });
      let resume = res.data.resume;
      const content = pickServerFields(data);
      delete content.title;
      delete content.templateId;
      if (Object.keys(content).length) {
        const saved = await resumeAPI.update(resume.id, content);
        resume = saved.data.resume;
      }
      set((state) => ({ resumes: [resume, ...state.resumes] }));
      return resume;
    } catch {
      set({ error: 'Failed to create resume' });
      return null;
    }
  },

  // Update a top-level field of the current resume
  updateField: (field, value) => {
    set((state) => (state.currentResume
      ? { currentResume: { ...state.currentResume, [field]: value }, dirty: true }
      : {}));
  },

  // Update nested personal info — accepts full object or (field, value) pair
  updatePersonalInfo: (fieldOrObj, value) => {
    set((state) => {
      if (!state.currentResume) return {};
      const updated = typeof fieldOrObj === 'object'
        ? { ...state.currentResume.personalInfo, ...fieldOrObj }
        : { ...state.currentResume.personalInfo, [fieldOrObj]: value };
      return { currentResume: { ...state.currentResume, personalInfo: updated }, dirty: true };
    });
  },

  // Save current resume to server. Throws on failure so callers can report it.
  saveResume: async () => {
    const { currentResume } = get();
    if (!currentResume?.id) return false;
    const snapshot = currentResume;
    set({ saving: true });
    try {
      // Store the ATS score with the resume so the dashboard and placement cell see it
      const roleSkills = await loadRoleSkills(snapshot.selectedRole);
      const atsScore = computeATSScore(snapshot, roleSkills).score;
      await resumeAPI.update(snapshot.id, { ...pickServerFields(snapshot), atsScore });
      // Only clear "dirty" if nothing changed while the request was in flight
      set((state) => ({ saving: false, dirty: state.currentResume !== snapshot, lastSavedAt: new Date(), error: null }));
      return true;
    } catch (err) {
      set({ saving: false, error: 'Failed to save' });
      throw err;
    }
  },

  // Delete resume
  deleteResume: async (id) => {
    try {
      await resumeAPI.delete(id);
      set((state) => ({
        resumes: state.resumes.filter((r) => r.id !== id),
        currentResume: state.currentResume?.id === id ? null : state.currentResume,
      }));
    } catch {
      set({ error: 'Failed to delete' });
    }
  },

  // Duplicate resume
  duplicateResume: async (id) => {
    try {
      const res = await resumeAPI.duplicate(id);
      set((state) => ({ resumes: [res.data.resume, ...state.resumes] }));
      return res.data.resume;
    } catch {
      set({ error: 'Failed to duplicate' });
      return null;
    }
  },

  // AI: generate content from free text and MERGE it into the resume.
  // Returns { changes, alternativeSummary, suggestions, provider }.
  generateAIContent: async (freeText) => {
    const resume = get().currentResume;
    if (!resume) return null;
    set({ aiLoading: true });
    try {
      const res = await aiAPI.generate({
        freeText,
        selectedRole: resume.selectedRole || '',
        skills: resume.skills || [],
        existing: {
          experience: (resume.experience || []).map((e) => ({ company: e.company, role: e.role })),
          projects: (resume.projects || []).map((p) => ({ title: p.title })),
        },
      });
      const generated = res.data.generated || {};
      // Merge against the latest state in case the user edited while waiting
      const latest = get().currentResume || resume;
      const { next, changes, alternativeSummary } = mergeAIContent(latest, generated);
      set({
        currentResume: { ...next, freeText, aiGeneratedContent: generated },
        aiLoading: false,
        dirty: true,
      });
      return { changes, alternativeSummary, suggestions: generated.suggestions || '', provider: generated.provider };
    } catch (err) {
      set({ aiLoading: false, error: 'AI generation failed' });
      throw err;
    }
  },

  // AI: polish free text. kind: 'bullets' | 'summary' | 'short'
  enhanceBullet: async (text, kind = 'bullets') => {
    const res = await aiAPI.enhance(text, kind);
    return res.data.enhanced;
  },

  // Set current resume to a new blank one (not yet saved)
  setNewResume: () => set({ currentResume: emptyResume(), dirty: false }),

  setCurrentResume: (resume) => set({ currentResume: normalizeResume(resume) }),

  clearError: () => set({ error: null }),
}));

export default useResumeStore;
