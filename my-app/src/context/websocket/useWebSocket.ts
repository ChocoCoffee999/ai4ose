import { useContext } from 'react';
import { WebSocketContext } from './WebSocketContext';

export function useWebSocket() {
  const ws = useContext(WebSocketContext);
  if (ws === undefined) throw new Error('useWebSocket must be used within a WebSocketProvider');
  return ws;
}