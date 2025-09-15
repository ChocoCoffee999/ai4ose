import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLiveKit } from "@/components/LiveKitContext";
import { useWebSocket } from "@/context/websocket/useWebSocket";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import TimerProgressBar from "@/components/TimerProgressBar";
import { useAuth } from "@/context/auth/useAuth";
import Button from "@/components/Button";
import {
  RoomEvent,
  RemoteVideoTrack,
  RemoteTrackPublication,
  LocalVideoTrack,
  RemoteAudioTrack,
} from "livekit-client";
import { useRoom } from '@/context/room/RoomProvider';
import { useChat } from "@/hooks/useChat";
import InGameChatToggle from "@/features/InGameChatToggle";
import RoundResultPopup from "@/features/RoundResultPopup";
import FinalResultPopup from "@/features/FinalResultPopup";
import IngameLayout from "@/layout/IngameLayout";
import styles from "@/css/Gameroom.module.css"; // ✅ 절대좌표 유지, 기능별 클래스명
import cameraIcon from "@/assets/videocam_icon.png";
import cameraoffIcon from "@/assets/videocamoff_icon.png";
import micIcon from "@/assets/mic_icon.png";
import micOffIcon from "@/assets/micoff_icon.png";

/** Types **/
interface ImgInfo { userId: number; imagePath: string; aiPath: string; nickname?: string; }
import axios from "axios"; // ✅ 추가

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8082'; // ✅ 추가
const rectangleCount = 30;

type RemotePlayer = { 
  participantIdentity: string; 
  track: RemoteVideoTrack | null;
  audioTrack: RemoteAudioTrack | null;
};

const RemoteVideo: React.FC<{ 
  track: RemoteVideoTrack | null; 
  audioTrack: RemoteAudioTrack | null;
  label?: string 
}> = ({ track, audioTrack, label }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  useEffect(() => { 
    if (videoRef.current && track) { 
      track.attach(videoRef.current); 
      return () => { 
        if (videoRef.current) track.detach(videoRef.current); 
      }; 
    } 
  }, [track]);
  
  useEffect(() => {
    if (audioRef.current && audioTrack) {
      audioTrack.attach(audioRef.current);
      return () => { 
        if (audioRef.current) audioTrack.detach(audioRef.current); 
      };
    }
  }, [audioTrack]);
  
  return (
    <div className={styles.videoTile}>
      {track ? <video ref={videoRef} autoPlay playsInline muted={false} /> : <div className={styles.placeholder}></div>}
      {audioTrack && <audio ref={audioRef} autoPlay />}
      {!!label && <div className={styles.videoLabel} title={label}>{label}</div>}
    </div>
  );
};

// ✅ X(차단) 타일
const BlockedTile: React.FC = () => {
  const outer: React.CSSProperties = {
    position: "relative",
    width: "100%",
    height: "100%",
    background: "#000",
    border: "2px solid #000",
    borderRadius: 5,
    boxShadow: "0 4px 4px #00000040",
    overflow: "hidden",
  };
  const inner: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "rgba(255,255,255,0.85)",
    fontSize: 72,
    fontWeight: 800,
    lineHeight: 1,
    userSelect: "none",
    textAlign: "center",
  };
  return (
    <div style={outer}>
      <div style={inner}>×</div>
    </div>
  );
};

