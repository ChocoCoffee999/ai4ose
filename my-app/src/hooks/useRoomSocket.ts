import { useEffect } from 'react';
import { socket } from '@/socket/WebSocketService';
import type { ServerPacket, ClientPacket } from '@/socket/types';

export const useRoomSocket = (
  roomId: string | undefined,
  onServerPacket: (pkt: ServerPacket) => void
) => {
  useEffect(() => {
    socket.connect(import.meta.env.VITE_SIG_WS_URL);

    const off = socket.addListener(onServerPacket);

    if (roomId) {
      const join: ClientPacket = { type: 'ROOM_JOIN', data: { roomId } };
      socket.send(join);
    }

    // ───── 정리 함수 ─────
    return () => {
      off();       // off() 의 boolean 반환값을 무시 → 정리 함수는 void
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, onServerPacket]);
};
