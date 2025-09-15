import React from 'react';
// import { AuthProvider } from '../context/AuthContext';
import { WebSocketProvider } from '@/context/websocket/WebSocketProvider';
import { LiveKitProvider } from '@/components/LiveKitContext';
import { BrowserRouter } from 'react-router-dom';
import App from '../App';
import { useAuth } from '@/context/auth/useAuth';

const Providers: React.FC = () => {
  const { user } = useAuth();
  const userId = user?.userId ?? null;
  return (
    <WebSocketProvider userId={userId}>
      <BrowserRouter>
        <LiveKitProvider>
          <App />
        </LiveKitProvider>
      </BrowserRouter>
    </WebSocketProvider>
  );
};

// AuthProvider는 main.tsx에서 감싸는 것이 더 안전
export default Providers;