export const GameRoomPage: React.FC = () => {
  const { room } = useLiveKit();
  const ws = useWebSocket();
  const { roomInfo } = useRoom();

  const { user } = useAuth();
  const myUserId = user?.userId ?? null;
  const myNickname = user?.nickname ?? null;
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();

  const location = useLocation();
  const locState = (location.state ?? {}) as { 
    images?: ImgInfo[]; 
    keywordName?: string; 
    aiPath?: string;
    userInfoMap?: Record<number | string, string>;
    members?: any[];
    maxMemberCount?: number; // ◀ 대기방에서 넘겨온 정원
  };
  
  const images: ImgInfo[] = locState.images ?? [];
  const keywordName = locState.keywordName ?? "";
  const aiPath = locState.aiPath ?? "";
  const userInfoMap: Record<number | string, string> = (locState.userInfoMap ?? {}) as any;
  const members = locState.members ?? [];
  
  // 로컬 비디오 트랙
  const [localTrack, setLocalTrack] = useState<LocalVideoTrack | null>(null);
  const localRef = useRef<HTMLVideoElement | null>(null);
  const [camOn, setCamOn] = useState(true);
  const [micOn, setMicOn] = useState(true)
  const [keyword, setKeyword] = useState(locState.keywordName ?? "");

  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [totalSeconds, setTotalSeconds] = useState<number | null>(null);

  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [hasVoted, setHasVoted] = useState<boolean>(false);

  const [remotePlayers, setRemotePlayers] = useState<RemotePlayer[]>([]);

  const transitionTimerRef = useRef<number | null>(null);
  const [pendingFinal, setPendingFinal] = useState<{ results: { userId: number; resultCount: number }[] } | null>(null);

  const roomChat = useChat({ mode: "room" });
  const [chatOpen, setChatOpen] = useState(false);
  const [roundPopup, setRoundPopup] = useState({
    isOpen: false,
    winnerUserId: 0,
    winnerImagePath: '',
    aiImagePath: '',
    keywordName: '',
    roundNumber: 1,
    winnerNickname: '',
    winnerAIrate: 0,
    winnerHumanrate: 0
  });

  const [countdownData, setCountdownData] = useState<{
    keywordName: string;
    imagePath: string; // countdown으로 넘길 때 aiPath로 매핑
  } | null>(null);

  const [finalPopup, setFinalPopup] = useState<{
    isOpen: boolean;
    results: { userId: number; resultCount: number }[];
  }>({ isOpen: false, results: [] });

  const roundOpenRef = useRef(false);
  const didNavigateRef = useRef(false);

  /** 참가자/트랙 동기화 **/
  const refreshPlayers = () => {
    if (!room) return;
    const localIdentity = room.localParticipant?.identity;
    const list: RemotePlayer[] = [];
    
    // 참가자들을 가로순으로 정렬 (아래줄 오른쪽→왼쪽 → 중간줄 오른쪽→왼쪽 → 위줄 오른쪽→왼쪽)
    const participants = Array.from(room.participants.values()).filter(p => p.identity !== localIdentity);
    
         // 세로순 정렬: 왼쪽 상단(0) → 오른쪽 상단(3) → 왼쪽 중간(1) → 오른쪽 중간(4) → 왼쪽 하단(2) → 오른쪽 하단(5)
     const verticalOrder = [0, 3, 1, 4, 2, 5];
    
     // 6개 슬롯을 모두 초기화 (빈 슬롯으로 시작)
     for (let i = 0; i < 6; i++) {
       list.push({ participantIdentity: '', track: null, audioTrack: null });
     }
    
     // 참가자들을 순서대로 해당 슬롯에 배치
     participants.forEach((participant, index) => {
       if (index < verticalOrder.length) {
         const slotIndex = verticalOrder[index];
         const camPub = Array.from(participant.videoTracks.values()).find((pub) => pub.source === "camera") as RemoteTrackPublication | undefined;
         const audioPub = Array.from(participant.audioTracks.values()).find((pub) => pub.source === "microphone") as RemoteTrackPublication | undefined;
         list[slotIndex] = { 
           participantIdentity: participant.identity, 
           track: camPub && camPub.isSubscribed && !camPub.isMuted ? (camPub.videoTrack as RemoteVideoTrack) : null,
           audioTrack: audioPub && audioPub.isSubscribed && !audioPub.isMuted ? (audioPub.audioTrack as RemoteAudioTrack) : null
         };
       }
     });
    
    setRemotePlayers(list);
  };

  const toggleMic = async () => {
    if (!room) return;
    try {
      await room.localParticipant.setMicrophoneEnabled(!micOn);
      setMicOn(room.localParticipant.isMicrophoneEnabled ?? !micOn);
    } catch (e) {
    }
  };

  const toggleCam = async () => {
    if (!room) return;
    try {
      await room.localParticipant.setCameraEnabled(!camOn);
      const next = room.localParticipant.isCameraEnabled ?? !camOn;
      setCamOn(next);
      if (!next && localRef.current && localTrack) {
        try { localTrack.detach(localRef.current); } catch {}
      }
    } catch (e) {
    }
  };

  useEffect(() => { setKeyword(locState.keywordName ?? ""); }, [locState.keywordName]);

  useEffect(() => { 
    if (!room) return;
    const rr = () => refreshPlayers();
    refreshPlayers();
    const ev = [
      RoomEvent.ParticipantConnected,
      RoomEvent.ParticipantDisconnected,
      RoomEvent.TrackSubscribed,
      RoomEvent.TrackUnsubscribed,
      RoomEvent.TrackMuted,
      RoomEvent.TrackUnmuted,
      RoomEvent.LocalTrackPublished
    ] as const;
    ev.forEach((e) => room.on(e, rr));
    return () => { ev.forEach((e) => room.off(e, rr)); };
  }, [room]);

  useEffect(() => { 
    if (!room) return;
    const sync = () => {
      const pub = Array.from(room.localParticipant.videoTracks.values())[0];
      setLocalTrack((pub?.track as LocalVideoTrack) ?? null);
      try {
        setCamOn(room.localParticipant.isCameraEnabled ?? true);
        setMicOn(room.localParticipant.isMicrophoneEnabled ?? true);
      } catch {}
    };
    sync();
    room.on(RoomEvent.LocalTrackPublished, sync);
    room.on(RoomEvent.LocalTrackUnpublished, sync);
    room.on(RoomEvent.TrackMuted, sync);
    room.on(RoomEvent.TrackUnmuted, sync);
    return () => {
      room.off(RoomEvent.LocalTrackPublished, sync);
      room.off(RoomEvent.LocalTrackUnpublished, sync);
      room.off(RoomEvent.TrackMuted, sync);
      room.off(RoomEvent.TrackUnmuted, sync);
    };
  }, [room]);

  useEffect(() => {
    if (localRef.current && localTrack && camOn) {
      localTrack.attach(localRef.current);
      return () => { 
        if (localRef.current) localTrack.detach(localRef.current); 
      };
    }
  }, [localTrack, camOn]);

  useEffect(() => {
    const total = Number((room as any)?.discussionTime);
    if (Number.isFinite(total) && total > 0) setTotalSeconds(total);
  }, [room]);

  useEffect(() => () => {
    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
  }, []);

  // ======================
  // ✅ 대기방 정원 → 게임룸 닫힘 슬롯 계산
  // ======================
  const GRID_SLOTS = 6;
  const [maxMemberCount, setMaxMemberCount] = useState<number>(() => {
    // 1) sessionStorage 최우선 (WaitingRoomPage에서 저장된 값)
    const key = roomId ? `maxMemberCount_${roomId}` : null;
    const fromSession = key ? Number(sessionStorage.getItem(key)) : NaN;
    if (Number.isFinite(fromSession) && fromSession > 0) return fromSession;
    
    // 2) navigation state
    const fromState = Number(locState?.maxMemberCount);
    if (Number.isFinite(fromState) && fromState > 0) return fromState;
    
    // 3) roomInfo
    const fromRoomInfo = Number((roomInfo as any)?.maxMemberCount ?? 7);
    return fromRoomInfo;
  });
  
  // maxMemberCount 상태 변경 감지 + 세션 스토리지에 저장
  useEffect(() => {
    // maxMemberCount가 변경될 때마다 세션 스토리지에 저장
    if (roomId && Number.isFinite(maxMemberCount) && maxMemberCount > 0) {
      try {
        sessionStorage.setItem(`maxMemberCount_${roomId}`, String(maxMemberCount));
      } catch (e) {
      }
    }
  }, [maxMemberCount, roomId]);

  // location.state가 늦게 들어오는 경우 보정 + 세션 저장
  useEffect(() => {
    const n = Number(locState?.maxMemberCount);
    if (Number.isFinite(n) && n > 0) {
      setMaxMemberCount(n);
      if (roomId) { try { sessionStorage.setItem(`maxMemberCount_${roomId}`, String(n)); } catch {} }
    }
  }, [locState?.maxMemberCount, roomId]);

  // roomInfo에서 maxMemberCount를 가져오는 부분 제거 (navigation state 우선)

  // WS로 정원 변동 들어오면 반영 + 세션 저장
  useEffect(() => {
    if (!ws) return;
    const onMsg = (e: MessageEvent) => {
      try {
        const msg = typeof e.data === "string" ? JSON.parse(e.data) : null;
        if (!msg) return;
        const state = msg.state ?? msg.type;
        if (state === "ROOM_JOIN") {
          const n = Number(msg?.data?.maxMemberCount);
          if (Number.isFinite(n) && n > 0) {
            setMaxMemberCount(n);
            if (roomId) { try { sessionStorage.setItem(`maxMemberCount_${roomId}`, String(n)); } catch {} }
          }
        }
        if (state === "ROOM_MAX_MEMBER_CHANGE") {
          const payload = msg?.data;
          const n = Number(payload?.maxMembers ?? payload);
          if (Number.isFinite(n) && n > 0) {
            setMaxMemberCount(n);
            if (roomId) { try { sessionStorage.setItem(`maxMemberCount_${roomId}`, String(n)); } catch {} }
          }
        }
      } catch {/* ignore */}
    };
    ws.addEventListener("message", onMsg);
    return () => ws.removeEventListener("message", onMsg);
  }, [ws, roomId]);

  const blockedCount = Math.min(
    GRID_SLOTS,
    Math.max(0, (1 + GRID_SLOTS) - (maxMemberCount || (1 + GRID_SLOTS)))
  );
  // 가로로 닫기 (아래줄 오른쪽→왼쪽 → 중간줄 오른쪽→왼쪽 → 위줄 오른쪽→왼쪽) + 상단 타일 3개
  const isBlockedRail = (idx: number) => {
    // 상단 타일 3개 (AI, 내이미지, 내카메라) - 인덱스 6, 7, 8
    if (idx >= 6) {
      const topTileOrder = [6, 7, 8]; // AI, 내이미지, 내카메라 순서로 닫기
      const topTileIndex = topTileOrder[idx - 6];
      return topTileIndex < blockedCount;
    }
    
    // 메인 슬롯 6개 - 가로로 닫기 (아래줄 오른쪽→왼쪽 → 중간줄 오른쪽→왼쪽 → 위줄 오른쪽→왼쪽)
    // 인덱스 0=왼쪽위, 1=왼쪽중간, 2=왼쪽아래, 3=오른쪽위, 4=오른쪽중간, 5=오른쪽아래
    const horizontalOrder = [5, 2, 4, 1, 3, 0]; // 가로 닫힘 순서: 아래줄 오른쪽→왼쪽 → 중간줄 오른쪽→왼쪽 → 위줄 오른쪽→왼쪽
    const slotPosition = horizontalOrder.indexOf(idx); // 해당 슬롯이 몇 번째로 닫히는지
    return slotPosition < blockedCount;
  };
  // ======================
  // (1) userId → nickname 캐시
  // ======================
  const [nickById, setNickById] = useState<Record<number | string, string>>({});

  // a) LiveKit 참가자 메타데이터에서 즉시 추출
  useEffect(() => {
    if (!room) return;
    const collect = () => {
      const patch: Record<number | string, string> = {};
      const add = (p: any) => {
        if (!p) return;
        try {
          const md = p.metadata ? JSON.parse(p.metadata) : null;
          const uid = md && Number(md.userId);
          if (Number.isFinite(uid) && p.identity) {
            patch[uid] = p.identity;
            patch[String(uid)] = p.identity;
          }
        } catch { /* ignore */ }
      };
      add(room.localParticipant);
      room.participants.forEach(add);
      if (Object.keys(patch).length) {
        setNickById(prev => ({ ...prev, ...patch }));
      }
    };
    collect();
    const events = [
      RoomEvent.ParticipantConnected,
      RoomEvent.ParticipantDisconnected,
      RoomEvent.ParticipantMetadataChanged,
    ] as const;
    events.forEach(e => room.on(e, collect));
    return () => { events.forEach(e => room.off(e, collect)); };
  }, [room]);

  // b) 서버에서 보강
  const ensureNickForIds = async (ids: number[] = []) => {
    const need = Array.from(new Set(ids.map(Number))).filter(
      (id) => Number.isFinite(id)
        && !nickById[id] && !nickById[String(id)]
        && !userInfoMap[id] && !userInfoMap[String(id)]
    );
    if (need.length === 0) return;
    try {
      const res = await axios.get(`${API_BASE}/api/v1/user`, { withCredentials: true });
      const users = Array.isArray(res.data) ? res.data : [];
      const patch: Record<number | string, string> = {};
      need.forEach((id) => {
        const u = users.find((x: any) => Number(x?.userId) === Number(id));
        if (u?.nickname) {
          patch[id] = u.nickname;
          patch[String(id)] = u.nickname;
        }
      });
      if (Object.keys(patch).length) setNickById((prev) => ({ ...prev, ...patch }));
    } catch (e) {
    }
  };

  // ======================
  // (2) userInfoMap & members 정규화 (캐시 병합)
  // ======================
  const userInfoMapEffective = useMemo(() => {
    const out: Record<number | string, string> = {};
    const put = (uid: any, nick: any) => {
      if (uid == null || nick == null) return;
      const n = Number(uid);
      if (Number.isFinite(n)) {
        out[n] = nick;
        out[String(n)] = nick;
      }
    };
    try { Object.keys(userInfoMap || {}).forEach(k => put(k, (userInfoMap as any)[k])); } catch {}
    try {
      (Array.isArray(members) ? members : []).forEach((m: any) => {
        const uid = m?.userId ?? m?.id;
        const nick = m?.nickname ?? m?.identity;
        put(uid, nick);
      });
    } catch {}
    try { (Array.isArray(images) ? images : []).forEach(img => put((img as any)?.userId, (img as any)?.nickname)); } catch {}
    try { Object.keys(nickById || {}).forEach(k => put(k, (nickById as any)[k])); } catch {}
    return out;
  }, [userInfoMap, members, images, nickById]);

  const membersEffective = useMemo(() => {
    if (Array.isArray(members) && members.length > 0) return members;
    const fallback = (Array.isArray(images) ? images : [])
      .map(img => ({
        userId: (img as any)?.userId,
        nickname: (img as any)?.nickname,
        profileImage: (img as any)?.profileImage || '',
      }))
      .filter((m: any) => m.userId != null);
    return fallback;
  }, [members, images]);

  // ======================
  // WS 수신
  // ======================
  useEffect(() => {
    if (!ws) return;

    const parseMessage = async (raw: unknown) => {
      try {
        if (typeof raw === 'string') return JSON.parse(raw);
        if (raw instanceof Blob) return JSON.parse(await (raw as Blob).text());
        if (raw instanceof ArrayBuffer) {
          const text = new TextDecoder().decode(raw as ArrayBuffer);
          return JSON.parse(text);
        }
        if (typeof raw === 'object' && raw !== null) return raw as any;
      } catch (err) {
      }
      return null;
    };

    const onMsg = (e: MessageEvent) => {
      (async () => {
        const msg = await parseMessage(e.data);
        if (!msg) return;

        const state = (msg.state ?? msg.type ?? msg.event) as string | undefined;

        // ⏱ DISCUSSIONTIME
        if (state === 'DISCUSSIONTIME') {
          const sec = Number(msg.data);
          if (!Number.isFinite(sec)) return;
          setRemainingSeconds(sec);
          setTotalSeconds(prev => (prev == null ? sec : Math.max(prev, sec)));
          return;
        }

        // 🖼 키워드/AI이미지 경로 수신 → 카운트다운으로 보낼 데이터 저장
        if (state === 'GAME_KEYWORD_IMGPATH') {
          const { keywordName, imagePath } = (msg.data ?? {}) as {
            keywordName?: string;
            imagePath?: string;
          };
          if (keywordName && imagePath) {
            setCountdownData({ keywordName, imagePath });
          } else {
          }
          return;
        }

        // 🥇 라운드 결과
        if (state === 'ROUND') {
          const payload = msg.data ?? {};
          const { userId, curRound } = payload;

          const nUid = Number(userId);
          let winnerNickname =
            userInfoMapEffective[nUid] ||
            userInfoMapEffective[String(nUid)] ||
            images.find(img => Number(img.userId) === nUid)?.nickname ||
            `User ${userId}`;

          roundOpenRef.current = true;

          setRoundPopup(prev => ({
            ...prev,
            isOpen: true,
            winnerUserId: nUid || 0,
            winnerImagePath: String(images.find(img => Number(img.userId) === nUid)?.imagePath || ''),
            aiImagePath: "/was" + String(aiPath || ''),
            keywordName: String(keywordName || ''),
            roundNumber: Number(curRound),
            winnerNickname: winnerNickname,
            winnerAIrate : prev.winnerAIrate ?? 0,
            winnerHumanrate  : prev.winnerHumanrate ?? 0,
          }));

          // 폴백이면 즉시 보강 시도
          if (winnerNickname === `User ${userId}`) {
            const better =
              userInfoMapEffective[nUid] ||
              userInfoMapEffective[String(nUid)] ||
              nickById[nUid] ||
              nickById[String(nUid)];
            if (better && roundOpenRef.current && nUid === (roundPopup.winnerUserId || nUid)) {
              setRoundPopup(prev => ({ ...prev, winnerNickname: better }));
            } else {
              ensureNickForIds([nUid]).then(() => {
                const refreshed =
                  userInfoMapEffective[nUid] ||
                  userInfoMapEffective[String(nUid)] ||
                  nickById[nUid] ||
                  nickById[String(nUid)];
                if (refreshed && roundOpenRef.current && nUid === (roundPopup.winnerUserId || nUid)) {
                  setRoundPopup(prev => ({ ...prev, winnerNickname: refreshed }));
                }
              });
            }
          }
          return;
        }

        if(state === 'GAME_AIRESULT'){
          const payloadList = msg.data ?? [];
          const payload = Array.isArray(payloadList) ? payloadList[0] ?? {} : payloadList;
          setRoundPopup(prev => ({ ...prev, winnerAIrate: payload.accuracy }));
        }

        if(state === 'GAME_HUMANRESULT'){
          const payloadList = msg.data ?? [];
          const payload = Array.isArray(payloadList) ? payloadList[0] ?? {} : payloadList;
          setRoundPopup(prev => ({ ...prev, winnerHumanrate: payload.count }));
        }


        // 🏁 최종 결과
        if (state === 'RESULT') {
          const arr = Array.isArray(msg.data) ? msg.data : [];
          ensureNickForIds(arr.map((x: any) => x?.userId));

          if (roundOpenRef.current) {
            setPendingFinal({ results: arr });

            if (transitionTimerRef.current) {
              clearTimeout(transitionTimerRef.current);
              transitionTimerRef.current = null;
            }

            transitionTimerRef.current = window.setTimeout(() => {
              setRoundPopup(prev => ({ ...prev, isOpen: false }));
              roundOpenRef.current = false;

              setFinalPopup({ isOpen: true, results: arr });
              setPendingFinal(null);
              transitionTimerRef.current = null;
            }, 5000);
          } else {
            setFinalPopup({ isOpen: true, results: arr });
          }
          return;
        }
      })();
    };

    try { (ws as WebSocket).binaryType = 'blob'; } catch {}

    ws.addEventListener('message', onMsg);
    return () => {
      ws.removeEventListener('message', onMsg);
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
        transitionTimerRef.current = null;
      }
    };
  }, [ws, images, aiPath, keywordName, userInfoMapEffective, nickById, roundPopup.winnerUserId]);

  // ✅ 팝업 열려있는 동안 닉네임 맵이 보강되면 승자 표시 즉시 갱신
  useEffect(() => {
    if (!roundPopup.isOpen || !roundPopup.winnerUserId) return;

    const uid = Number(roundPopup.winnerUserId);
    const current = roundPopup.winnerNickname;

    const isFallback =
      !current ||
      current === `User ${uid}` ||
      /^User\s+\d+$/.test(current);

    if (!isFallback) return;

    const better =
      userInfoMapEffective[uid] ||
      userInfoMapEffective[String(uid)] ||
      nickById[uid] ||
      nickById[String(uid)] ||
      (Array.isArray(images) ? images.find(i => Number(i.userId) === uid)?.nickname : undefined);

    if (better && better !== current) {
      setRoundPopup(prev => {
        if (!prev.isOpen || Number(prev.winnerUserId) !== uid) return prev;
        return { ...prev, winnerNickname: better };
      });
    }
  }, [roundPopup.isOpen, roundPopup.winnerUserId, roundPopup.winnerNickname, userInfoMapEffective, nickById, images]);

  const myImage = useMemo(() => (myUserId == null ? null : images.find((img) => img.userId === myUserId) ?? null), [images, myUserId]);
  const others = useMemo(() => (myUserId == null ? images : images.filter((img) => img.userId !== myUserId)), [images, myUserId]);
  
  const pickVote = (i: number) => { if (hasVoted) return; const t = voteTargets[i]; if (!t?.userId) return; setSelectedUserId(t.userId); };
  const sendVote = () => {
     if (!ws || selectedUserId == null) return; 
     
     ws.send(JSON.stringify({ type: "VOTE", data: { userId: selectedUserId } })); 
     setHasVoted(true); 
    };
  // 보조 계산(폴백용)
  const winnerNickname = useMemo(() => {
    const id = roundPopup.winnerUserId;
    if (!id) return '';
    return images.find(i => i.userId === id)?.nickname ?? `User ${id}`;
  }, [images, roundPopup.winnerUserId]);

  // 투표 슬롯(20번대)
  const voteRectangles = ["rectangle-21", "rectangle-25", "rectangle-23", "rectangle-22", "rectangle-26", "rectangle-24"];

  const time = Date.now();
  // 투표 사각형과 나 아닌 이미지 매핑
  const voteTargets = useMemo(() => {
    return voteRectangles.map((rc, idx) => {
      const item = others[idx];
      return {
        rectClass: rc,
        userId: item?.userId ?? null,
        imagePath: item?.imagePath ?? null,
      };
    });
  }, [others]);

  // 원격 영상 슬롯(미사용 보존)
  const remoteVideoSlots = ["rectangle-9", "rectangle-10", "rectangle-12", "rectangle-14", "rectangle-16", "rectangle-20"];

  // 투표 대상 선택(미사용 보존)
  const handleSelectVoteTarget = (rectClass: string) => {
    if (hasVoted) return;
    const target = voteTargets.find(v => v.rectClass === rectClass);
    if (!target?.userId) return;
    setSelectedUserId(target.userId);
  };

  // 투표 전송(미사용 보존)
  const handleSendVote = () => {
    if (!ws || selectedUserId == null) return;
    ws.send(JSON.stringify({ type: "VOTE", data: { userId: selectedUserId } }));
    setHasVoted(true);
  };

  return (
    <IngameLayout
      roomTitle={`${roomInfo?.title ?? ""}`}
    >
        

  <div className={styles.stage}>

  {/* ===== 상단: 라운드+키워드/타이머 + [AI | 내이미지 | 내카메라] + 컨트롤 ===== */}
  <section className={styles.topRow}>
    {/* 왼쪽: 라운드 뱃지 + 키워드/타이머 */}
    <div className={styles.keywordTimer}>
      <div className={styles.keywordRow}>
        <div className={styles.keywordBar}>
          {keyword ? (
            <div className={styles.keywordText} title={keyword}>{keyword}</div>
          ) : (
            <div className={styles.keywordEmpty}>Keyword</div>
          )}
        </div>
      </div>

      <div >
        {remainingSeconds != null && totalSeconds != null && (
          <TimerProgressBar remaining={remainingSeconds} total={totalSeconds} />
        )}
      </div>
    </div>

    {/* 오른쪽: 상단 타일 3개 + 컨트롤(버튼) */}
    <div className={styles.selfAiRow}>
      {/* 1) AI 이미지 */}
      <div className={styles.aiTile}>
        {isBlockedRail(6) ? (
          <BlockedTile />
        ) : aiPath ? (
          <img className={styles.fitCover} key = {"/was" + String(aiPath) } src={"/was" + String(aiPath) + `?v=${time}`} alt="AI" />
        ) : (
          <div className={styles.placeholder}></div>
        )}
      </div>

      {/* 2) 내 ‘정적’ 이미지(제출 이미지) */}
      <div className={styles.myStillTile}>
        {isBlockedRail(7) ? (
          <BlockedTile />
        ) : myImage?.imagePath ? (
          <img className={styles.fitCover} key ={String(myImage.imagePath)} src={String(myImage.imagePath)+ `?v=${time}`} alt="my-still" />
        ) : (
          <div className={styles.placeholder}></div>
        )}
      </div>
        {/* 컨트롤(버튼) — 타일 오른쪽에 세로 배치 */}
      <div className={styles.controlsInline}>
        <button
          className={styles.voteButton}
          onClick={sendVote}
          disabled={!selectedUserId || hasVoted}
          title={!selectedUserId ? "대상을 먼저 선택하세요" : hasVoted ? "이미 투표함" : "투표하기"}
        >
          투표하기
          {/* <span className={styles.btnLabel}>투표하기</span> */}
        </button>

        <button className={styles.chatButton} onClick={() => setChatOpen(v => !v)}>
          {/* <span className={styles.btnLabel}>채팅</span> */}
          채팅
          {roomChat.unreadCount > 0 && (
            <span className={styles.unreadBadge}>
              {roomChat.unreadCount > 99 ? '99+' : roomChat.unreadCount}
            </span>
          )}
        </button>

        <div className={styles.avRow} aria-label="마이크와 카메라">
          <button
            className={`${styles.micButton} ${styles.iconBtn}`}
            aria-label={micOn ? "마이크 끄기" : "마이크 켜기"}
            aria-pressed={!micOn ? true : false}
            onClick={toggleMic}
            title={micOn ? "마이크 끄기" : "마이크 켜기"}
          >
            <img
              src={micOn ? micOffIcon : micIcon}
              alt={micOn ? "mic-off-icon" : "mic-icon"}
              className={styles.iconImg}
            />
          </button>

          <button
            className={`${styles.camButton} ${styles.iconBtn}`}
            aria-label={camOn ? "카메라 끄기" : "카메라 켜기"}
            aria-pressed={!camOn ? true : false}
            onClick={toggleCam}
            title={camOn ? "카메라 끄기" : "카메라 켜기"}
          >
            <img
              src={camOn ? cameraoffIcon : cameraIcon}
              alt={camOn ? "camera-off-icon" : "camera-icon"}
              className={styles.iconImg}
            />
          </button>
        </div>
      </div>

      {/* 3) 내 ‘카메라’ (항상 맨 오른쪽) */}
      <div className={styles.myCamTile}>
        {isBlockedRail(8) ? (
          <BlockedTile />
        ) : camOn && localTrack ? (
          <div className={styles.videoTile}>
            <video ref={localRef} autoPlay muted playsInline />
            {myNickname && <div className={styles.videoLabel}>{myNickname}</div>}
          </div>
        ) : (
          <div className={styles.placeholder}>카메라 꺼짐</div>
        )}
      </div>

      
    </div>
  </section>

  {/* ===== 본문: 왼쪽 레일 / 중앙 투표 / 오른쪽 레일(3칸) ===== */}
  <section className={styles.bodyRow}>
    {/* 왼쪽 원격 패널 */}
    <aside className={styles.leftRail}>
      <div className={styles.leftRailSlotTop}>
        {isBlockedRail(0)
          ? <BlockedTile />
          : <RemoteVideo track={remotePlayers[0]?.track ?? null} audioTrack={remotePlayers[0]?.audioTrack ?? null} label={remotePlayers[0]?.participantIdentity} />}
      </div>
      <div className={styles.leftRailSlotMid}>
        {isBlockedRail(1)
          ? <BlockedTile />
          : <RemoteVideo track={remotePlayers[1]?.track ?? null} audioTrack={remotePlayers[1]?.audioTrack ?? null} label={remotePlayers[1]?.participantIdentity} />}
      </div>
      <div className={styles.leftRailSlotBot}>
        {isBlockedRail(2)
          ? <BlockedTile />
          : <RemoteVideo track={remotePlayers[2]?.track ?? null} audioTrack={remotePlayers[2]?.audioTrack ?? null} label={remotePlayers[2]?.participantIdentity} />}
      </div>
    </aside>

         {/* 중앙 투표 3x2 */}
     <main className={styles.voteGrid}>
       {[0, 1, 2, 3, 4, 5].map(i => {
         // 투표 슬롯 차단 로직 (WaitingRoomPage와 동일)
         const isBlockedVote = i >= (6 - blockedCount);
         
         if (isBlockedVote) {
           return (
             <div key={i} className={styles.voteCard}>
               <BlockedTile />
             </div>
           );
         }
         
         const isSelected = selectedUserId != null && selectedUserId === voteTargets[i].userId;
         const votedClass = hasVoted && isSelected ? styles.voted : "";
         const selectable = voteTargets[i].userId ? styles.selectable : styles.disabled;
         return (
           <div
             key={i}
             className={[
               styles.voteCard,
               selectable,
               isSelected ? styles.selected : "",
               votedClass,
             ].join(" ")}
             onClick={() => { if (!hasVoted && voteTargets[i].userId) setSelectedUserId(voteTargets[i].userId); }}
             role="button"
             title={voteTargets[i].userId ? `선택: ${voteTargets[i].userId}` : "대상 없음"}
           >
             {voteTargets[i].imagePath
               ? <img className={styles.fitCover} key={String(voteTargets[i].imagePath)} src={String(voteTargets[i].imagePath) + `?v=${time}`} alt={`candidate-${i + 1}`} />
               : <div className={styles.placeholder}></div>}
           </div>
         );
       })}
     </main>

    {/* 오른쪽 원격 패널 */}
    <aside className={styles.rightRail}>
      <div className={styles.rightRailSlotTopRemote}>
        {isBlockedRail(3)
          ? <BlockedTile />
          : <RemoteVideo track={remotePlayers[3]?.track ?? null} audioTrack={remotePlayers[3]?.audioTrack ?? null} label={remotePlayers[3]?.participantIdentity} />}
      </div>
      <div className={styles.rightRailSlotMid}>
        {isBlockedRail(4)
          ? <BlockedTile />
          : <RemoteVideo track={remotePlayers[4]?.track ?? null} audioTrack={remotePlayers[4]?.audioTrack ?? null} label={remotePlayers[4]?.participantIdentity} />}
      </div>
      <div className={styles.rightRailSlotBot}>
        {isBlockedRail(5)
          ? <BlockedTile />
          : <RemoteVideo track={remotePlayers[5]?.track ?? null} audioTrack={remotePlayers[5]?.audioTrack ?? null} label={remotePlayers[5]?.participantIdentity} />}
      </div>
    </aside>
  </section>
</div>

{/* 채팅 패널 — 고정 위치 */}
{chatOpen && (
  <div className={styles.chatDock}>
    <InGameChatToggle {...roomChat} onClose={() => setChatOpen(false)} markAsRead={roomChat.markAsRead} />
  </div>
)}

      {/* 팝업들 */}
      <RoundResultPopup
        isOpen={roundPopup.isOpen}
        winnerUserId={roundPopup.winnerUserId}
        winnerImagePath={roundPopup.winnerImagePath}
        aiImagePath={roundPopup.aiImagePath}
        keywordName={roundPopup.keywordName}
        roundNumber={roundPopup.roundNumber}
        winnerNickname={roundPopup.winnerNickname || winnerNickname} 
        winnerAIrate={roundPopup.winnerAIrate}
        winnerHumanrate={roundPopup.winnerHumanrate}
        onClose={() => {
          if (didNavigateRef.current) return; didNavigateRef.current = true;
          setRoundPopup((prev) => ({ ...prev, isOpen: false })); roundOpenRef.current = false;
          if (pendingFinal) {
            if (transitionTimerRef.current) {
              clearTimeout(transitionTimerRef.current);
              transitionTimerRef.current = null;
            }
            setFinalPopup({ isOpen: true, results: pendingFinal.results });
            setPendingFinal(null);
            didNavigateRef.current = false;
            return;
          }
          if (!countdownData) {
          }
          const stateToSend = countdownData ? { keywordName: countdownData.keywordName, aiPath: countdownData.imagePath } : undefined;
          navigate(`/countdown/${roomId}`, { replace: true, state: stateToSend });
          didNavigateRef.current = false;
        }}
      />

      <FinalResultPopup
        isOpen={finalPopup.isOpen}
        resultData={finalPopup.results}
        userInfoMap={userInfoMapEffective}
        members={membersEffective}
        onClose={() => {
          setFinalPopup({ isOpen: false, results: [] });
          navigate(`/waiting-room/${roomId}`, {});
        }}
      />
      
        </IngameLayout>

  );
  
};

export default GameRoomPage;
