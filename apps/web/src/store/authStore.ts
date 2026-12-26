import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type WorkspaceType = 'CREATOR' | 'AGENCY';
export type WorkspaceRole =
  | 'OWNER'
  | 'ADMIN'
  | 'MANAGER'
  | 'EDITOR'
  | 'FINANCE'
  | 'VIEWER';

export interface UserInfo {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
}

export interface WorkspaceItem {
  id: string;
  name: string;
  slug: string;
  type: WorkspaceType;
  role: WorkspaceRole;
  currency: string;
  timezone: string;
}

interface AuthState {
  user: UserInfo | null;
  workspaces: WorkspaceItem[];
  activeWorkspaceId: string | null;
  accessToken: string | null;
  refreshToken: string | null;
  isDemoMode: boolean;
  setSession: (payload: {
    user: UserInfo;
    workspaces: WorkspaceItem[];
    accessToken: string;
    refreshToken: string;
  }) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  setWorkspaces: (workspaces: WorkspaceItem[]) => void;
  setActiveWorkspace: (workspaceId: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      workspaces: [],
      activeWorkspaceId: null,
      accessToken: null,
      refreshToken: null,
      isDemoMode: false,

      setSession: ({ user, workspaces, accessToken, refreshToken }) => {
        const currentActive = get().activeWorkspaceId;
        const validActive = workspaces.some((w) => w.id === currentActive)
          ? currentActive
          : workspaces[0]?.id ?? null;
        set({
          user,
          workspaces,
          activeWorkspaceId: validActive,
          accessToken,
          refreshToken,
          isDemoMode: false,
        });
      },

      setTokens: (accessToken, refreshToken) =>
        set({ accessToken, refreshToken }),

      setWorkspaces: (workspaces) => {
        const currentActive = get().activeWorkspaceId;
        const validActive = workspaces.some((w) => w.id === currentActive)
          ? currentActive
          : workspaces[0]?.id ?? null;
        set({ workspaces, activeWorkspaceId: validActive });
      },

      setActiveWorkspace: (workspaceId) =>
        set({ activeWorkspaceId: workspaceId }),

      logout: () =>
        set({
          user: null,
          workspaces: [],
          activeWorkspaceId: null,
          accessToken: null,
          refreshToken: null,
          isDemoMode: false,
        }),
    }),
    {
      name: 'creator-desk-auth-live-v3',
    },
  ),
);
