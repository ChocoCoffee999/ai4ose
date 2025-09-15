import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  RoomEvent,
  RemoteVideoTrack,
  LocalVideoTrack,
  RemoteAudioTrack,
  RemoteTrackPublication,
} from 'livekit-client';
import axios from 'axios'; // ★ 유지

import PlayerList from '@/components/PlayerList';
import ChatArea from '@/components/ChatArea';
import MyCamera from '@/components/MyCamera';
import RoomSettingPopup from '@/features/RoomSettingPopup';
import { useLiveKit } from '@/components/LiveKitContext';
import { useAuth } from '@/context/auth/useAuth';
import { getUserInfo } from '@/api/auth';
// import type { User } from '@/types/auth';
import { useRoom } from '@/context/room/RoomProvider';
import { useWebSocket } from '@/context/websocket/useWebSocket';
import FriendInvitePanel from '@/features/FriendInvitePanel';
import { requestFriend, deleteFriend, fetchFriendList } from '@/api/friend';
import { useUserDirectory } from '@/context/UserDirectoryContext'; // ★ 유지

import type { FriendStatus } from '@/types/PlayerCard.types';
import type { RoomSetting } from '@/types/room';
import type {
  wsMessage,
  GameReadyRequest,
  GameReadyResponse,
  GameKeywordImgResponse,
  RoomChangeResponse,
  RoomChangeRequest,
  RoomKickRequest,
  RoomKickResponse,
} from '@/types/wsMessage';

import IngameLayout from '@/layout/IngameLayout';
import styles from '@/css/WaitingRoomPage.module.css';
import ruleImage from '@/assets/rule.png';
import InfoMessageModal from '@/features/InfoMessageModal';
import ConfirmModal from '@/features/ConfirmModal';

/* ───────── 타입 ───────── */
type RemotePlayer = {
  track: RemoteVideoTrack | null;
  audioTrack: RemoteAudioTrack | null;
  participantIdentity: string; // LiveKit identity
  userId: string;              // 표시용 키(문자열 유지)
  friendStatus: FriendStatus;
  speaking?: boolean;
  serverUserId: number | null; // 서버로 보낼 실제 userId
};

/* ───────── 유틸 ───────── */
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8082'; // ★ 유지
const isDigits = (s: string) => /^\d+$/.test(s);

function normalizeMembers(raw: any[] | undefined) {
  if (!Array.isArray(raw)) return undefined;
  return raw.map((m: any) => {
    return {
      userId: String(m.userId ?? m.id),
      isHost: Boolean(m.isHost ?? m.host),
      nickname: m.nickname ?? m.identity ?? `User ${m.userId ?? m.id}`,
      profileImage: m.profileImage ?? '',
    };
  });
}

const GRID_SLOTS = 6;

