import { computeATSScore } from './shared/atsScore.js';
import { normalizeResume } from './shared/resumeData.js';
import { getSkillsForRole } from './jobRoles.js';

// ATS score computed on the server from the resume's own content — the same
// engine and inputs the editor's ATS panel uses, but never trusted from the client.
export function serverAtsScore(resume) {
  if (!resume) return null;
  try {
    const r = normalizeResume(resume);
    return computeATSScore(r, getSkillsForRole(r.selectedRole)).score;
  } catch {
    return null;
  }
}
