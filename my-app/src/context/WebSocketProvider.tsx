// context/WebSocketProvider.tsx
import React, { useRef, useEffect } from 'react';
import { WebSocketContext } from './WebSocketContext';

interface Props {
  userId: number | null;
  children: React.ReactNode;
}

export const WebSocketProvider: React.FC<Props> = ({ userId, children }) => {
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    wsRef.current = new WebSocket(import.meta.env.VITE_SIG_WS_URL); // 승호
    // wsRef.current = new WebSocket('ws://192.168.31.250:8081/ws'); // 환태


    wsRef.current.onopen = () => {
      console.log('WebSocket 연결됨, onopen userId:', userId);
      if (userId !== null) {
        wsRef.current?.send(JSON.stringify({ type: 'LOGIN', data: { userId } }));
      }
    };

    wsRef.current.onerror = (err) => console.error('WebSocket 에러', err);
    wsRef.current.onclose = () => console.log('WebSocket 종료');

    return () => {
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [userId]);

  return (
    <WebSocketContext.Provider value={wsRef}>
      {children}
    </WebSocketContext.Provider>
  );
};
