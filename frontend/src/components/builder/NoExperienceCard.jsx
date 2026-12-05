import toast from 'react-hot-toast';
import { HiOutlineLightBulb, HiOutlinePlus } from 'react-icons/hi';
import useResumeStore from '../../store/resumeStore';

// Shown when Experience is empty: most students have no internship yet, and
// that's fine — these count too. One tap adds a ready-to-fill entry.
const IDEAS = [
  {
    key: 'hackathon',
    label: 'Hackathon',
    desc: 'Built something in 24–48 hours? That is real project work.',
    to: 'projects',
    entry: { title: 'Hackathon project — ', techStack: '', link: '', description: 'Built … in 24 hours at … with a team of …\nPlaced … / presented to judges' },
  },
  {
    key: 'club',
    label: 'Club or fest role',
    desc: 'Coordinator, volunteer or member of a technical/cultural club.',
    to: 'achievements',
    entry: { title: 'Coordinator, … Club', date: '', description: 'Organised … for … students' },
  },
  {
    key: 'volunteer',
    label: 'Volunteering (NSS / NCC)',
    desc: 'Community work shows leadership and responsibility.',
    to: 'achievements',
    entry: { title: 'Volunteer, NSS', date: '', description: 'Led a … drive reaching … people' },
  },
  {
    key: 'course',
    label: 'Coursework / mini project',
    desc: 'Lab or semester projects count — describe what you built.',
    to: 'projects',
    entry: { title: 'Mini project — ', techStack: '', link: '', description: 'Built … using … as part of the … course' },
  },
];

export default function NoExperienceCard({ onGoTo }) {
  const updateField = useResumeStore((s) => s.updateField);

  const add = (idea) => {
    const r = useResumeStore.getState().currentResume;
    updateField(idea.to, [...(r[idea.to] || []), { ...idea.entry }]);
    toast.success(`Added to ${idea.to === 'projects' ? 'Projects' : 'Achievements'} — fill in the blanks (…)`);
    onGoTo?.(idea.to === 'projects' ? 'projects' : 'extras');
  };

  return (
    <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-4 mb-4" data-testid="no-experience-card">
      <p className="flex items-center gap-2 text-sm font-semibold text-amber-900">
        <HiOutlineLightBulb className="text-lg text-amber-500" /> No internship yet? That's completely normal.
      </p>
      <p className="text-xs text-amber-900/70 mt-1 mb-3">
        Recruiters hiring freshers look for proof you can build and lead. These count — tap one to add it to your resume:
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {IDEAS.map((idea) => (
          <button
            key={idea.key}
            type="button"
            onClick={() => add(idea)}
            className="group text-left rounded-xl border border-amber-200/70 bg-white p-3 hover:border-amber-400 hover:shadow-sm transition-all"
          >
            <span className="flex items-center justify-between gap-2 text-sm font-medium text-surface-800">
              {idea.label}
              <span className="flex items-center gap-0.5 text-[11px] font-semibold text-amber-700 whitespace-nowrap">
                <HiOutlinePlus /> {idea.to === 'projects' ? 'Add as project' : 'Add as achievement'}
              </span>
            </span>
            <span className="block text-xs text-surface-500 mt-0.5">{idea.desc}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