const WaitingRoomPage: React.FC = () => {
  const { roomInfo, setRoomInfo } = useRoom();
  const { room, leaveRoom } = useLiveKit();
  const ws = useWebSocket();
  const navigate = useNavigate();
  const { roomId } = useParams<{ roomId: string }>();
  const { user } = useAuth();
  const myUserId = user?.userId;
  const myIdStr = myUserId ? String(myUserId) : '';

  const { upsertMany } = useUserDirectory(); // ★ 유지

  const [speakingSet, setSpeakingSet] = useState<Set<string>>(new Set());
  const [volumeMap, setVolumeMap] = useState<Record<string, number>>({});
  const [friendStatusMap, setFriendStatusMap] = useState<Record<string, FriendStatus>>({});

  // ✅ 프로필 이미지 상태 (중복 선언 제거)
  const [profileImageUrl, setProfileImageUrl] = useState<string | undefined>(undefined);

  // 안내창
  const [modalMessage, setModalMessage] = useState('');
  const [showModal, setShowModal] = useState(false);

  const showInfoModal = (msg: string) => {
    setModalMessage(msg);
    setShowModal(true);
  };

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmMessage, setConfirmMessage] = useState('');
  const confirmActionRef = useRef<null | (() => void)>(null);

  /* ───── 초대하기 패널 ───── */
  const [invitePanelOpen, setInvitePanelOpen] = useState(false);
  const inviteBtnRef = useRef<HTMLButtonElement>(null);

  const members = roomInfo?.members ?? [];
  const isAlone = members.length === 1;

  const hostMember = (members as any[]).find(
    (m) => m.isHost === true || (m as any).host === true
  );
  const hostIdStr = hostMember ? String((hostMember as any).userId ?? (hostMember as any).id) : '';
  const isHost = !!roomInfo && myIdStr !== '' && myIdStr === hostIdStr;

  // ✅ 정원 상태(나 포함). 기본 7 = 1(나) + 6(그리드)
  const [maxMemberCount, setMaxMemberCount] = useState<number>(() => {
    // 1) sessionStorage 최우선 (이전에 저장된 값)
    const key = roomId ? `maxMemberCount_${roomId}` : null;
    const fromSession = key ? Number(sessionStorage.getItem(key)) : NaN;
    if (Number.isFinite(fromSession) && fromSession > 0) return fromSession;
    
    // 2) roomInfo에서 가져오기 (방 입장 시 서버에서 받은 값)
    if (roomInfo?.maxMemberCount && typeof roomInfo.maxMemberCount === 'number') {
      return roomInfo.maxMemberCount;
    }
    
    // 3) 기본값
    return 1 + GRID_SLOTS;
  });
  
  // maxMemberCount 변경 감지
  useEffect(() => {
  }, [maxMemberCount]);

  // roomInfo 변경 시 maxMemberCount 업데이트
  useEffect(() => {
    if (roomInfo?.maxMemberCount && typeof roomInfo.maxMemberCount === 'number') {
      setMaxMemberCount(roomInfo.maxMemberCount);
      if (roomId) {
        try { sessionStorage.setItem(`maxMemberCount_${roomId}`, String(roomInfo.maxMemberCount)); } catch {}
      }
    }
  }, [roomInfo?.maxMemberCount, roomId]);

  // ✅ roomInfo 변경 시 memberReads 정보를 readyMap에 반영
  useEffect(() => {
    if (roomInfo && 'memberReads' in roomInfo && Array.isArray((roomInfo as any).memberReads)) {
      const newReadyMap: Record<string, boolean> = {};
      
      (roomInfo as any).memberReads.forEach((memberRead: any) => {
        if (typeof memberRead.id === 'number' && typeof memberRead.ready === 'boolean') {
          newReadyMap[String(memberRead.id)] = memberRead.ready;
        }
      });
      
      setReadyMap(newReadyMap);
    }
  }, [roomInfo]);

  // 안내창 상태 선언
  const [showRule, setShowRule] = useState(false);

  // 내 프로필 이미지 API로 가져오기!
  useEffect(() => {
    const loadProfileImage = async () => {
      if (!user?.userId) return;
      try {
        const data = await getUserInfo(user.userId);
        setProfileImageUrl(data?.profileImage?.profileImageUrl);
      } catch {
        setProfileImageUrl(undefined);
      }
    };
    loadProfileImage();
  }, [user?.userId]);

  /* READY 상태 */
  const [readyMap, setReadyMap] = useState<Record<string, boolean>>({});
  const [readyCount, setReadyCount] = useState(0);

  const others = members.filter((m: any) => (m.isHost ?? (m as any).host) !== true);
  const everyoneReady =
    isAlone || others.every((m: any) => readyMap[String(m.userId ?? m.id)] === true);

  /* 방 설정 팝업 */
  const [showSetting, setShowSetting] = useState(false);
  const [initSetting, setInitSetting] = useState<RoomSetting | undefined>();


  const [speakingIds, setSpeakingIds] = useState<Set<string>>(new Set());
