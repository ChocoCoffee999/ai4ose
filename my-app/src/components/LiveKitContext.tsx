// src/components/LiveKitContext.tsx
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  ReactNode,
} from 'react';
import {
  Room,
  LocalVideoTrack,
  LocalAudioTrack,
  DefaultReconnectPolicy,
  RoomEvent,
  createLocalAudioTrack,
  Track, // ✅ 추가: source 지정에 필요
} from 'livekit-client';
import { useParams } from 'react-router-dom';
import { useAuth } from '@/context/auth/useAuth';

const LIVEKIT_WS_URL = import.meta.env.VITE_LIVEKIT_WS_URL as string;
const TOKEN_ENDPOINT = import.meta.env.VITE_LIVEKIT_TOKEN_ENDPOINT as string;

interface LiveKitCtx {
  room: Room | null;
  localVideoTrack: LocalVideoTrack | null;
  localAudioTrack: LocalAudioTrack | null;
  leaveRoom: () => void;
  ensureCameraOn: () => Promise<void>;
  ensureMicOn: () => Promise<void>;
}
const Ctx = createContext<LiveKitCtx | null>(null);

// 미러 퍼블리시 리소스 정리용
let mirrorCleanup: (() => void) | null = null;

// 좌우반전(미러) 트랙 생성 & publish
async function publishMirroredCamera(room: Room) {
  // 1) 원본 카메라
  const rawStream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'user', width: 640, height: 480 },
    audio: false,
  });
  const rawTrack = rawStream.getVideoTracks()[0];

  // 2) 비디오 엘리먼트 + 캔버스
  const videoEl = document.createElement('video');
  videoEl.srcObject = new MediaStream([rawTrack]);
  videoEl.muted = true;
  await videoEl.play();

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 480;
  const ctx = canvas.getContext('2d')!;

  let rafId = 0;
  const draw = () => {
    ctx.save();
    ctx.scale(-1, 1); // 좌우반전
    ctx.drawImage(videoEl, -canvas.width, 0, canvas.width, canvas.height);
    ctx.restore();
    rafId = requestAnimationFrame(draw);
  };
  draw();

  // 3) 캔버스 스트림 → 트랙
  const mirroredStream = canvas.captureStream(30);
  const mirroredTrack = mirroredStream.getVideoTracks()[0];

  // 4) 미러 트랙 퍼블리시
  await room.localParticipant.publishTrack(mirroredTrack, {
    name: 'camera',
    source: Track.Source.Camera, // ✅ 핵심: 원격에서도 'camera'로 인식
  });

  // 5) 정리 함수 저장
  mirrorCleanup = () => {
    cancelAnimationFrame(rafId);
    videoEl.pause();
    videoEl.srcObject = null;

    try { mirroredTrack.stop(); } catch {}
    try { rawTrack.stop(); } catch {}

    rawStream.getTracks().forEach(t => { try { t.stop(); } catch {} });
    mirroredStream.getTracks().forEach(t => { try { t.stop(); } catch {} });
  };
}

