import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const AdminApp = lazy(() => import('./admin/AdminApp.tsx'));
const isAdminRoute = window.location.pathname.startsWith('/admin');

createRoot(document.getElementById('root')!).render(
  isAdminRoute ? (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-surface-ground text-on-surface font-body text-sm">
          प्रशासक पॅनेल लोड होत आहे... (Loading Admin Panel...)
        </div>
      }
    >
      <AdminApp />
    </Suspense>
  ) : (
    <App />
  )
);
