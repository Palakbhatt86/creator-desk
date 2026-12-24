import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import {
  AuthUserDto,
  WorkspaceSummaryDto,
  WorkspaceType,
} from '@creator-desk/shared';
import { api } from '../lib/api';

const ACCESS_TOKEN_KEY = 'cd_access_token';
const REFRESH_TOKEN_KEY = 'cd_refresh_token';

async function saveItem(key: string, value: string) {
  if (Platform.OS === 'web') {
    window.localStorage?.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return window.localStorage?.getItem(key) ?? null;
  }
  return SecureStore.getItemAsync(key);
}

async function deleteItem(key: string) {
  if (Platform.OS === 'web') {
    window.localStorage?.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

interface AuthContextValue {
  user: AuthUserDto | null;
  accessToken: string | null;
  workspaces: WorkspaceSummaryDto[];
  activeWorkspace: WorkspaceSummaryDto | null;
  isLoading: boolean;
  isDemoMode: boolean;
  setActiveWorkspaceId: (id: string) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    workspaceName?: string;
    workspaceType?: WorkspaceType;
  }) => Promise<void>;
  enterDemoMode: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEMO_USER: AuthUserDto = {
  id: 'demo-user',
  name: 'Palak',
  email: 'palak@creatordesk.app',
  avatarUrl: null,
};

const DEMO_WORKSPACES: WorkspaceSummaryDto[] = [
  {
    id: 'demo-ws-creator',
    name: "Palak's Creator Desk",
    slug: 'palak-creator-desk',
    type: 'CREATOR',
    role: 'OWNER',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
  },
  {
    id: 'demo-ws-agency',
    name: 'Glow Talent Collective',
    slug: 'glow-talent-collective',
    type: 'AGENCY',
    role: 'ADMIN',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
  },
];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUserDto | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceSummaryDto[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function restore() {
      try {
        const storedToken = await getItem(ACCESS_TOKEN_KEY);
        if (!storedToken) return;
        const me = await api.me(storedToken);
        if (!mounted) return;
        setAccessToken(storedToken);
        setUser(me.user);
        setWorkspaces(me.workspaces);
        setActiveWorkspaceId(me.workspaces[0]?.id ?? null);
      } catch {
        await deleteItem(ACCESS_TOKEN_KEY);
        await deleteItem(REFRESH_TOKEN_KEY);
      } finally {
        if (mounted) setIsLoading(false);
      }
    }
    restore();
    return () => {
      mounted = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login({ email, password });
    await saveItem(ACCESS_TOKEN_KEY, res.accessToken);
    await saveItem(REFRESH_TOKEN_KEY, res.refreshToken);
    setIsDemoMode(false);
    setAccessToken(res.accessToken);
    setUser(res.user);
    setWorkspaces(res.workspaces);
    setActiveWorkspaceId(res.workspaces[0]?.id ?? null);
  }, []);

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      workspaceName?: string;
      workspaceType?: WorkspaceType;
    }) => {
      const res = await api.register(payload);
      await saveItem(ACCESS_TOKEN_KEY, res.accessToken);
      await saveItem(REFRESH_TOKEN_KEY, res.refreshToken);
      setIsDemoMode(false);
      setUser(res.user);
      setWorkspaces(res.workspaces);
      setActiveWorkspaceId(res.workspaces[0]?.id ?? null);
    },
    [],
  );

  const enterDemoMode = useCallback(() => {
    setIsDemoMode(true);
    setUser(DEMO_USER);
    setWorkspaces(DEMO_WORKSPACES);
    setActiveWorkspaceId(DEMO_WORKSPACES[0].id);
  }, []);

  const logout = useCallback(async () => {
    if (!isDemoMode) {
      const refreshToken = await getItem(REFRESH_TOKEN_KEY);
      if (refreshToken) {
        await api.logout(refreshToken).catch(() => {});
      }
      await deleteItem(ACCESS_TOKEN_KEY);
      await deleteItem(REFRESH_TOKEN_KEY);
    }
    setIsDemoMode(false);
    setAccessToken(null);
    setUser(null);
    setWorkspaces([]);
    setActiveWorkspaceId(null);
  }, [isDemoMode]);

  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0] ?? null,
    [workspaces, activeWorkspaceId],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      accessToken,
      workspaces,
      activeWorkspace,
      isLoading,
      isDemoMode,
      setActiveWorkspaceId,
      login,
      register,
      enterDemoMode,
      logout,
    }),
    [
      user,
      accessToken,
      workspaces,
      activeWorkspace,
      isLoading,
      isDemoMode,
      login,
      register,
      enterDemoMode,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
