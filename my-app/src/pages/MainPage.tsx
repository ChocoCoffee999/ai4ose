// src/pages/MainPage.tsx
import React, { useCallback, useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useWebSocket } from '@/context/websocket/useWebSocket';
import { useRoom } from '@/context/room/RoomProvider';
import RoomList from '@/features/RoomList';
import styles from '@/css/MainPage.module.css';
import modalStyles from '@/css/FriendInviteModal.module.css';
import logoImg from '@/assets/ai4ose_logo.png';
import mascotImg from '@/assets/캐릭터_초록.png';
import searchIcon from '@/assets/search_icon.png';
import refreshIcon from '@/assets/newpage_icon.png';
import friendIcon from '@/assets/friend_icon.png';
import volumeIcon from '@/assets/Volume_icon.png';
import defaultProfile from '@/assets/default_profile.png';
import RoomSettingPopup from '@/features/RoomSettingPopup';
import InfoMessageModal from '@/features/InfoMessageModal';
import PasswordInputModal from '@/features/PasswordInputModal';
import FriendPanel from '@/features/FriendPanel';
import TotalChat from '@/features/TotalChat';
import SoundToggle from '@/features/SoundToggle';
import ProfileToggle from '@/features/ProfileToggle';
import type { Room, RoomSetting } from '@/types/room';
import type { wsMessage, FriendInviteResponse, RoomPasswordResponse, FriendInvitePermitRequest } from '@/types/wsMessage';
import { useAuth } from '@/context/auth/useAuth';
import { logout as apiLogout, getUserInfo } from '@/api/auth';
import { getSafeProfileImageUrl, handleImageError } from '@/utils/imageUtils';
import type { User } from '@/types/auth';
import { useToggleManager } from '@/hooks/useToggleManager';

