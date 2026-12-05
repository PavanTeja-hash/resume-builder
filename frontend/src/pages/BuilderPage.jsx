import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import useResumeStore from '../store/resumeStore';
import RoleSelector from '../components/builder/RoleSelector';
import PersonalInfoForm from '../components/builder/PersonalInfoForm';
import SectionEditor from '../components/builder/SectionEditor';
import SkillsEditor from '../components/builder/SkillsEditor';
import SkillsStep from '../components/builder/SkillsStep';
import FreeTextInput from '../components/builder/FreeTextInput';
import TemplatePicker from '../components/builder/TemplatePicker';
import ResumePreview from '../components/builder/ResumePreview';
import Spinner from '../components/ui/Spinner';
import { Skeleton, SkeletonPage } from '../components/ui/Skeleton';
import ATSScorePanel from '../components/builder/ATSScorePanel';
import TailorDialog from '../components/builder/TailorDialog';
import ShareDialog from '../components/builder/ShareDialog';
import NoExperienceCard from '../components/builder/NoExperienceCard';
import OnboardingTour from '../components/builder/OnboardingTour';
import { toList } from '../utils/resumeData';
import {
  HiOutlineChevronLeft, HiOutlineChevronRight, HiOutlineSave, HiOutlineEye, HiOutlineEyeOff,
  HiOutlineArrowLeft, HiOutlineSparkles, HiOutlineUser, HiOutlineAcademicCap, HiOutlineBriefcase,
  HiOutlineCode, HiOutlineBadgeCheck, HiOutlineStar, HiOutlineTemplate, HiOutlineLightningBolt,
  HiOutlineCheck, HiOutlineShare, HiOutlineDotsVertical, HiOutlineMail, HiOutlineChatAlt2,
} from 'react-icons/hi';

const steps = [
  { id: 'role', label: 'Target Role', icon: HiOutlineSparkles, desc: 'Select your target job role to get relevant skill suggestions' },
  { id: 'personal', label: 'Personal Info', icon: HiOutlineUser, desc: 'Your contact information and professional summary' },
  { id: 'education', label: 'Education', icon: HiOutlineAcademicCap, desc: 'Degree, diploma, 12th and 10th — most recent first' },
  { id: 'experience', label: 'Experience', icon: HiOutlineBriefcase, desc: 'Internships, part-time jobs and work experience' },
  { id: 'projects', label: 'Projects', icon: HiOutlineCode, desc: 'Showcase your personal and academic projects' },
  { id: 'skills', label: 'Skills', icon: HiOutlineStar, desc: 'Tap suggestions to add them, or type your own' },
  { id: 'extras', label: 'Certifications & More', icon: HiOutlineBadgeCheck, desc: 'Add certifications, achievements, languages, and hobbies' },
  { id: 'ai', label: 'AI Assist', icon: HiOutlineLightningBolt, desc: 'Describe yourself in plain words and let AI fill in the gaps' },
  { id: 'template', label: 'Template', icon: HiOutlineTemplate, desc: 'Choose how your resume will look' },
];

const LANGUAGE_SUGGESTIONS = ['English', 'Hindi', 'Telugu', 'Tamil', 'Kannada', 'Malayalam', 'Marathi', 'Bengali', 'Gujarati', 'Urdu', 'French', 'German'];
const HOBBY_SUGGESTIONS = ['Reading', 'Chess', 'Cricket', 'Badminton', 'Music', 'Photography', 'Traveling', 'Blogging', 'Open-source contribution', 'Volunteering', 'Painting', 'Fitness'];

