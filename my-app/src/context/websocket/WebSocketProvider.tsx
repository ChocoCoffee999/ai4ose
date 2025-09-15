import React, { useRef, useEffect, useCallback, useState } from 'react';
import { WebSocketContext } from './WebSocketContext';

interface Props {
  userId: number | null;
  children: React.ReactNode;
}
// .env에 선언한 웹소켓 주소 사용
const WS_URL = import.meta.env.VITE_SIG_WS_URL;
// const WS_URL = 'ws://192.168.31.14:8081/ws'

export const WebSocketProvider: React.FC<Props> = ({ userId, children }) => {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const isUnloadingRef = useRef(false); // 👈 언로드 여부 플래그
  const [ws, setWs] = useState<WebSocket | null>(null);

  /** 안전하게 닫기 */
  const safeClose = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (wsRef.current && wsRef.current.readyState !== WebSocket.CLOSED) {
      try {
        wsRef.current.close(1001, 'Client closing'); // 👈 명시적 close code
      } catch (e) {
      }
    }
    wsRef.current = null;
    setWs(null);
  }, []);

  /** 연결 함수 */
  const connect = useCallback(() => {

    if (!WS_URL || userId == null) {
      return;
    }

    // 기존 연결 강제 종료
    if (wsRef.current) {
      try { wsRef.current.close(1000, 'Reconnecting'); } catch {}
      wsRef.current = null;
      setWs(null);
    }

    // 이미 연결 중이면 무시
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const socket = new WebSocket(WS_URL);
    wsRef.current = socket;
    setWs(socket);

    socket.onopen = () => {
      socket.send(JSON.stringify({ type: 'LOGIN', data: { userId } }));
      socket.send(JSON.stringify({ type: 'ROOM_LIST' }));
    };

    socket.onclose = () => {
      wsRef.current = null;
      setWs(null);

      // 언로드 중에는 재연결하지 않음
      if (!isUnloadingRef.current && userId != null) {
        reconnectTimerRef.current = window.setTimeout(() => {
          connect();
        }, 1000);
      }
    };

    socket.onerror = (e) => {
      // 에러는 보통 onclose로 이어짐
    };
  }, [userId]);

  // userId 변화/Provider 언마운트 시: cleanup + 연결
  useEffect(() => {
    isUnloadingRef.current = false; // 👈 일반 마운트/업데이트 시 초기화
    safeClose();
    if (userId != null) {
      connect();
    } else {
    }
    return () => {
      safeClose();
    };
  }, [userId, connect, safeClose]);

  // 탭 복귀/페이지 show 시 재연결
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'visible' && userId != null) {
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
          connect();
        }
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [connect, userId]);

  // 브라우저/탭 종료, 새로고침, 뒤로가기 등 페이지 언로드 시 소켓 종료
  useEffect(() => {
    const handleUnload = () => {
      isUnloadingRef.current = true;
      // 재연결 타이머 제거 후 소켓 종료
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (wsRef.current && wsRef.current.readyState !== WebSocket.CLOSED) {
        try {
          wsRef.current.close(1001, 'Page unloading'); // 1001: going away
        } catch {}
      }
    };

    // pagehide는 모바일 사파리 등에서 신뢰도가 높음, beforeunload도 함께 등록
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, []);

  return (
    <WebSocketContext.Provider value={ws}>
      {children}
    </WebSocketContext.Provider>
  );
};
