import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
const App = React.lazy(() => import('../App'));
const Login = React.lazy(() => import('./pages/Login'));
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
import { useAuthStore } from './store/authStore';
import { I18nextProvider } from 'react-i18next';
import i18n from './i18n';
import { initPolicies } from './config/policies';

const StepWrapper = ({
  step,
}: {
  step:
    | 'UPLOAD'
    | 'COMPANY_DESC'
    | 'SECTOR_INTRO'
    | 'SECTOR_CHAR'
    | 'FUNCTION_CHAR'
    | 'HAZARD_IDENT'
    | 'HAZARD_CONTROLS'
    | 'WORKERS'
    | 'REVIEW'
    | 'REPORT';
}) => {
  return <App initialStep={step} />;
};

const RequireAuth = ({ children }: { children: React.ReactNode }) => {
  const token = useAuthStore((s) => s.token);
  const tenantId = useAuthStore((s) => s.tenantId);
  const location = useLocation();
  useEffect(() => {
    if (token) {
      initPolicies(token, tenantId || null);
    }
  }, [token, tenantId]);
  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
};

export default function AppRouter() {
  return (
    <BrowserRouter>
      <I18nextProvider i18n={i18n}>
        <React.Suspense fallback={<div className="min-h-screen flex items-center justify-center text-app-muted">Carregando...</div>}>
          <Routes>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<Login />} />
            <Route
              path="/dashboard"
              element={
                <RequireAuth>
                  <Dashboard />
                </RequireAuth>
              }
            />
            <Route
              path="/upload"
              element={
                <RequireAuth>
                  <StepWrapper step="UPLOAD" />
                </RequireAuth>
              }
            />
        <Route
          path="/company"
          element={
            <RequireAuth>
              <StepWrapper step="COMPANY_DESC" />
            </RequireAuth>
          }
        />
        <Route
          path="/sector-intro"
          element={
            <RequireAuth>
              <StepWrapper step="SECTOR_INTRO" />
            </RequireAuth>
          }
        />
        <Route
          path="/sector-char"
          element={
            <RequireAuth>
              <StepWrapper step="SECTOR_CHAR" />
            </RequireAuth>
          }
        />
        <Route
          path="/function-char"
          element={
            <RequireAuth>
              <StepWrapper step="FUNCTION_CHAR" />
            </RequireAuth>
          }
        />
        <Route
          path="/hazard-ident"
          element={
            <RequireAuth>
              <StepWrapper step="HAZARD_IDENT" />
            </RequireAuth>
          }
        />
        <Route
          path="/hazard-controls"
          element={
            <RequireAuth>
              <StepWrapper step="HAZARD_CONTROLS" />
            </RequireAuth>
          }
        />
        <Route
          path="/workers"
          element={
            <RequireAuth>
              <StepWrapper step="WORKERS" />
            </RequireAuth>
          }
        />
        <Route
          path="/review"
          element={
            <RequireAuth>
              <StepWrapper step="REVIEW" />
            </RequireAuth>
          }
        />
        <Route
          path="/report"
          element={
            <RequireAuth>
              <StepWrapper step="REPORT" />
            </RequireAuth>
          }
        />
            <Route path="*" element={<Navigate to="/upload" replace />} />
          </Routes>
        </React.Suspense>
      </I18nextProvider>
    </BrowserRouter>
  );
}