export default function BuilderPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const currentResume = useResumeStore((s) => s.currentResume);
  const loading = useResumeStore((s) => s.loading);
  const dirty = useResumeStore((s) => s.dirty);
  const saving = useResumeStore((s) => s.saving);
  const { fetchResume, createResume, saveResume, updateField, updatePersonalInfo } = useResumeStore.getState();

  const [step, setStep] = useState(0);
  const [showPreview, setShowPreview] = useState(() => window.innerWidth >= 1280);
  // Below 1024px the preview opens as a full-screen overlay instead of a side panel
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
  const [loadError, setLoadError] = useState(false);
  const creating = useRef(false);
  const [tailorJd, setTailorJd] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const goToStep = (stepId) => { const i = steps.findIndex((s) => s.id === stepId); if (i >= 0) setStep(i); };

  // Load the resume, or create one immediately for /builder without an id
  useEffect(() => {
    setLoadError(false);
    if (id) {
      fetchResume(id).then((r) => { if (!r) setLoadError(true); });
    } else if (!creating.current) {
      creating.current = true;
      createResume({ title: 'Untitled Resume' }).then((r) => {
        if (r) navigate(`/builder/${r.id}`, { replace: true });
        else setLoadError(true);
      });
    }
  }, [id, fetchResume, createResume, navigate]);

  const handleSave = async ({ quiet = false } = {}) => {
    try {
      await saveResume();
      if (!quiet) toast.success('Resume saved!');
      return true;
    } catch {
      toast.error('Could not save — check your connection and try again');
      return false;
    }
  };

  // Autosave 2s after the last edit
  useEffect(() => {
    if (!dirty || !currentResume?.id) return undefined;
    const timer = setTimeout(() => { saveResume().catch(() => {}); }, 2000);
    return () => clearTimeout(timer);
  }, [currentResume, dirty, saveResume]);

  // Warn before leaving with unsaved edits
  useEffect(() => {
    const handler = (e) => {
      if (useResumeStore.getState().dirty) { e.preventDefault(); e.returnValue = ''; }
    };
    window.addEventListener('beforeunload', handler);
    return () => {
      window.removeEventListener('beforeunload', handler);
      // Leaving the builder inside the app: flush pending edits
      if (useResumeStore.getState().dirty) useResumeStore.getState().saveResume().catch(() => {});
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e) => setWide(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Save pending edits before the PDF is made, so the draft matches the download
  const saveBeforeDownload = async () => {
    if (!useResumeStore.getState().dirty) return;
    try {
      await saveResume();
    } catch {
      throw new Error('Could not save your latest changes — check your connection and try again.');
    }
  };

  // After a clean download, go back to the drafts list
  const handleDownloaded = () => navigate('/dashboard');

  const handleFinish = async () => {
    if (await handleSave({ quiet: true })) {
      toast.success('Resume saved! Download it anytime from the preview.');
      setShowPreview(true);
    }
  };

  const renderStepContent = () => {
    if (!currentResume) return null;
    switch (steps[step].id) {
      case 'role':
        return (
          <RoleSelector
            selectedRole={currentResume.selectedRole}
            skills={currentResume.skills}
            onRoleChange={(role) => updateField('selectedRole', role)}
            onSkillsChange={(skills) => updateField('skills', skills)}
          />
        );
      case 'personal':
        return (
          <PersonalInfoForm
            data={currentResume.personalInfo}
            summary={currentResume.summary || ''}
            onChange={(data) => updatePersonalInfo(data)}
            onSummaryChange={(summary) => updateField('summary', summary)}
          />
        );
      case 'education':
      case 'experience':
      case 'projects':
        return (
          <>
            {steps[step].id === 'experience' && !(currentResume.experience || []).length && <NoExperienceCard onGoTo={goToStep} />}
            <SectionEditor
              section={steps[step].id}
              data={currentResume[steps[step].id]}
              onChange={(data) => updateField(steps[step].id, data)}
            />
          </>
        );
      case 'skills':
        return <SkillsStep />;
      case 'extras':
        return (
          <div className="space-y-8">
            <SectionEditor section="certifications" data={currentResume.certifications} onChange={(data) => updateField('certifications', data)} />
            <SectionEditor section="achievements" data={currentResume.achievements} onChange={(data) => updateField('achievements', data)} />
            <SkillsEditor
              label="Languages"
              placeholder="Type a language (e.g. English (Fluent)) and press Enter..."
              emptyText="No languages added yet"
              skills={currentResume.languages || []}
              onChange={(data) => updateField('languages', data)}
              suggestionGroups={[{ label: 'Common languages', items: LANGUAGE_SUGGESTIONS }]}
            />
            <SkillsEditor
              label="Hobbies & Interests"
              placeholder="Type a hobby and press Enter..."
              emptyText="No hobbies added yet"
              skills={toList(currentResume.hobbies)}
              onChange={(data) => updateField('hobbies', data.join(', '))}
              suggestionGroups={[{ label: 'Popular choices', items: HOBBY_SUGGESTIONS }]}
            />
          </div>
        );
      case 'ai':
        return <FreeTextInput />;
      case 'template':
        return (
          <TemplatePicker
            selectedTemplate={currentResume.templateId || 'classic-latex'}
            onSelect={(templateId) => updateField('templateId', templateId)}
          />
        );
      default:
        return null;
    }
  };

  if (loadError) {
    return (
      <div className="min-h-screen bg-surface-50 flex flex-col items-center justify-center gap-3 text-center px-6">
        <p className="text-surface-700 font-semibold">We couldn't open this resume.</p>
        <p className="text-sm text-surface-500">It may have been deleted, or the server is unreachable.</p>
        <Link to="/dashboard" className="text-sm font-medium text-primary-600">Back to dashboard</Link>
      </div>
    );
  }

  if (!currentResume || (loading && !currentResume)) {
    return (
      <SkeletonPage label="Loading your resume…">
        <div className="h-screen bg-surface-50 flex flex-col">
          <div className="h-14 bg-white border-b border-surface-200 px-4 flex items-center gap-3">
            <Skeleton className="h-8 w-8" /><Skeleton className="h-4 w-40" /><div className="flex-1" /><Skeleton className="h-8 w-24" />
          </div>
          <div className="h-12 bg-white border-b border-surface-200 px-4 flex items-center gap-2">
            {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-6 w-16" />)}
          </div>
          <div className="flex-1 flex">
            <div className="flex-1 p-6"><div className="max-w-2xl mx-auto space-y-4">
              <Skeleton className="h-6 w-48" /><Skeleton className="h-4 w-72" />
              <Skeleton className="h-28 w-full" /><Skeleton className="h-28 w-full" />
            </div></div>
            <div className="hidden lg:block w-[40%] max-w-[760px] p-4 bg-surface-100"><Skeleton className="h-full w-full" /></div>
          </div>
        </div>
      </SkeletonPage>
    );
  }

  const saveLabel = saving ? 'Saving…' : dirty ? 'Unsaved changes' : 'All changes saved';

  return (
    <div className="h-screen bg-surface-50 flex flex-col">
      {/* Top bar */}
      <nav className="bg-white border-b border-surface-200 z-30 shrink-0">
        <div className="max-w-[1600px] mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Link to="/dashboard" aria-label="Back to dashboard" className="p-2 rounded-lg hover:bg-surface-100 text-surface-500 transition-colors">
              <HiOutlineArrowLeft />
            </Link>
            <input
              type="text"
              value={currentResume.title || ''}
              onChange={(e) => updateField('title', e.target.value)}
              aria-label="Resume title"
              className="text-sm font-semibold text-surface-900 bg-transparent border-none outline-none focus:bg-surface-50 px-2 py-1 rounded-lg transition-colors w-24 min-[400px]:w-36 sm:w-56"
              placeholder="Resume title..."
            />
            <span className={`hidden md:flex items-center gap-1 text-xs ${dirty ? 'text-amber-600' : 'text-surface-400'}`} aria-live="polite">
              {saving ? <Spinner className="h-3 w-3" /> : !dirty && <HiOutlineCheck />}
              {saveLabel}
            </span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              data-tour={showPreview && wide ? undefined : 'preview'}
              aria-pressed={showPreview}
              onClick={() => setShowPreview(!showPreview)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                showPreview ? 'bg-primary-100 text-primary-700' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
              }`}
            >
              {showPreview ? <HiOutlineEyeOff /> : <HiOutlineEye />}
              <span className="hidden sm:inline">{showPreview ? 'Hide' : 'Show'} Preview</span>
              <span className="sr-only sm:hidden">{showPreview ? 'Hide' : 'Show'} preview</span>
            </button>
            {/* More tools */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen(!menuOpen)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-sm font-medium bg-surface-100 text-surface-600 hover:bg-surface-200"
              >
                <HiOutlineDotsVertical /><span className="hidden md:inline">Tools</span><span className="sr-only md:hidden">More tools</span>
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} aria-hidden="true" />
                  <div role="menu" className="absolute right-0 top-10 z-50 w-60 bg-white rounded-xl shadow-xl border border-surface-200 py-1" onKeyDown={(e) => { if (e.key === 'Escape') setMenuOpen(false); }}>
                    <button role="menuitem" type="button" autoFocus onClick={() => { setMenuOpen(false); setShareOpen(true); }} className="w-full px-3 py-2.5 text-left text-sm hover:bg-surface-50 flex items-center gap-2.5 text-surface-700">
                      <HiOutlineShare className="text-primary-500" /> Share link &amp; WhatsApp
                    </button>
                    <Link role="menuitem" to={`/cover-letter/${currentResume.id}`} onClick={() => setMenuOpen(false)} className="w-full px-3 py-2.5 text-left text-sm hover:bg-surface-50 flex items-center gap-2.5 text-surface-700">
                      <HiOutlineMail className="text-primary-500" /> Write a cover letter
                    </Link>
                    <Link role="menuitem" to={`/interview/${currentResume.id}`} onClick={() => setMenuOpen(false)} className="w-full px-3 py-2.5 text-left text-sm hover:bg-surface-50 flex items-center gap-2.5 text-surface-700">
                      <HiOutlineChatAlt2 className="text-primary-500" /> Interview prep
                    </Link>
                  </div>
                </>
              )}
            </div>
            <motion.button
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={() => handleSave()}
              disabled={saving}
              data-tour="save"
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium bg-primary-500 text-white hover:bg-primary-600 transition-colors shadow-md shadow-primary-500/20 disabled:opacity-50"
            >
              {saving ? <Spinner /> : <HiOutlineSave />}
              Save
            </motion.button>
          </div>
        </div>
      </nav>

      <div className="flex-1 flex min-h-0">
        {/* Left: Steps + Form */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Step indicators */}
          <div className="bg-white border-b border-surface-200 overflow-x-auto shrink-0" data-tour="steps">
            <div className="flex px-4 py-2 gap-1 min-w-max">
              {steps.map((s, i) => {
                const Icon = s.icon;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStep(i)}
                    aria-current={i === step ? 'step' : undefined}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                      i === step ? 'bg-primary-100 text-primary-700' : i < step ? 'text-primary-500 hover:bg-surface-50' : 'text-surface-400 hover:bg-surface-50'
                    }`}
                  >
                    <Icon className="text-sm" />
                    <span className={showPreview ? 'hidden 2xl:inline' : 'hidden md:inline'}>{s.label}</span>
                    <span className={showPreview ? '2xl:hidden' : 'md:hidden'}>{i + 1}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Form content */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6" data-tour="form">
            <div className="max-w-2xl mx-auto">
              {!wide && (
                <div className="mb-5">
                  <ATSScorePanel resume={currentResume} compact onTailor={setTailorJd} />
                </div>
              )}
              <AnimatePresence mode="wait">
                <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>
                  <h2 className="text-lg font-bold text-surface-900 mb-1">{steps[step].label}</h2>
                  <p className="text-sm text-surface-400 mb-6">{steps[step].desc}</p>
                  {renderStepContent()}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Nav buttons */}
          <div className="bg-white border-t border-surface-200 px-3 sm:px-6 py-3 flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setStep(Math.max(0, step - 1))}
              disabled={step === 0}
              className="flex items-center gap-1 px-4 py-2 rounded-xl text-sm font-medium text-surface-600 hover:bg-surface-100 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <HiOutlineChevronLeft /> Back
            </button>
            <div className="flex items-center gap-1">
              {steps.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Go to ${s.label}`}
                  className={`w-2 h-2 rounded-full transition-colors ${i === step ? 'bg-primary-500' : i < step ? 'bg-primary-200' : 'bg-surface-200'}`}
                  onClick={() => setStep(i)}
                />
              ))}
            </div>
            {step < steps.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="flex items-center gap-1 px-4 py-2 rounded-xl text-sm font-medium bg-primary-500 text-white hover:bg-primary-600 transition-colors shadow-md shadow-primary-500/20"
              >
                Next <HiOutlineChevronRight />
              </button>
            ) : (
              <motion.button
                whileTap={{ scale: 0.95 }}
                type="button"
                onClick={handleFinish}
                className="flex items-center gap-1.5 px-5 py-2 rounded-xl text-sm font-medium bg-gradient-to-r from-primary-500 to-accent-500 text-white shadow-lg shadow-primary-500/25"
              >
                <HiOutlineSave /> Save & Finish
              </motion.button>
            )}
          </div>
        </div>

        {/* Right: Preview panel */}
        <AnimatePresence>
          {showPreview && (wide ? (
            <motion.div
              key="preview-panel"
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 'min(50%, 760px)', opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="border-l border-surface-200 bg-surface-100 overflow-hidden shrink-0"
            >
              <div className="h-full p-4 overflow-hidden flex flex-col gap-3" data-tour="preview">
                <div className="shrink-0 max-h-[38%] overflow-y-auto rounded-2xl">
                  <ATSScorePanel resume={currentResume} onTailor={setTailorJd} />
                </div>
                <div className="flex-1 min-h-0">
                  <ResumePreview resumeData={currentResume} beforeDownload={saveBeforeDownload} onDownloaded={handleDownloaded} />
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="preview-overlay"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="fixed inset-x-0 bottom-0 top-14 z-40 bg-surface-100 p-3 overflow-hidden"
              role="dialog"
              aria-label="Resume preview"
            >
              <ResumePreview
                resumeData={currentResume}
                beforeDownload={saveBeforeDownload}
                onDownloaded={handleDownloaded}
                onClose={() => setShowPreview(false)}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <TailorDialog open={tailorJd !== null} jd={tailorJd || ''} onClose={() => setTailorJd(null)} />
      <ShareDialog open={shareOpen} onClose={() => setShareOpen(false)} />
      <OnboardingTour />
    </div>
  );
}
