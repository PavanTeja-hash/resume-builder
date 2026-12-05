import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { HiOutlineSparkles, HiOutlineReply, HiOutlineMicrophone, HiOutlineStop } from 'react-icons/hi';
import useResumeStore from '../../store/resumeStore';
import Spinner from './Spinner';

const MIN_CHARS = 10;
const getRecognition = () => (typeof window === 'undefined' ? null : window.SpeechRecognition || window.webkitSpeechRecognition || null);

// A textarea with a small "Polish with AI" button in its corner, plus a mic
// button for speaking instead of typing (hidden where the browser can't do it).
//   kind: 'bullets' (one point per line), 'summary' (paragraph) or 'short' (one line)
// While AI works the box pulses and is read-only; afterwards Undo restores the original.
export default function AIPolishTextarea({ id, value = '', onChange, kind = 'bullets', className = '', rows = 4, ...props }) {
  const enhanceBullet = useResumeStore((s) => s.enhanceBullet);
  const [working, setWorking] = useState(false);
  const [original, setOriginal] = useState(null);
  const [listening, setListening] = useState(false);
  const recRef = useRef(null);
  const valueRef = useRef(value);
  useEffect(() => { valueRef.current = value; }, [value]);
  const SpeechRecognition = getRecognition();

  // Stop listening when the field goes away
  useEffect(() => () => recRef.current?.abort?.(), []);

  const startVoice = () => {
    if (!SpeechRecognition) return;
    const rec = new SpeechRecognition();
    rec.lang = 'en-IN';
    rec.continuous = true;
    rec.interimResults = true;
    // Speech is appended to what's already there; bullets go on a new line
    const base = valueRef.current.replace(/\s+$/, '');
    const sep = !base ? '' : kind === 'bullets' ? '\n' : ' ';
    rec.onresult = (e) => {
      let text = '';
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
      text = text.trim();
      if (text) onChange(`${base}${sep}${text.charAt(0).toUpperCase()}${text.slice(1)}`);
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast.error('Allow microphone access in your browser to use voice typing');
      else if (e.error !== 'aborted' && e.error !== 'no-speech') toast.error('Voice typing stopped — try again');
    };
    rec.onend = () => { setListening(false); recRef.current = null; };
    try {
      rec.start();
      recRef.current = rec;
      setOriginal(null);
      setListening(true);
    } catch {
      toast.error('Voice typing is not available right now');
    }
  };

  const stopVoice = () => recRef.current?.stop();

  const polish = async () => {
    if (listening) stopVoice();
    if (value.trim().length < MIN_CHARS) { toast.error(`Write at least ${MIN_CHARS} characters first, then polish`); return; }
    setWorking(true);
    try {
      const enhanced = await enhanceBullet(value, kind);
      if (enhanced && enhanced.trim() !== value.trim()) {
        setOriginal(value);
        onChange(enhanced);
        toast.success('Polished — tap Undo if you prefer your original');
      } else {
        toast('Already looks good — no changes made');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Polishing failed. Try again.');
    }
    setWorking(false);
  };

  const undo = () => { onChange(original); setOriginal(null); };

  return (
    <div className="relative">
      <textarea
        id={id}
        value={value}
        onChange={(e) => { setOriginal(null); onChange(e.target.value); }}
        readOnly={working}
        rows={rows}
        aria-busy={working}
        className={`${className} pb-10 ${working ? 'text-surface-400' : ''}`}
        {...props}
      />
      {working && <div className="pointer-events-none absolute inset-0 rounded-lg bg-primary-100/40 animate-pulse" aria-hidden="true" />}
      {listening && (
        <span className="absolute top-2 right-2 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-50 text-red-600 text-[11px] font-medium" aria-live="polite">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" /> Listening…
        </span>
      )}
      <div className="absolute bottom-2 right-2 flex gap-1.5">
        {original !== null && !working && (
          <button
            type="button"
            onClick={undo}
            className="flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-surface-100 text-surface-600 hover:bg-surface-200"
          >
            <HiOutlineReply /> Undo
          </button>
        )}
        {SpeechRecognition && (
          <button
            type="button"
            onClick={listening ? stopVoice : startVoice}
            disabled={working}
            aria-pressed={listening}
            aria-label={listening ? 'Stop voice typing' : 'Speak instead of typing'}
            title={listening ? 'Stop voice typing' : 'Speak instead of typing (English – India)'}
            data-voice-button
            className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors ${
              listening ? 'bg-red-500 text-white hover:bg-red-600' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
            }`}
          >
            {listening ? <HiOutlineStop /> : <HiOutlineMicrophone />}
            <span className="hidden sm:inline">{listening ? 'Stop' : 'Speak'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={polish}
          disabled={working}
          title="Rewrite this in polished resume language — your facts stay the same"
          className="flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-primary-50 text-primary-600 hover:bg-primary-100 transition-colors disabled:cursor-wait"
        >
          {working ? <Spinner className="h-3 w-3" /> : <HiOutlineSparkles />}
          {working ? 'Polishing…' : 'Polish with AI'}
        </button>
      </div>
    </div>
  );
}
