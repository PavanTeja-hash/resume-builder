import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { aiAPI } from '../../services/api';
import { HiOutlineBriefcase, HiOutlineSparkles, HiOutlineCheck, HiOutlinePlus } from 'react-icons/hi';
import Spinner from '../ui/Spinner';

const getName = (r) => r.title || r.role || '';

export default function RoleSelector({ selectedRole, skills = [], onRoleChange, onSkillsChange }) {
  const [roles, setRoles] = useState([]);
  const [loadingRoles, setLoadingRoles] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    aiAPI.getJobRoles()
      .then((res) => setRoles(res.data.roles || []))
      .catch(() => setRoles([]))
      .finally(() => setLoadingRoles(false));
  }, []);

  const roleSkills = roles.find((r) => getName(r) === selectedRole)?.skills || [];
  const has = (skill) => skills.some((s) => s.toLowerCase() === skill.toLowerCase());

  const toggleSkill = (skill) => {
    onSkillsChange(has(skill)
      ? skills.filter((s) => s.toLowerCase() !== skill.toLowerCase())
      : [...skills, skill]);
  };

  const addAll = () => onSkillsChange([...skills, ...roleSkills.filter((s) => !has(s))]);

  const q = searchTerm.toLowerCase();
  const filteredRoles = roles.filter((r) =>
    getName(r).toLowerCase().includes(q) || (r.category || '').toLowerCase().includes(q)
  );

  const grouped = filteredRoles.reduce((acc, r) => {
    const cat = r.category || 'Other';
    (acc[cat] ||= []).push(r);
    return acc;
  }, {});

  const selectedCount = roleSkills.filter(has).length;

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="role-search" className="block text-sm font-semibold text-surface-700 mb-2">
          <HiOutlineBriefcase className="inline mr-1.5 text-primary-500" />
          Target Job Role
        </label>
        <input
          id="role-search"
          type="text"
          placeholder="Search roles..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl border border-surface-200 focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none text-sm mb-3"
        />
        {loadingRoles ? (
          <div className="flex justify-center py-8"><Spinner className="h-6 w-6 text-primary-500" /></div>
        ) : (
          <div className="max-h-56 overflow-y-auto space-y-3 pr-1">
            {Object.entries(grouped).map(([category, items]) => (
              <div key={category}>
                <p className="text-xs font-semibold text-surface-400 uppercase tracking-wider mb-1.5 px-1">{category}</p>
                <div className="flex flex-wrap gap-2">
                  {items.map((role) => {
                    const name = getName(role);
                    const active = selectedRole === name;
                    return (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onRoleChange(active ? '' : name)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                          active
                            ? 'bg-primary-500 text-white shadow-md shadow-primary-500/25'
                            : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
                        }`}
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            {Object.keys(grouped).length === 0 && (
              <p className="text-sm text-surface-400 text-center py-4">
                {roles.length ? 'No roles match your search' : 'Could not load roles. Is the server running?'}
              </p>
            )}
          </div>
        )}
      </div>

      <AnimatePresence>
        {selectedRole && roleSkills.length > 0 && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-semibold text-surface-700">
                <HiOutlineSparkles className="inline mr-1.5 text-primary-500" />
                Skills for {selectedRole}
                <span className="ml-2 text-xs font-normal text-surface-400">{selectedCount}/{roleSkills.length} added to your resume</span>
              </label>
              {selectedCount < roleSkills.length && (
                <button type="button" onClick={addAll} className="text-xs font-medium text-primary-600 hover:text-primary-700 flex items-center gap-1">
                  <HiOutlinePlus /> Add all
                </button>
              )}
            </div>
            <p className="text-xs text-surface-400 mb-3">Tap the skills you actually know. You can fine-tune them later in the Skills step.</p>
            <div className="flex flex-wrap gap-2">
              {roleSkills.map((skill) => {
                const isSelected = has(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => toggleSkill(skill)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-all ${
                      isSelected
                        ? 'bg-primary-100 text-primary-700 ring-1 ring-primary-300'
                        : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
                    }`}
                  >
                    {isSelected ? <HiOutlineCheck className="text-xs" /> : <HiOutlinePlus className="text-xs" />}
                    {skill}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