const [audioLevelMap, setAudioLevelMap] = useState<Record<string, number>>({});

  const openPopup = () => {
    if (!isHost) return;
    if (roomInfo) {
      setInitSetting({
        title: roomInfo.title,
        password: roomInfo.password,
        discussionTime: roomInfo.discussionTime,
        maxRounds: roomInfo.maxRounds,
      });
    }
    setShowSetting(true);
  };

  /* 로컬 트랙 */
  const [localTrack, setLocalTrack] = useState<LocalVideoTrack | null>(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);

  useEffect(() => {
    if (!room) return;
    const syncLocal = () => {
      const pub = Array.from(room.localParticipant.videoTracks.values())[0];
      setLocalTrack(pub?.track ? (pub.track as LocalVideoTrack) : null);
    };
    syncLocal();
    room.on(RoomEvent.LocalTrackPublished, syncLocal);
    room.on(RoomEvent.LocalTrackUnpublished, syncLocal);
    return () => {
      room.off(RoomEvent.LocalTrackPublished, syncLocal);
      room.off(RoomEvent.LocalTrackUnpublished, syncLocal);
    };
  }, [room]);

  /* 원격 플레이어 목록 */
  const [remotePlayers, setRemotePlayers] = useState<RemotePlayer[]>([]);

  // ★ 닉네임→userId 캐시 & 중복 요청 방지
  const [idByNickname, setIdByNickname] = useState<Record<string, number>>({});
  const pendingLookup = useRef<Set<string>>(new Set());

  const queueResolveUserId = async (nickname: string) => {
    if (!nickname || idByNickname[nickname] != null || pendingLookup.current.has(nickname)) return;
    pendingLookup.current.add(nickname);
    try {
      const res = await axios.get(`${API_BASE}/api/v1/user/find`, {
        params: { nickname },
        withCredentials: true,
      });
      const uid = res?.data?.userId;
      if (typeof uid === 'number') {
        setIdByNickname(prev => ({ ...prev, [nickname]: uid }));
      } else {
        console.warn(`[resolveUserId] 응답에 userId 없음:`, res?.data);
      }
    } catch (err: any) {
      if (err?.response?.status === 400) {
        console.warn(`[resolveUserId] 닉네임 없음: ${nickname}`);
      } else {
        console.error(`[resolveUserId] 실패: ${nickname}`, err);
      }
    } finally {
      pendingLookup.current.delete(nickname);
    }
  };

  // idByNickname이 갱신되면 리스트도 갱신
  useEffect(() => {
    if (room) refreshPlayers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idByNickname]);

  const refreshPlayers = () => {
    if (!room) return;
    const list: RemotePlayer[] = [];

    room.participants.forEach((p) => {
      const camPub = Array.from(p.videoTracks.values()).find(
        (pub) => pub.source === 'camera',
      ) as RemoteTrackPublication | undefined;

      const audioPub = Array.from(p.audioTracks.values()).find(
        (pub) => pub.kind === 'audio',
      ) as RemoteTrackPublication | undefined;

      const currentFriendStatus = friendStatusMap[p.identity] || 'none';

      // serverUserId 추출
      let serverUserId: number | null = null;

      if (isDigits(p.identity)) {
        serverUserId = Number(p.identity);
      } else {
        // metadata
        try {
          if (p.metadata) {
            const md = JSON.parse(p.metadata);
            if (md && md.userId && isDigits(String(md.userId))) {
              serverUserId = Number(md.userId);
            }
          }
        } catch {}

        // members에 nickname이 내려오는 경우(있다면)
        if (serverUserId == null && Array.isArray(members)) {
          const byNick = (members as any[]).find(m => (m.nickname && m.nickname === p.identity));
          if (byNick) {
            serverUserId = Number(byNick.userId ?? byNick.id);
          }
        }

        // 닉네임→userId API 조회 (캐시/비동기)
        if (serverUserId == null) {
          const cached = idByNickname[p.identity];
          if (typeof cached === 'number') {
            serverUserId = cached;
          } else {
            queueResolveUserId(p.identity);
          }
        }
      }

      const displayUserId = serverUserId != null ? String(serverUserId) : p.identity;

      list.push({
        participantIdentity: p.identity,
        track:
          camPub && camPub.isSubscribed && !camPub.isMuted
            ? (camPub.videoTrack as RemoteVideoTrack)
            : null,
        audioTrack:
          audioPub && audioPub.isSubscribed && !audioPub.isMuted
            ? (audioPub.audioTrack as RemoteAudioTrack)
            : null,
        friendStatus: currentFriendStatus,
        speaking: p.isSpeaking === true,
        userId: displayUserId,       // UI 키
        serverUserId: serverUserId,  // 서버로 보낼 값
      });
    });

    setRemotePlayers(list);
  };

  useEffect(() => {
  if (!room) return;

  refreshPlayers();

  const handleRefresh = () => refreshPlayers();
  const handleActive = (speakers: typeof room.activeSpeakers) => {
    setSpeakingIds(new Set(speakers.map((p) => p.identity)));
    setAudioLevelMap(
      Object.fromEntries(speakers.map((p) => [p.identity, p.audioLevel ?? 0]))
    );
  };

  // ✅ ActiveSpeakersChanged는 여기서 제외 (중복 처리 방지)
  const baseEvents = [
    RoomEvent.ParticipantConnected,
    RoomEvent.ParticipantDisconnected,
    RoomEvent.TrackSubscribed,
    RoomEvent.TrackUnsubscribed,
    RoomEvent.TrackMuted,
    RoomEvent.TrackUnmuted,
  ] as const;

  baseEvents.forEach((e) => room.on(e, handleRefresh));
  room.on(RoomEvent.ActiveSpeakersChanged, handleActive);

  return () => {
    baseEvents.forEach((e) => room.off(e, handleRefresh));
    room.off(RoomEvent.ActiveSpeakersChanged, handleActive);
  };
}, [room]); // ✅ room만 의존

  /* WS 메시지 수신 */
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      let msg: wsMessage;
      try { msg = JSON.parse(e.data); } catch { return; }
      if ('state' in msg) {
        switch (msg.state) {
          case 'GAME_READY': {
            const { readyCount: newReadyCount, userId, ready } =
              (msg as GameReadyResponse).data;

            if (typeof newReadyCount === 'number') {
              setReadyCount(newReadyCount);
            }
            if (typeof userId === 'number' && typeof ready === 'boolean') {
              setReadyMap(prev => ({ ...prev, [String(userId)]: ready }));
            } else {
              console.warn('GAME_READY 응답에 userId 또는 ready 정보가 없습니다:', (msg as GameReadyResponse).data);
            }
            break;
          }
          case 'GAME_START': {
            // 게임 시작 시 멤버 디렉터리 구성
            const userInfoMap = new Map<number, string>();

            // ✅ 브로드캐스트를 받은 모든 클라이언트도 동일 정원값 저장
            if (roomId) {
              try { sessionStorage.setItem(`maxMemberCount_${roomId}`, String(maxMemberCount)); } catch {}
            }

            if (roomInfo?.members && Array.isArray(roomInfo.members)) {
              const bulk: Array<{ userId: number; nickname?: string; profileImage?: string }> = [];

              roomInfo.members.forEach((member: any, index: number) => {
                const userIdRaw = member.userId ?? member.id;
                const nickname = member.nickname ?? member.identity;
                const profileImage = member.profileImage ?? '';

                if (userIdRaw && nickname) {
                  const userId = Number(userIdRaw);
                  userInfoMap.set(userId, nickname);
                  bulk.push({ userId, nickname, profileImage });
                } else {
                  console.warn(`GAME_START: 멤버 ${index}에서 userId 또는 nickname 누락`, { userIdRaw, nickname, member });
                }
              });

              // 전역 디렉터리에 반영
              upsertMany(bulk);
            } else {
              console.warn('GAME_START: roomInfo.members가 없거나 배열이 아님', roomInfo?.members);
            }

            // navigate(`/countdown/${roomId}`, {
            //   state: {
            //     userInfoMap: Object.fromEntries(userInfoMap),
            //     members: roomInfo?.members || []
            //   },
            // });
            break;
          }

          case 'GAME_KEYWORD_IMGPATH': {
            const { keywordName, imagePath } =
              (msg as GameKeywordImgResponse).data;

            const userInfoMap = new Map<number, string>();
            if (roomInfo?.members && Array.isArray(roomInfo.members)) {
              const bulk: Array<{ userId: number; nickname?: string; profileImage?: string }> = [];
              roomInfo.members.forEach((member: any) => {
                const userIdRaw = member.userId ?? member.id;
                const nickname = member.nickname ?? member.identity;
                const profileImage = member.profileImage ?? '';
                if (userIdRaw && nickname) {
                  const userId = Number(userIdRaw);
                  userInfoMap.set(userId, nickname);
                  bulk.push({ userId, nickname, profileImage });
                }
              });
              upsertMany(bulk);
            }

            navigate(`/countdown/${roomId}`, {
              state: {
                keywordName,
                aiPath: imagePath,
                userInfoMap: Object.fromEntries(userInfoMap),
                members: roomInfo?.members || []
              },
            });
            break;
          }
          case 'ROOM_CHANGE': {
            const roomChangeData = (msg as RoomChangeResponse as any).data;
            const normalized = normalizeMembers(roomChangeData?.members);
            
            // maxMemberCount가 포함되어 있다면 업데이트
            if (roomChangeData?.maxMemberCount && typeof roomChangeData.maxMemberCount === 'number') {
              console.log('[WaitingRoomPage] ROOM_CHANGE에서 maxMemberCount 업데이트:', roomChangeData.maxMemberCount);
              setMaxMemberCount(roomChangeData.maxMemberCount);
              if (roomId) {
                try { sessionStorage.setItem(`maxMemberCount_${roomId}`, String(roomChangeData.maxMemberCount)); } catch {}
              }
            }
            
            setRoomInfo(prev => {
              if (!prev) return prev;
              return {
                ...prev,
                title: roomChangeData.title ?? prev.title,
                password: roomChangeData.password ?? prev.password,
                discussionTime: roomChangeData.discussionTime ?? prev.discussionTime,
                maxRounds: roomChangeData.maxRounds ?? prev.maxRounds,
                members: normalized ?? prev.members,
                maxMemberCount: roomChangeData.maxMemberCount ?? prev.maxMemberCount,
              };
            });
            break;
          }
          case 'ROOM_USER': {
            const { id, host, leave } = (msg as any).data || {};
            const targetIdStr = String(id);
            setRoomInfo((prev) => {
              if (!prev) return prev;
              let nextMembers = (prev.members as any[]).map((m) => ({
                userId: String(m.userId ?? m.id),
                isHost: Boolean(m.isHost ?? m.host),
                nickname: m.nickname ?? m.identity ?? `User ${m.userId ?? m.id}`,
                profileImage: m.profileImage ?? '',
              }));
              if (leave === true) {
                nextMembers = nextMembers.filter((m) => String(m.userId) !== targetIdStr);
              } else {
                nextMembers = nextMembers.map((m) => {
                  const isTarget = String(m.userId) === targetIdStr;
                  return { ...m, isHost: isTarget ? Boolean(host) : false };
                });
              }
              return { ...prev, members: nextMembers };
            });
            break;
          }
          case 'ROOM_DELETE': {
            leaveRoom();
            navigate('/main');
            break;
          }
          case 'ROOM_KICK': {
            const kickData = (msg as RoomKickResponse).data;

            if (kickData === '추방했습니다.') {
              showInfoModal('사용자를 추방했습니다.');
            } else if (kickData === '추방당했습니다.') {
              // 나가기 처리
              if (ws && ws.readyState === WebSocket.OPEN) {
                try {
                  ws.send(JSON.stringify({ type: 'ROOM_LEAVE' }));
                } catch (e) {
                  console.warn('ROOM_LEAVE 전송 실패(무시 가능):', e);
                }
              }
              leaveRoom();
              navigate('/main');
              setTimeout(() => {
                showInfoModal('방에서 추방되었습니다.');
              }, 0);
            }
            break;
          }

          // ✅ 정원 관련 패킷 수신 처리
          case 'ROOM_JOIN': {
            const info: any = (msg as any).data;
            console.log('[WaitingRoomPage] ROOM_JOIN 응답:', info);
            
            // ✅ memberReads 정보를 파싱해서 readyMap에 반영
            if (info?.memberReads && Array.isArray(info.memberReads)) {
              console.log('[WaitingRoomPage] memberReads 파싱:', info.memberReads);
              const newReadyMap: Record<string, boolean> = {};
              
              info.memberReads.forEach((memberRead: any) => {
                if (typeof memberRead.id === 'number' && typeof memberRead.ready === 'boolean') {
                  newReadyMap[String(memberRead.id)] = memberRead.ready;
                }
              });
              
              setReadyMap(newReadyMap);
              console.log('[WaitingRoomPage] readyMap 업데이트됨:', newReadyMap);
            }
            
            if (typeof info?.maxMemberCount === 'number') {
              console.log('[WaitingRoomPage] maxMemberCount 설정됨:', info.maxMemberCount);
              setMaxMemberCount(info.maxMemberCount);
              if (roomId) {
                try { sessionStorage.setItem(`maxMemberCount_${roomId}`, String(info.maxMemberCount)); } catch {}
              }
            } else {
              console.warn('[WaitingRoomPage] maxMemberCount 정보 없음, 기본값 사용:', 1 + GRID_SLOTS);
              setMaxMemberCount(1 + GRID_SLOTS);
            }
            break;
          }
          case 'ROOM_MAX_MEMBER_CHANGE': {
            const payload: any = (msg as any).data;
            console.log('[WaitingRoomPage] ROOM_MAX_MEMBER_CHANGE 응답:', payload);
            
            if (typeof payload === 'number') {
              console.log('[WaitingRoomPage] maxMemberCount 직접 변경:', payload);
              setMaxMemberCount(payload);
              if (roomId) { try { sessionStorage.setItem(`maxMemberCount_${roomId}`, String(payload)); } catch {} }
            } else if (payload && typeof payload.maxMembers === 'number') {
              console.log('[WaitingRoomPage] maxMemberCount 객체에서 변경:', payload.maxMembers);
              setMaxMemberCount(payload.maxMembers);
              if (roomId) { try { sessionStorage.setItem(`maxMemberCount_${roomId}`, String(payload.maxMembers)); } catch {} }
            } else {
              console.warn('[WaitingRoomPage] ROOM_MAX_MEMBER_CHANGE: 유효하지 않은 payload:', payload);
            }
            break;
          }

          // ★★★ 중복이었던 GAME_NAVIGATION을 하나로 합침
          case 'GAME_NAVIGATION': {
            if ((msg as any).data === '안내창') {
              setShowRule(true);
            }
            break;
          }

          default:
            break;
        }
      }
    };
    ws?.addEventListener('message', onMsg);
    return () => ws?.removeEventListener('message', onMsg);
  }, [navigate, roomId, ws, setRoomInfo, leaveRoom, roomInfo?.roomId, upsertMany, maxMemberCount]);

  /* 액션들 */
  const toggleReady = () => {
    const me = myIdStr;
    const next = !readyMap[me];

    const payload: GameReadyRequest = {
      type: 'GAME_READY',
      data: { userId: myUserId!, ready: next },
    };

    ws?.send(JSON.stringify(payload));

    // 로컬 즉시 반영(서버 브로드캐스트가 다시 동일 값으로 덮어쓰기 때문에 안전)
    setReadyMap((p) => ({ ...p, [me]: next }));
  };

  const handleStart = () => {
    if (!(isHost || isAlone)) return;

    // ✅ 게임 시작 전, 현재 정원을 세션에 저장 → 게임룸에서 X 적용
    if (roomId) {
      try { sessionStorage.setItem(`maxMemberCount_${roomId}`, String(maxMemberCount)); } catch {}
    }

    ws?.send(JSON.stringify({ type: 'GAME_START' }));
  };

  const handleEditRoom = (setting: RoomSetting) => {
    if (ws?.readyState === WebSocket.OPEN && roomId) {
      const payload: RoomChangeRequest = { type: 'ROOM_CHANGE', data: setting };
      ws.send(JSON.stringify(payload));
    }
    if (roomInfo) {
      roomInfo.title          = setting.title;
      roomInfo.password       = setting.password ?? '';
      roomInfo.discussionTime = setting.discussionTime;
      roomInfo.maxRounds      = setting.maxRounds;
    }
    setShowSetting(false);
  };

  const handleLeave = () => {
    leaveRoom();
    ws?.send(JSON.stringify({ type: 'ROOM_LEAVE' }));
    navigate('/main');
  };

  const handleVolumeChange = (userId: string, volume: number) => {
    setVolumeMap((prev) => ({ ...prev, [userId]: volume }));
  };

  useEffect(() => {
    if (!user?.userId) return;
    (async () => {
      try {
        const friendList = await fetchFriendList(user.userId);
        const statusMap: Record<string, FriendStatus> = {};
        friendList.forEach(f => statusMap[String(f.friendId)] = 'friend');
        setFriendStatusMap(statusMap);
      } catch (e) { /* ignore */ }
    })();
  }, [user?.userId]);

  // 귓속말(그대로)
  const handleWhisper = (targetUserId: string) => {
    const targetPlayer = remotePlayers.find(p => p.userId === targetUserId || p.participantIdentity === targetUserId);
    if (!targetPlayer) return;
    const whisperCommand = `/귓속말 ${targetPlayer.participantIdentity} `;
    const whisperEvent = new CustomEvent('insertWhisperCommand', { detail: { command: whisperCommand }});
    window.dispatchEvent(whisperEvent);
  };

  // ★ 강퇴: serverUserId 우선, 없으면 즉시 조회 시도
  const handleKick = async (targetUserId: string) => {
    if (!isHost) {
      showInfoModal('방장만 강퇴할 수 있습니다.');
      return;
    }

    const targetPlayer = remotePlayers.find(p => p.userId === targetUserId || p.participantIdentity === targetUserId);
    if (!targetPlayer) {
      showInfoModal('강퇴할 플레이어를 찾을 수 없습니다.');
      return;
    }

    // 🔽 window.confirm 대신 ConfirmModal 사용
    setConfirmMessage(`정말 ${targetPlayer.participantIdentity}님을 강퇴하시겠습니까?`);
    setShowConfirmModal(true);

    confirmActionRef.current = async () => {
      let idToKick: number | null = targetPlayer.serverUserId;

      // 아직 못 찾았으면 즉시 닉네임 조회 시도
      if (idToKick == null && !isDigits(targetUserId)) {
        try {
          const res = await axios.get(`${API_BASE}/api/v1/user/find`, {
            params: { nickname: targetPlayer.participantIdentity },
            withCredentials: true,
          });
          const uid = res?.data?.userId;
          if (typeof uid === 'number') {
            idToKick = uid;
            // 캐시 갱신
            setIdByNickname(prev => ({ ...prev, [targetPlayer.participantIdentity]: uid }));
          }
        } catch (e) {
          // 무시하고 아래 안내
        }
      }

      if (idToKick == null) {
        showInfoModal(
          '해당 사용자의 ID를 아직 확인하지 못했습니다.\n' +
          '잠시 후 다시 시도하거나, 닉네임→ID 조회 권한/엔드포인트 접근성을 확인하세요.'
        );
        setShowConfirmModal(false);
        return;
      }

      const kickPayload: RoomKickRequest = { type: 'ROOM_KICK', data: { userId: idToKick } };
      ws?.send(JSON.stringify(kickPayload));
      setShowConfirmModal(false);
    };
  };

  // ✅ 방장만: 정원 변경(닫기/열기 클릭 시 호출)
  const handleChangeMax = (nextMax: number) => {
    if (!isHost) return;

    // 이중 보호: 지금 들어온 사람 수(그리드)보다 더 줄이면 막기
    const othersCount = remotePlayers.length; // 그리드에 들어간 인원 수
    const nextBlocked = (1 + GRID_SLOTS) - nextMax;
    const rightmostOpenIndex = GRID_SLOTS - nextBlocked;
    if (othersCount > rightmostOpenIndex) return;

    console.log('[WaitingRoomPage] handleChangeMax 호출됨:', {
      nextMax,
      othersCount,
      nextBlocked,
      rightmostOpenIndex
    });
    
    setMaxMemberCount(nextMax);
    ws?.send(JSON.stringify({ type: 'ROOM_MAX_MEMBER_CHANGE', data: { maxMembers: nextMax } }));
    if (roomId) {
      try { sessionStorage.setItem(`maxMemberCount_${roomId}`, String(nextMax)); } catch {}
    }
  };

  /* 렌더 */
  return (
    <>
    <IngameLayout
      roomTitle={roomInfo?.title ?? '방 정보 불러오는 중…'}
      showRoomSettingsButton={isHost}
      onClickRoomSettings={openPopup}
    >
      <div className={styles.leftPane}>
        <div className={styles.playerGrid2}>
          <PlayerList
            players={remotePlayers
              .slice(0, 6)  
              .map(p => ({
                ...p,
                nickname: p.participantIdentity,
              }))}
            myUserId={myIdStr}
            hostUserId={hostIdStr}
            readyMap={readyMap}
            volumeMap={volumeMap}
            onToggleSound={() => {
              // 필요 시 구현
            }}
            onAddFriend={(uid) => {
              requestFriend(user!.userId, parseInt(uid))
                .then(() => showInfoModal('친구 요청을 보냈습니다.'))
                .catch(() => showInfoModal('친구 요청에 실패했습니다.'));
            }}
            onDeleteFriend={(uid: string) => {
              setConfirmMessage('정말 친구를 삭제하시겠습니까?');
              setShowConfirmModal(true);
              confirmActionRef.current = () => {
                deleteFriend(parseInt(uid))
                  .then(() => showInfoModal('친구가 삭제되었습니다.'))
                  .catch(() => showInfoModal('친구 삭제에 실패했습니다.'));
                setShowConfirmModal(false);
              };
            }}
            onKick={(uid) => handleKick(uid)}
            onWhisper={(uid) => handleWhisper(uid)}
            onChangeVolume={(uid, v) => setVolumeMap(prev => ({ ...prev, [uid]: v }))}
            speakingIds={speakingIds}
            audioLevelMap={audioLevelMap}
            // 🔽 추가된 3개 prop
            maxMemberCount={maxMemberCount}
            amIHost={isHost}
            onChangeMax={handleChangeMax}
          />
        </div>

        {/* 채팅 */}
        <div className={styles.chatWrapper}>
          <ChatArea />
        </div>
      </div>

      <div className={styles.rightPane}>
        {/* 내 캠 (왼쪽 플레이어 6칸 높이와 동일) */}
        <div className={styles.myCameraWrapper}>
          {localTrack ? (
          <MyCamera
            track={localTrack}
            participantIdentity={user?.nickname ?? myIdStr}
            micOn={micOn}
            camOn={camOn}
            isReady={readyMap[myIdStr] || false}
            isHost={isHost}
            onToggleMic={async () => {
              await room?.localParticipant.setMicrophoneEnabled(!micOn);
              setMicOn(room?.localParticipant.isMicrophoneEnabled ?? true);
            }}
            onToggleCam={async () => {
              await room?.localParticipant.setCameraEnabled(!camOn);
              setCamOn(!camOn);
            }}
             speaking={room?.localParticipant.isSpeaking ?? false} 
          />
          ) : (
            <div style={{
              height: '364.5px',          // 플레이어 6칸과 동일하게!
              minHeight: '364.5px',
              width: '99%',
              background: '#f5f5f5',    // 또는 '#000' 등, 원하는 색상
              borderRadius: '8px',
              border: '2px solid #ccc',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
            </div>
          )}
        </div>

        {/* 버튼 */}
        <div className={styles.buttonArea}>
          <div className={styles.buttonGrid}>
            <div className={styles.leftButton}>
              {(isHost || isAlone) ? (
                <button
                  onClick={handleStart}
                  disabled={!isAlone && !everyoneReady}
                  className={styles.actionButton}
                  style={{ 
                    height: '106px',
                    backgroundColor: (!isAlone && !everyoneReady) ? '#ccc' : '#B02C1B',
                    color: (!isAlone && !everyoneReady) ? '#888' : '#fff',
                    cursor: (!isAlone && !everyoneReady) ? 'not-allowed' : 'pointer'
                  }}
                >
                  🟢 START
                </button>
              ) : (
                <button
                  onClick={toggleReady}
                  className={styles.actionButton}
                  style={{ 
                    height: '106px',
                    backgroundColor: readyMap[myIdStr] ? '#B02C1B' : '#fff',
                    color: readyMap[myIdStr] ? '#fff' : '#B02C1B',
                    cursor: 'pointer',
                  }}
                >
                  {readyMap[myIdStr] ? '🟢 READY' : '🟡 READY'}
                </button>
              )}
            </div>

            <div className={styles.rightButtons}>
              <button
                ref={inviteBtnRef}
                onClick={() => setInvitePanelOpen(o => !o)}
                className={styles.actionButton}
                style={{
                  backgroundColor: '#FFECD4',
                  color: '#B02C1B',
                  cursor: 'pointer',
                }}
              >
              ✉️ 초대하기
              </button>
              <button 
                onClick={handleLeave} 
                className={styles.actionButton}
                style={{
                  backgroundColor: '#fff',
                  color: '#B02C1B',
                  cursor: 'pointer',
                }}
              >
                ❌ 나가기
              </button>
            </div>
          </div>
          <FriendInvitePanel
            open={invitePanelOpen}
            onClose={() => setInvitePanelOpen(false)}
          />
        </div>
        {/* Rule 이미지 */}
        {showRule && (
          <div className={styles.ruleOverlay}>
            <img
              src={ruleImage}
              alt="게임 규칙"
              className={styles.ruleImage}
            />
          </div>
        )}
      </div>
    </IngameLayout>
      {/* 방 설정 팝업 */}
      {showSetting && (
        <RoomSettingPopup
          onClose={() => setShowSetting(false)}
          onCreateRoom={handleEditRoom}
          initialValue={initSetting}
          mode="edit"
        />
      )}

      {/* 안내창 */}
      {showModal && (
        <InfoMessageModal
          message={modalMessage}
          onClose={() => setShowModal(false)}
        />
      )}

      {showConfirmModal && (
        <ConfirmModal
          message={confirmMessage}
          onConfirm={() => {
            if (confirmActionRef.current) confirmActionRef.current();
          }}
          onCancel={() => setShowConfirmModal(false)}
          title="확인"
          confirmText="확인"
          cancelText="취소"
        />
      )}
    </>
  );
};

export default WaitingRoomPage;
