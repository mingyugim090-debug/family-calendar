import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface Profile {
  id: string;
  family_id: string;
  display_name: string;
  color: string;
  role: string;
  birthday?: string; // YYYY-MM-DD 또는 MM-DD 형식
  birthday_type?: 'solar' | 'lunar'; // 양력/음력
}

interface Family {
  id: string;
  name: string;
  invite_code: string;
}

interface AuthState {
  profile: Profile | null;
  family: Family | null;
  isLoggedIn: boolean;
  login: (profile: Profile, family: Family) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      profile: null,
      family: null,
      isLoggedIn: false,
      login: (profile, family) =>
        set({ profile, family, isLoggedIn: true }),
      logout: () =>
        set({ profile: null, family: null, isLoggedIn: false }),
    }),
    {
      name: 'family-auth',
    }
  )
);