export const LiveKitProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const userName = user?.nickname;
  const { roomId } = useParams<{ roomId: string }>();

  const roomRef = useRef<Room | null>(null);
  const [vTrack, setV] = useState<LocalVideoTrack | null>(null);
  const [aTrack, setA] = useState<LocalAudioTrack | null>(null);
  const connectingRef = useRef(false);

  // room의 현재 퍼블리케이션에서 로컬 트랙을 스냅샷 방식으로 동기화
  const syncLocalTracks = (room: Room | null = roomRef.current) => {
    if (!room) {
      setV(null);
      setA(null);
      return;
    }
    const camPub = Array.from(room.localParticipant.videoTracks.values())
      .find((p) => p.source === 'camera' || p.source === Track.Source.Camera); // ✅ enum도 허용
    const micPub = Array.from(room.localParticipant.audioTracks.values())[0];

    setV((camPub?.videoTrack as LocalVideoTrack) ?? null);
    setA((micPub?.audioTrack as LocalAudioTrack) ?? null);
  };

  useEffect(() => {
    if (!roomId) {
      return;
    }
    if (!userName) {
      return;
    }
    if (connectingRef.current || roomRef.current) {
      return;
    }
    if (!LIVEKIT_WS_URL || !TOKEN_ENDPOINT) {
      return;
    }

    let cancelled = false;
    let createdRoom: Room | null = null;
    let connectionState: string = 'disconnected';
    connectingRef.current = true;

    (async () => {
      try {
        const res = await fetch(TOKEN_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            roomName: roomId,
            participantName: userName ?? `guest-${crypto.randomUUID().slice(0, 8)}`,
          }),
        });
        if (!res.ok) throw new Error(`토큰 요청 실패: ${res.status}`);
        const { token } = await res.json();
        if (!token) throw new Error('토큰 없음');

        const room = new Room({
          reconnectPolicy: new DefaultReconnectPolicy(),
          adaptiveStream: true,
          dynacast: true,
        });
        createdRoom = room;

        // 이벤트: 상태/트랙 변경 시 스냅샷 동기화
        const onDisconnected = () => {
          if (roomRef.current === room) {
            roomRef.current = null;
            setV(null);
            setA(null);
          }
        };
        const onConnChange = (state: any) => { connectionState = state; };
        const onLocalPub = () => syncLocalTracks(room);
        const onLocalUnpub = () => syncLocalTracks(room);

        room.on(RoomEvent.Disconnected, onDisconnected);
        room.on(RoomEvent.ConnectionStateChanged, onConnChange);
        room.on(RoomEvent.LocalTrackPublished, onLocalPub);
        room.on(RoomEvent.LocalTrackUnpublished, onLocalUnpub);

        await room.connect(LIVEKIT_WS_URL, token);

        if (cancelled) {
          room.disconnect();
          return;
        }

        // 연결 완료 대기 (최대 5초)
        const start = Date.now();
        while (connectionState !== 'connected' && Date.now() - start < 5000) {
          await new Promise((r) => setTimeout(r, 100));
        }
        if (connectionState !== 'connected') throw new Error('WebRTC 연결 실패');

        // ✅ 카메라는 "항상 미러 트랙"으로 퍼블리시
        try {
          await publishMirroredCamera(room);
        } catch (e) {
        }

        // 마이크
        try {
          await room.localParticipant.setMicrophoneEnabled(true);
        } catch (e) {
          try {
            const at = await createLocalAudioTrack();
            await room.localParticipant.publishTrack(at);
          } catch (e2) {
          }
        }

        roomRef.current = room;
        syncLocalTracks(room);
      } catch (err) {
        roomRef.current = null;
        setV(null);
        setA(null);
      } finally {
        connectingRef.current = false;
      }
    })();

    return () => {
      // ⚠️ 개발 모드(StrictMode) 이중 마운트의 "가짜 언마운트"에선 연결을 끊지 않음
      if (import.meta.env.DEV) {
        return;
      }
      // 실제 언마운트/리렌더로 인한 정리
      if (mirrorCleanup) {
        try { mirrorCleanup(); } catch {}
        mirrorCleanup = null;
      }

      if (createdRoom) {
        createdRoom.disconnect();
      }
      if (roomRef.current && roomRef.current === createdRoom) {
        roomRef.current.disconnect();
        roomRef.current = null;
      }
      setV(null);
      setA(null);
    };
  }, [roomId, userName]);

  const leaveRoom = () => {
    try {
      if (mirrorCleanup) {
        try { mirrorCleanup(); } catch {}
        mirrorCleanup = null;
      }
      roomRef.current?.disconnect();
    } finally {
      roomRef.current = null;
      setV(null);
      setA(null);
    }
  };

  const ensureCameraOn = async () => {
    if (!roomRef.current) return;
    const room = roomRef.current;

    try {
      const hasCam = room.localParticipant.videoTracks.size > 0;
      if (hasCam) {
        // 이미 퍼블리시된 트랙이 있으면 켜기만 (미러 유지)
        await room.localParticipant.setCameraEnabled(true);
      } else {
        // 없으면 다시 미러 트랙 퍼블리시
        await publishMirroredCamera(room);
      }
    } catch (e) {
    } finally {
      syncLocalTracks();
    }
  };

  const ensureMicOn = async () => {
    if (!roomRef.current) return;
    try {
      await roomRef.current.localParticipant.setMicrophoneEnabled(true);
    } catch (e) {
    } finally {
      syncLocalTracks();
    }
  };

  return (
    <Ctx.Provider
      value={{
        room: roomRef.current,
        localVideoTrack: vTrack,
        localAudioTrack: aTrack,
        leaveRoom,
        ensureCameraOn,
        ensureMicOn,
      }}
    >
      {children}
    </Ctx.Provider>
  );
};

export const useLiveKit = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('LiveKitProvider 필요');
  return ctx;
};
