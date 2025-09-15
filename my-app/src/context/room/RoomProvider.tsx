import React, { useState, type ReactNode, useContext } from 'react';
import type { JoinRoomInfo } from '@/types/room';

export interface RoomContextType {
  roomInfo: JoinRoomInfo | null;
  setRoomInfo: React.Dispatch<React.SetStateAction<JoinRoomInfo | null>>;
}

export const RoomContext = React.createContext<RoomContextType | undefined>(undefined);

export const useRoom = () => {
  const context = useContext(RoomContext);
  if (context === undefined) {
    throw new Error('useRoom must be used within a RoomProvider');
  }
  return context;
};

export const RoomProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [roomInfo, setRoomInfo] = useState<JoinRoomInfo | null>(null);

  return (
    <RoomContext.Provider value={{ roomInfo, setRoomInfo }}>
      {children}
    </RoomContext.Provider>
  );
};
