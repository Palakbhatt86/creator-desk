import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { AppShell } from '@/components/layout/AppShell';
import { LoginPage } from '@/pages/LoginPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { ContentStudioPage } from '@/pages/ContentStudioPage';
import { ScriptsPage } from '@/pages/ScriptsPage';
import { CalendarPage } from '@/pages/CalendarPage';
import { BrandsPage } from '@/pages/BrandsPage';
import { CollaborationsPage } from '@/pages/CollaborationsPage';
import { TasksRemindersPage } from '@/pages/TasksRemindersPage';
import { FinancePage } from '@/pages/FinancePage';
import { PrProductsPage } from '@/pages/PrProductsPage';
import { AiAssistantPage } from '@/pages/AiAssistantPage';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { MediaKitPage } from '@/pages/MediaKitPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { TeamPage } from '@/pages/TeamPage';
import { IntegrationsPage } from '@/pages/IntegrationsPage';
import { SocialAccountsPage } from '@/pages/SocialAccountsPage';
import { FileManagerPage } from '@/pages/FileManagerPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isDemoMode } = useAuthStore();
  if (!user && !isDemoMode) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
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
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
