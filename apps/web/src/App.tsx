import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { AppShell } from '@/components/layout/AppShell';
import { LoginPage } from '@/pages/LoginPage';

const DashboardPage = lazy(() =>
  import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const ContentStudioPage = lazy(() =>
  import('@/pages/ContentStudioPage').then((m) => ({
    default: m.ContentStudioPage,
  })),
);
const ScriptsPage = lazy(() =>
  import('@/pages/ScriptsPage').then((m) => ({ default: m.ScriptsPage })),
);
const CalendarPage = lazy(() =>
  import('@/pages/CalendarPage').then((m) => ({ default: m.CalendarPage })),
);
const BrandsPage = lazy(() =>
  import('@/pages/BrandsPage').then((m) => ({ default: m.BrandsPage })),
);
const CollaborationsPage = lazy(() =>
  import('@/pages/CollaborationsPage').then((m) => ({
    default: m.CollaborationsPage,
  })),
);
const TasksRemindersPage = lazy(() =>
  import('@/pages/TasksRemindersPage').then((m) => ({
    default: m.TasksRemindersPage,
  })),
);
const FinancePage = lazy(() =>
  import('@/pages/FinancePage').then((m) => ({ default: m.FinancePage })),
);
const PrProductsPage = lazy(() =>
  import('@/pages/PrProductsPage').then((m) => ({ default: m.PrProductsPage })),
);
const AiAssistantPage = lazy(() =>
  import('@/pages/AiAssistantPage').then((m) => ({
    default: m.AiAssistantPage,
  })),
);
const AnalyticsPage = lazy(() =>
  import('@/pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })),
);
const MediaKitPage = lazy(() =>
  import('@/pages/MediaKitPage').then((m) => ({ default: m.MediaKitPage })),
);
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const TeamPage = lazy(() =>
  import('@/pages/TeamPage').then((m) => ({ default: m.TeamPage })),
);
const IntegrationsPage = lazy(() =>
  import('@/pages/IntegrationsPage').then((m) => ({
    default: m.IntegrationsPage,
  })),
);
const SocialAccountsPage = lazy(() =>
  import('@/pages/SocialAccountsPage').then((m) => ({
    default: m.SocialAccountsPage,
  })),
);
const FileManagerPage = lazy(() =>
  import('@/pages/FileManagerPage').then((m) => ({
    default: m.FileManagerPage,
  })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 2 * 60_000,
      gcTime: 15 * 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function PageLoader() {
  return (
    <div className="flex min-h-[240px] items-center justify-center">
      <div className="flex items-center gap-2.5 text-xs font-medium text-slate-400">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-violet-600 border-t-transparent" />
        Loading...
      </div>
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuthStore();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="content" element={<ContentStudioPage />} />
              <Route path="scripts" element={<ScriptsPage />} />
              <Route
                path="notifications"
                element={<TasksRemindersPage defaultTab="reminders" />}
              />
              <Route path="social-accounts" element={<SocialAccountsPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="collaborations" element={<CollaborationsPage />} />
              <Route path="brands" element={<BrandsPage />} />
              <Route path="pr-products" element={<PrProductsPage />} />
              <Route
                path="finance"
                element={<FinancePage defaultTab="payments" />}
              />
              <Route
                path="invoices"
                element={<FinancePage defaultTab="invoices" />}
              />
              <Route
                path="tasks"
                element={<TasksRemindersPage defaultTab="tasks" />}
              />
              <Route path="ai-assistant" element={<AiAssistantPage />} />
              <Route path="files" element={<FileManagerPage />} />
              <Route path="media-kit" element={<MediaKitPage />} />
              <Route path="integrations" element={<IntegrationsPage />} />
              <Route path="team" element={<TeamPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