const MainPage: React.FC = () => {
  // 방 생성 팝업
  const [showPopup, setShowPopup] = useState(false);
  // 서버로 받은 방 목록
  const [rooms, setRooms] = useState<Room[]>([]);
  // 방 참가 안내 메시지
  const [joinInfoMessage, setJoinInfoMessage] = useState<string | null>(null);
  // 서버 일반 안내 메시지
  const [infoModalMessage, setInfoModalMessage] = useState<string | null>(null);
  // 방 참가 시 비밀번호 입력 필요할 경우 저장
  const [pwInputRoom, setPwInputRoom] = useState<{ roomId: string; roomTitle: string } | null>(null);
  // 토글 상태 관리
  const { toggleStates, openOnly, closeToggle } = useToggleManager({ // 토글 한개만 열리게 하는 부분
    initialStates: {
      friendPanel: false,
      profileToggle: false,
      soundToggle: false
    }
  });
  
  const friendButtonRef = useRef<HTMLButtonElement>(null);
  // 프로필 정보 (버튼 이미지용)
  const [myProfile, setMyProfile] = useState<User | null>(null);
  // 방 제목 검색어
  const [roomTitleSearchQuery, setRoomTitleSearchQuery] = useState('');
  // 입력 중인 검색어 (버튼 클릭 시에만 적용)
  const [roomTitleSearchInput, setRoomTitleSearchInput] = useState('');

  // 친구 초대 데이터 및 상태
  const [inviteData, setInviteData] = useState<{ inviteId: number; nickName: string } | null>(null);
  const [pendingInviteId, setPendingInviteId] = useState<number | null>(null);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { user, setUser } = useAuth();
  const userId = user?.userId;
  const ws = useWebSocket();
  const { setRoomInfo } = useRoom();

  // WebSocket 연결 후 방 목록 요청
  useEffect(() => {
    if (!ws || userId === null) return;

    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'ROOM_LIST' }));
    } else {
      const onOpen = () => {
        ws.send(JSON.stringify({ type: 'ROOM_LIST' }));
        ws.removeEventListener('open', onOpen);
      };
      ws.addEventListener('open', onOpen);
      return () => ws.removeEventListener('open', onOpen);
    }
  }, [ws, userId]);

  // WebSocket 메시지 수신 처리
  useEffect(() => {
    if (!ws) return;

    const onMessage = (event: MessageEvent) => {
      try {
        const msg = JSON.parse(event.data) as wsMessage;

        if ('state' in msg) {
          switch (msg.state) {
            case 'ROOM_LIST':
              if (Array.isArray(msg.data)) {
                setRooms(msg.data);
                setJoinInfoMessage(null);
              }
              break;

            case 'INFORMATION':
              if (typeof msg.data === 'string') {
                if (msg.data.trim() === '방목록이 없습니다.') return;
                setInfoModalMessage(msg.data);
                if (msg.data.trim() === '로그인이 안되어있습니다.') {
                  navigate('/login');
                }
              }
              break;

            case 'ROOM_JOIN':
              setRoomInfo(msg.data);
              navigate(`/waiting-room/${msg.data.roomId}`);
              setJoinInfoMessage(null);
              break;

            case 'FRIEND_INVITE': {
              // 친구 초대 수신
              const invite: FriendInviteResponse = msg;
              setInviteData(invite.data);
              break;
            }

            case 'ROOM_PASSWORD': {
              // 방 비밀번호 여부 응답
              const res: RoomPasswordResponse = msg;
              if (res.data.password) {
                // 비밀번호 필요 → 모달 열기
                setPasswordModalOpen(true);
              } else {
                // 비밀번호 없음 → 즉시 초대 수락 전송
                if (pendingInviteId) {
                  const permitReq: FriendInvitePermitRequest = {
                    type: 'FRIEND_INVITE_PERMIT',
                    data: { inviteId: pendingInviteId }
                  };
                  ws?.send(JSON.stringify(permitReq));
                  setInviteData(null);
                  setPendingInviteId(null);
                }
              }
              break;
            }

            default:
              break;
          }
        }
      } catch {
        // 파싱 실패는 무시
      }
    };

    ws.addEventListener('message', onMessage);
    return () => ws.removeEventListener('message', onMessage);
  }, [ws, navigate, setRoomInfo, pendingInviteId]);

  // 15초마다 방 목록 갱신
  const fetchRoomList = useCallback(() => {
    if (ws && ws.readyState === WebSocket.OPEN && userId !== null) {
      ws.send(JSON.stringify({ type: 'ROOM_LIST' }));
      setJoinInfoMessage(null);
    }
  }, [ws, userId]);

  useEffect(() => {
    if (!userId) return;
    const intervalId = setInterval(fetchRoomList, 15000);
    return () => clearInterval(intervalId);
  }, [fetchRoomList, userId]);

  // 프로필 정보 로드 (버튼 이미지용 / 전역 상태로 관리 안하려고 이것 씁니다)
  useEffect(() => {
    const loadProfile = async () => {
      if (!userId) return;
      try {
        const data = await getUserInfo(userId);
        setMyProfile(data as User);
      } catch (error) {
      }
    };
    loadProfile();
  }, [user, userId]);


  // 방 생성 요청
  const handleCreateRoom = (room: RoomSetting) => {
    if (userId === null) {
      navigate('/login');
      return;
    }
    if (ws && ws.readyState === WebSocket.OPEN) {
      const data: RoomSetting = {
        title: room.title,
        discussionTime: room.discussionTime,
        maxRounds: room.maxRounds,
      };
      if (room.password && room.password.trim().length > 0) {
        data.password = room.password.trim();
      }
      ws.send(JSON.stringify({ type: 'ROOM_CREATE', data }));
      setShowPopup(false);
    }
  };

  // 방 참가 요청 (목록 클릭 시)
  const handleEnterRoom = (roomId: string) => {
    const room = rooms.find(r => r.roomId === roomId);
    if (!room) return;
    if (room.password && room.password.length > 0) {
      setPwInputRoom({ roomId: room.roomId, roomTitle: room.title || '' });
    } else {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'ROOM_JOIN', data: { roomId: room.roomId } }));
      }
    }
  };

  // 비밀번호 입력 후 방 참가
  const handleJoinWithPassword = (roomId: string, password: string) => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'ROOM_JOIN', data: { roomId, password } }));
    }
    setPwInputRoom(null);
  };

  // 초대 수락 → ROOM_PASSWORD 요청
  const handleAcceptInvite = () => {
    if (!inviteData) return;
    setPendingInviteId(inviteData.inviteId);
    ws?.send(JSON.stringify({ type: 'ROOM_PASSWORD', data: { targetId: inviteData.inviteId } }));
  };

  // 초대 거절
  const handleDeclineInvite = () => {
    setInviteData(null);
    setPendingInviteId(null);
  };

  // PasswordInputModal 제출 시 → FRIEND_INVITE_PERMIT 전송
  const handleInvitePasswordSubmit = (password: string) => {
    if (pendingInviteId) {
      const permitReq: FriendInvitePermitRequest = {
        type: 'FRIEND_INVITE_PERMIT',
        data: { inviteId: pendingInviteId, password }
      };
      ws?.send(JSON.stringify(permitReq));
    }
    setPasswordModalOpen(false);
    setInviteData(null);
    setPendingInviteId(null);
  };

  const noRoomsMessage =
    userId === null ? '로그인이 필요한 서비스입니다.' : '생성된 방이 없습니다. 방을 생성해주세요.';

  const visibleRooms = useMemo(() => {
    const normalizedQuery = roomTitleSearchQuery.trim().toLowerCase();
    if (normalizedQuery.length === 0) return rooms;
    return rooms.filter(room => (room.title ?? '').toLowerCase().includes(normalizedQuery));
  }, [rooms, roomTitleSearchQuery]);

  return (
    <div className={styles.page}>
      <div className={styles.background} />
      <div className={styles.centerArea}>
        <div className={styles.leftColumn}>
          <img src={logoImg} alt="logo" className={styles.logo} />
          <img src={mascotImg} alt="mascot" className={styles.mascot} />

          <div className={styles.topBar}>
            <div className={styles.toggles}>
                             <button
                 className={`${styles.toggleButton} toggleButton`}
                 onClick={() => openOnly('soundToggle')} // 토글 한개만 열리게 하는 openOnly
                 aria-label="사운드"
               >
                 <img className={styles.icon} src={volumeIcon} alt="sound" />
               </button>
               <button
                 ref={friendButtonRef}
                 className={`${styles.toggleButton} toggleButton`}
                 onClick={() => openOnly('friendPanel')} // 토글 한개만 열리게 하는 openOnly
                 aria-label="친구"
               >
                 <img className={styles.icon} src={friendIcon} alt="friend" style={{ borderRadius: '0%' }}/>
               </button>
               <button
                 className={`${styles.toggleButton} toggleButton`}
                 onClick={() => openOnly('profileToggle')} // 토글 한개만 열리게 하는 openOnly
                 aria-label="프로필"
               >
                <img 
                  className={styles.icon} 
                  src={`${import.meta.env.VITE_API_URL}` + getSafeProfileImageUrl(myProfile?.profileImage?.profileImageUrl) || defaultProfile} 
                  alt="profile"
                  onError={(e) => {
                    handleImageError(e);
                  }}
                />
              </button>
            </div>
          </div>

                     {toggleStates.friendPanel && userId !== null && (
             <div className="togglePanel">
               <FriendPanel visible={toggleStates.friendPanel} buttonRef={friendButtonRef} />
             </div>
           )}
           {toggleStates.soundToggle && (
             <div className="togglePanel">
               <SoundToggle onClose={() => closeToggle('soundToggle')} />
             </div>
           )}
           {toggleStates.profileToggle && userId !== null && (
             <div className="togglePanel">
               <ProfileToggle
                 onEditProfile={() => {
                   closeToggle('profileToggle');
                   navigate('/profile-edit');
                 }}
                 onLogout={async () => {
                   try {
                    if (ws && ws.readyState === WebSocket.OPEN) {
                  ws.send(JSON.stringify({ type: 'LOGOUT' }));
                }

                     await apiLogout();
                   } finally {
                     setUser(null);
                     navigate('/login');
                   }
                 }}
                 onClose={() => closeToggle('profileToggle')}
               />
             </div>
           )}

          <div className={styles.contentRow}>
            <div className={styles.roomListContainer}>
              <div className={styles.roomListTopBar}>
                <div className={styles.searchGroup}>
                  <div className={styles.searchInputContainer}>
                    <input
                      className={styles.searchInput}
                      type="text"
                      placeholder="방 제목 검색"
                      value={roomTitleSearchInput}
                      onChange={(e) => setRoomTitleSearchInput(e.target.value)}
                    />
                    <button className={styles.searchButton} onClick={() => setRoomTitleSearchQuery(roomTitleSearchInput)}>
                      <img className={styles.icon} src={searchIcon} alt="search" />
                    </button>
                  </div>
                  <button className={styles.refreshButton} onClick={fetchRoomList}>
                    <img className={styles.icon} src={refreshIcon} alt="refresh" />
                  </button>
                </div>
                
                <button className={styles.primaryButton} onClick={() => setShowPopup(true)}>방만들기</button>
              </div>
              
              <div className={styles.roomListWrapper}>
                {joinInfoMessage ? (
                  <p>{joinInfoMessage}</p>
                ) : rooms.length === 0 ? (
                  <p>{noRoomsMessage}</p>
                ) : visibleRooms.length === 0 ? (
                  <p>검색 결과가 없습니다.</p>
                ) : (
                  <RoomList rooms={visibleRooms} onEnterRoom={handleEnterRoom} />
                )}
              </div>
            </div>
            <div className={styles.chatContainer}>
              <TotalChat />
            </div>
          </div>

          {showPopup && (
            <RoomSettingPopup onClose={() => setShowPopup(false)} onCreateRoom={handleCreateRoom} mode="create" />
          )}

          {infoModalMessage && (
            <InfoMessageModal message={infoModalMessage} onClose={() => setInfoModalMessage(null)} />
          )}

          {pwInputRoom && (
            <PasswordInputModal
              roomTitle={pwInputRoom.roomTitle}
              onSubmit={password => handleJoinWithPassword(pwInputRoom.roomId, password)}
              onClose={() => setPwInputRoom(null)}
            />
          )}

          {/* 친구 초대 모달 */}
          {inviteData && (
            <div className={modalStyles.modalOverlay}>
              <div className={modalStyles.modalContainer}>
                <div className={modalStyles.messageBox}>
                  <p className={modalStyles.messageText}>
                    {inviteData.nickName}님이 게임에 초대하셨습니다.
                  </p>
                </div>
                <div className={modalStyles.buttonContainer}>
                  <button onClick={handleAcceptInvite} className={modalStyles.acceptButton}>
                    수락
                  </button>
                  <button onClick={handleDeclineInvite} className={modalStyles.declineButton}>
                    거절
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 초대용 비밀번호 입력 모달 */}
          {passwordModalOpen && (
            <PasswordInputModal
              roomTitle={`${inviteData?.nickName ?? ""}님에게 초대받은 방`}
              onSubmit={handleInvitePasswordSubmit}
              onClose={() => setPasswordModalOpen(false)}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default MainPage;
