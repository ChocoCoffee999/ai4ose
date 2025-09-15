import { createContext } from 'react';
import type { AuthUser } from './types';

export type AuthContextType = {
  user: AuthUser | null;
  setUser: (user: AuthUser | null) => void;
};

export const AuthContext = createContext<AuthContextType | undefined>(undefined);