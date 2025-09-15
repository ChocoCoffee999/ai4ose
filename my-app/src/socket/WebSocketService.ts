// src/socket/WebSocketService.ts
import { ClientPacket, ServerPacket } from './types';

type Listener = (pkt: ServerPacket) => void;

export class WebSocketService {
  private ws: WebSocket | null = null;
  private listeners: Set<Listener> = new Set();

  connect(url: string) {
    if (this.ws) return;
    this.ws = new WebSocket(url);

    this.ws.onmessage = (ev) => {
      const raw = JSON.parse(ev.data);
      // state | type 아무거나 오면 합쳐서 처리
      const pkt: ServerPacket = { ...raw, state: raw.state ?? raw.type };
      this.listeners.forEach((cb) => cb(pkt));
    };

    this.ws.onclose = () => {
      this.ws = null;
      // TODO: 재연결 로직(backoff) 넣기
    };
  }

  send(pkt: ClientPacket) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(pkt));
  }

  addListener(cb: Listener) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }
}

export const socket = new WebSocketService();
