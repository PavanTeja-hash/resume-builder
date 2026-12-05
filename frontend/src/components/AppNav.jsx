import { NavLink, useNavigate } from 'react-router-dom';
import { HiOutlineLogout, HiOutlineDocumentText, HiOutlineBriefcase, HiOutlineChartBar } from 'react-icons/hi';
import useAuthStore from '../store/authStore';
import { BrandMark } from './ui/Brand';

// Top navigation for signed-in pages; links depend on the user's role.
export default function AppNav() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const isTpo = ['tpo', 'admin'].includes(user?.role);

  const links = isTpo
    ? [{ to: '/tpo', label: 'Placement cell', icon: HiOutlineChartBar }, { to: '/dashboard', label: 'Resumes', icon: HiOutlineDocumentText }]
    : [{ to: '/dashboard', label: 'My resumes', icon: HiOutlineDocumentText }, { to: '/drives', label: 'Drives', icon: HiOutlineBriefcase }];

  return (
    <nav className="bg-white/90 backdrop-blur border-b border-surface-200 sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <BrandMark to={isTpo ? '/tpo' : '/dashboard'} />
        <div className="flex items-center gap-1 sm:gap-2">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive ? 'bg-primary-50 text-primary-700' : 'text-surface-600 hover:bg-surface-100'
              }`}
            >
              <Icon className="text-base" />
              <span className="hidden sm:inline">{label}</span>
              <span className="sr-only sm:hidden">{label}</span>
            </NavLink>
          ))}
          <span className="hidden md:block text-sm text-surface-500 pl-2 max-w-[140px] truncate">
            Hi, <span className="font-semibold text-surface-800">{user?.fullName?.split(' ')[0]}</span>
          </span>
          <button
            type="button"
            onClick={() => { logout(); navigate('/'); }}
            className="p-2 rounded-lg hover:bg-surface-100 text-surface-500 hover:text-surface-700 transition-colors"
            aria-label="Log out"
            title="Log out"
          >
            <HiOutlineLogout className="text-xl" />
          </button>
        </div>
      </div>
    </nav>
  );
}
