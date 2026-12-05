import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import useAuthStore from './store/authStore';
import { BrandingStyle } from './components/ui/Brand';
import Spinner from './components/ui/Spinner';
import LandingPage from './pages/LandingPage';

// Everything except the landing page is code-split so the first visit stays light
const LoginPage = lazy(() => import('./pages/LoginPage'));
const SignupPage = lazy(() => import('./pages/SignupPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const BuilderPage = lazy(() => import('./pages/BuilderPage'));
const CoverLetterPage = lazy(() => import('./pages/CoverLetterPage'));
const InterviewPrepPage = lazy(() => import('./pages/InterviewPrepPage'));
const DrivesPage = lazy(() => import('./pages/DrivesPage'));
const TpoDashboardPage = lazy(() => import('./pages/TpoDashboardPage'));
const PublicResumePage = lazy(() => import('./pages/PublicResumePage'));

const isStaff = (user) => ['tpo', 'admin'].includes(user?.role);

function ProtectedRoute({ children }) {
  const token = useAuthStore((s) => s.token);
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function TpoRoute({ children }) {
  const { token, user } = useAuthStore();
  if (!token) return <Navigate to="/login" replace />;
  if (!isStaff(user)) return <Navigate to="/dashboard" replace />;
  return children;
}

function GuestRoute({ children }) {
  const { token, user } = useAuthStore();
  if (token) return <Navigate to={isStaff(user) ? '/tpo' : '/dashboard'} replace />;
  return children;
}

function PageFallback() {
  return (
    <div className="min-h-screen bg-surface-50 flex items-center justify-center" role="status" aria-label="Loading">
      <Spinner className="h-8 w-8 text-primary-500" />
    </div>
  );
}

function App() {
  return (
    <Router>
      <BrandingStyle />
      <Toaster
        position="top-center"
        gutter={8}
        containerStyle={{ top: 16 }}
        toastOptions={{
          duration: 3500,
          style: { background: '#1e293b', color: '#f1f5f9', borderRadius: '12px', fontSize: '14px', maxWidth: '92vw' },
          success: { iconTheme: { primary: '#10b981', secondary: '#f1f5f9' } },
          error: { duration: 5000, iconTheme: { primary: '#f87171', secondary: '#1e293b' } },
        }}
      />
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<GuestRoute><LandingPage /></GuestRoute>} />
          <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
          <Route path="/signup" element={<GuestRoute><SignupPage /></GuestRoute>} />
          <Route path="/r/:slug" element={<PublicResumePage />} />
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/builder/:id?" element={<ProtectedRoute><BuilderPage /></ProtectedRoute>} />
          <Route path="/cover-letter/:id" element={<ProtectedRoute><CoverLetterPage /></ProtectedRoute>} />
          <Route path="/interview/:id" element={<ProtectedRoute><InterviewPrepPage /></ProtectedRoute>} />
          <Route path="/drives" element={<ProtectedRoute><DrivesPage /></ProtectedRoute>} />
          <Route path="/tpo" element={<TpoRoute><TpoDashboardPage /></TpoRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Router>
  );
}

export default App;
