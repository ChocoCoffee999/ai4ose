// hooks/useLobbySocket.ts
import { useEffect, useRef } from 'react';
// import type { WSRequestMessage } from '../types/wsRequestMessage';
// import type { WSResponseMessage } from '../types/wsResponseMessage';
import type { wsMessage } from '../types/wsMessage';
// export type WSMessage = WSRequestMessage | WSResponseMessage;

export function useLobbySocket({
  onMessage,
  onOpen,
  onClose,
}: {
  onMessage: (data: wsMessage) => void;
  onOpen?: () => void;
  onClose?: (event: CloseEvent) => void;
}) {
  const ws = useRef<WebSocket | null>(null);

  useEffect(() => {
    // const socket = new WebSocket('ws://192.168.31.14:9000/ws');
    const socket = new WebSocket(import.meta.env.VITE_SIG_WS_URL);
    // const socket = new WebSocket('ws://59.27.65.97:8081/ws');
    ws.current = socket;

    socket.onopen = () => onOpen && onOpen();
    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as wsMessage;
        onMessage(data);
      } catch {
      }
    };
    socket.onerror = () => {
    };
    socket.onclose = (event) => onClose && onClose(event);

    return () => {
      ws.current?.close(1000, '컴포넌트 언마운트');
      ws.current = null;
    };
  }, []);

  return ws;
}
