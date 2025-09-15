import React from 'react';
import { createRoot } from 'react-dom/client';
import { AuthProvider } from '@/context/auth/AuthProvider';
import Providers from '@/context/Providers';
import { RoomProvider } from '@/context/room/RoomProvider';
import ClickSoundProvider from '@/features/ClickSoundProvider';

const root = createRoot(document.getElementById('root') as HTMLElement);

root.render(
  <React.StrictMode>
    <ClickSoundProvider>
      <AuthProvider>
        <RoomProvider>           {/* RoomProvider를 AuthProvider 안쪽에 감싸기 */}
          <Providers />          {/* 기존의 WebSocketProvider, Router 등 감싸는 컴포넌트 */}
        </RoomProvider>
      </AuthProvider>
    </ClickSoundProvider>
  </React.StrictMode>
);