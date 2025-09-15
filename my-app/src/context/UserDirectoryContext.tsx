// src/context/UserDirectoryContext.tsx
import React, { createContext, useContext, useMemo, useState } from 'react';

type UpsertItem = {
  userId: number;
  nickname?: string;
  profileImage?: string;
};

type Ctx = {
  nickById: Record<number, string>;
  profileById: Record<number, string>;
  upsertMany: (list: UpsertItem[]) => void;
};

const UserDirectoryContext = createContext<Ctx | null>(null);

export const UserDirectoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [nickById, setNickById] = useState<Record<number, string>>({});
  const [profileById, setProfileById] = useState<Record<number, string>>({});

  const upsertMany: Ctx['upsertMany'] = (list) => {
    if (!Array.isArray(list) || list.length === 0) return;

    setNickById((prev) => {
      const next = { ...prev };
      list.forEach((i) => {
        if (typeof i.userId === 'number' && i.nickname) {
          next[i.userId] = i.nickname;
        }
      });
      return next;
    });

    setProfileById((prev) => {
      const next = { ...prev };
      list.forEach((i) => {
        if (typeof i.userId === 'number' && i.profileImage) {
          next[i.userId] = i.profileImage!;
        }
      });
      return next;
    });
  };

  const value = useMemo(() => ({ nickById, profileById, upsertMany }), [nickById, profileById]);

  return <UserDirectoryContext.Provider value={value}>{children}</UserDirectoryContext.Provider>;
};

export const useUserDirectory = () => {
  const ctx = useContext(UserDirectoryContext);
  if (!ctx) throw new Error('useUserDirectory must be used inside <UserDirectoryProvider>');
  return ctx;
};
