import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';
import Spinner from '../components/ui/Spinner';
import { HiOutlineMail, HiOutlineLockClosed, HiOutlineUser, HiOutlineEye, HiOutlineEyeOff } from 'react-icons/hi';

const inputCls = 'w-full pl-11 pr-4 py-3 rounded-xl border border-surface-200 bg-surface-50 focus:bg-white focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none transition-all text-sm';
const iconCls = 'absolute left-3.5 top-1/2 -translate-y-1/2 text-surface-400 text-lg pointer-events-none';

export default function SignupPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const { signup, loading } = useAuthStore();
  const navigate = useNavigate();
  const mismatch = confirm.length > 0 && confirm !== password;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirm) {
      toast.error('Passwords do not match.');
      return;
    }
    try {
      await signup({ fullName, email, password });
      toast.success('Account created! Let\'s build your resume.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="min-h-screen animated-gradient flex items-center justify-center px-4 py-8">
      <motion.div className="w-full max-w-md" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <Link to="/" className="flex items-center gap-2 justify-center mb-6">
          <div className="w-10 h-10 rounded-xl bg-primary-500 flex items-center justify-center shadow-lg shadow-primary-500/25">
            <span className="text-white font-bold text-lg">R</span>
          </div>
          <span className="font-bold text-2xl text-surface-900">ResumeAI</span>
        </Link>

        <div className="bg-white rounded-3xl shadow-xl p-6 sm:p-8 border border-surface-200/50">
          <h1 className="text-2xl font-bold text-surface-900 mb-1">Create your account</h1>
          <p className="text-surface-500 mb-6 text-sm">Build a job-ready resume in minutes.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="su-name" className="block text-sm font-medium text-surface-700 mb-1.5">Full name</label>
              <div className="relative">
                <HiOutlineUser className={iconCls} />
                <input id="su-name" type="text" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputCls} placeholder="Priya Sharma" required />
              </div>
            </div>
            <div>
              <label htmlFor="su-email" className="block text-sm font-medium text-surface-700 mb-1.5">Email</label>
              <div className="relative">
                <HiOutlineMail className={iconCls} />
                <input id="su-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="you@example.com" required />
              </div>
            </div>
            <div>
              <label htmlFor="su-pw" className="block text-sm font-medium text-surface-700 mb-1.5">Password</label>
              <div className="relative">
                <HiOutlineLockClosed className={iconCls} />
                <input id="su-pw" type={showPw ? 'text' : 'password'} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)}
                  className={`${inputCls} pr-11`} placeholder="Min 6 characters" required minLength={6} />
                <button type="button" onClick={() => setShowPw(!showPw)} aria-label={showPw ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-surface-400 hover:text-surface-600">
                  {showPw ? <HiOutlineEyeOff /> : <HiOutlineEye />}
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="su-pw2" className="block text-sm font-medium text-surface-700 mb-1.5">Confirm password</label>
              <div className="relative">
                <HiOutlineLockClosed className={iconCls} />
                <input id="su-pw2" type={showPw ? 'text' : 'password'} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
                  className={`${inputCls} ${mismatch ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : ''}`} placeholder="Type it again" required minLength={6}
                  aria-invalid={mismatch} aria-describedby={mismatch ? 'su-pw2-err' : undefined} />
              </div>
              {mismatch && <p id="su-pw2-err" className="text-xs text-red-600 mt-1.5">Passwords do not match.</p>}
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-3.5 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600 transition-all shadow-lg shadow-primary-500/25 disabled:opacity-50 flex items-center justify-center gap-2">
              {loading && <Spinner />} {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="text-center text-sm text-surface-500 mt-6">
            Already have an account? <Link to="/login" className="text-primary-600 font-semibold hover:text-primary-700">Sign in</Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
