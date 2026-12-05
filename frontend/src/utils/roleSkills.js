import { aiAPI } from '../services/api';

// Cached role → skills lookups, so the stored ATS score uses exactly the same
// inputs as the ATS panel (which fetches the same endpoint).
const cache = new Map();

export function loadRoleSkills(role) {
  if (!role) return Promise.resolve([]);
  if (!cache.has(role)) {
    cache.set(role, aiAPI.getSkillsForRole(role).then((r) => r.data.skills || []).catch(() => {
      cache.delete(role);
      return [];
    }));
  }
  return cache.get(role);
}
