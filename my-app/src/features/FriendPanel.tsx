// features/FriendPanel.tsx
import React, { useEffect, useState, useRef, RefObject, useCallback } from 'react';
import styles from '@/css/FriendPanel.module.css';
import {
  fetchFriendList,
  fetchReceivedFriendRequests,
  fetchSentFriendRequests,
  searchUserByNickname,
  requestFriend,
  acceptFriendRequest,
  declineFriendRequest,
  deleteFriend,
} from '../api/friend';
import type { FriendInfo, FriendRequestInfo, SearchUserResult } from '../types/auth';
import FriendClickToggle from './FriendClickToggle';
import PasswordInputModal from './PasswordInputModal';
import InfoMessageModal from '@/features/InfoMessageModal';
import { useWebSocket } from '@/context/websocket/useWebSocket';
import { useAuth } from '@/context/auth/useAuth';
import type { wsMessage, FriendListResponse, FriendFollowRequest, RoomPasswordRequest, RoomPasswordResponse } from '@/types/wsMessage';
import { useLocation } from 'react-router-dom';
import ConfirmModal from '@/features/ConfirmModal';

const DEFAULT_PROFILE = '/default_profile.png';

// 탭 옵션 및 라벨 타입
type TabOption = '친구목록' | '친구신청' | '받은신청';
const tabLabels: TabOption[] = ['친구목록', '친구신청', '받은신청'];

// 친구 상태 타입
type FriendState = 'WAITING' | 'ONLINE' | 'GAMING' | 'OFFLINE';

const FriendPanel: React.FC<{ visible: boolean; buttonRef: RefObject<HTMLButtonElement | null> }> = ({ visible, buttonRef }) => {
// const FriendPanel: React.FC<{ visible: boolean }> = ({ visible }) => {
  // 현재 탭 상태
  const [tab, setTab] = useState<TabOption>('친구목록');
  // 친구 목록 데이터
  const [friends, setFriends] = useState<FriendInfo[]>([]);
  // 친구별 상태 맵 (id -> 상태)
  const [friendStates, setFriendStates] = useState<Record<number, FriendState>>({});
  // 친구 목록 로딩 및 에러 상태
  const [friendLoading, setFriendLoading] = useState(false);
  const [friendError, setFriendError] = useState<string | null>(null);
  // 스크롤 상태 관리
  const [needsScroll, setNeedsScroll] = useState(false);
  const [searchNeedsScroll, setSearchNeedsScroll] = useState(false);
  const [receivedNeedsScroll, setReceivedNeedsScroll] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const searchListRef = useRef<HTMLUListElement>(null);
  const receivedListRef = useRef<HTMLUListElement>(null);

  // 친구 검색 관련 상태
  const [searchInput, setSearchInput] = useState('');
  const [searchResults, setSearchResults] = useState<SearchUserResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // 내가 보낸 친구 신청 목록 (API로 관리)
  const [sentRequests, setSentRequests] = useState<FriendRequestInfo[]>([]);

  // 받은 친구 신청 목록 및 상태
  const [receivedRequests, setReceivedRequests] = useState<FriendRequestInfo[]>([]);
  const [receivedLoading, setReceivedLoading] = useState(false);
  const [receivedError, setReceivedError] = useState<string | null>(null);
  // 수락/거절 처리 중인 신청 ID (중복 방지용)
  const [processingId, setProcessingId] = useState<number | null>(null);

  // 우클릭 메뉴 상태 및 선택 친구 정보
  const [toggleVisible, setToggleVisible] = useState(false);
  const [toggleX, setToggleX] = useState(0);
  const [toggleY, setToggleY] = useState(0);
  const [selectedFriend, setSelectedFriend] = useState<FriendInfo | null>(null);
  const [selectedFriendState, setSelectedFriendState] = useState<FriendState | undefined>(undefined);

  // 내 상태 (온라인, 대기, 게임중 등)
  const [myState, setMyState] = useState<FriendState>('OFFLINE');

  // 비밀번호 모달 및 안내 모달 상태
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordRoomTitle] = useState('');

  const [modalMessage, setModalMessage] = useState('');
  const [showModal, setShowModal] = useState(false);
  const showInfoModal = (msg: string) => {
    setModalMessage(msg);
    setShowModal(true);
  };

  // const [showConfirm, setShowConfirm] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmMessage, setConfirmMessage] = useState('');
  const [confirmCallback, setConfirmCallback] = useState<(() => void) | null>(null);

  // 따라가기 상태
  const [followTargetId, setFollowTargetId] = useState<number | null>(null);
  const [isFollowing, setIsFollowing] = useState(false);

  // 로그인한 유저 정보
  const { user } = useAuth();
  const userId = user?.userId;

  // WebSocket 인스턴스
  const ws = useWebSocket();
  const location = useLocation();

  // 우클릭 메뉴 참조
  const toggleMenuRef = useRef<HTMLDivElement | null>(null);

  // 스크롤이 필요한지 확인하는 함수들
  const checkScrollNeeded = useCallback(() => {
    if (listRef.current) {
      const { scrollHeight, clientHeight } = listRef.current;
      setNeedsScroll(scrollHeight > clientHeight);
    }
  }, []);

  const checkSearchScrollNeeded = useCallback(() => {
    if (searchListRef.current) {
      const { scrollHeight, clientHeight } = searchListRef.current;
      setSearchNeedsScroll(scrollHeight > clientHeight);
    }
  }, []);

  const checkReceivedScrollNeeded = useCallback(() => {
    if (receivedListRef.current) {
      const { scrollHeight, clientHeight } = receivedListRef.current;
      setReceivedNeedsScroll(scrollHeight > clientHeight);
    }
  }, []);

  // 내 상태 동기화 (경로에 따른 온라인/대기 상태 등)
  useEffect(() => {
    if (location.pathname === '/main') {
      setMyState('ONLINE');
    } else if (location.pathname.startsWith('/waiting-room/')) {
      setMyState('WAITING');
    } else if (location.pathname.startsWith('/game-room/')) {
      setMyState('GAMING');
    } else {
      setMyState('OFFLINE');
    }
  }, [location.pathname]);

  // 토글 메뉴 외부 클릭 시 닫기 처리
  useEffect(() => {
    if (!toggleVisible) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (toggleMenuRef.current && toggleMenuRef.current.contains(event.target as Node)) {
        return;
      }
      setToggleVisible(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [toggleVisible]);

  // 친구 패널 열렸을 때 받은 신청 목록 호출
  useEffect(() => {
    if (!userId) return;
    if (!visible) return; // 닫혀있으면 API 호출 안 함
    fetchReceivedFriendRequests(userId)
      .then(setReceivedRequests)
      .catch(() => {
      });
  }, [visible, userId]);

  // 친구목록 탭 진입 시 친구 목록 + 상태 요청
  useEffect(() => {
    if (!userId) return;
    if (tab !== '친구목록') return;
    setFriendLoading(true);
    fetchFriendList(userId)
      .then((list) => {
        setFriends(list);
        const friendIds = list.map(friend => friend.friendId);
        const request = { type: 'FRIEND_LIST', data: { friendIds } };
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify(request));
        }
      })
      .catch(() => setFriendError('친구 목록을 불러오는데 실패했습니다.'))
      .finally(() => setFriendLoading(false));
  }, [tab, userId, ws]);

  // 친구 목록이 변경될 때마다 스크롤 상태 확인
  useEffect(() => {
    checkScrollNeeded();
  }, [friends, checkScrollNeeded]);

  // 친구신청 탭 진입 시 내 친구 목록과 보낸 친구 신청 목록을 함께 불러옴
  useEffect(() => {
    if (!userId) return;
    if (tab !== '친구신청') return;

    Promise.all([
      fetchFriendList(userId),          // 내 친구 목록
      fetchSentFriendRequests(userId)   // 내가 보낸 친구 신청 목록
    ])
      .then(([friendsList, sentList]) => {
        setFriends(friendsList);
        setSentRequests(sentList);
      })
      .catch(() => setSearchError('친구 신청 목록을 불러오는데 실패했습니다.'));
  }, [tab, userId]);

  // 검색 결과가 변경될 때마다 스크롤 상태 확인
  useEffect(() => {
    if (tab === '친구신청') {
      checkSearchScrollNeeded();
    }
  }, [searchResults, tab, checkSearchScrollNeeded]);

  // 받은 신청 탭 진입 시 받은 친구 신청 목록 불러오기
  useEffect(() => {
    if (!userId) return;
    if (tab !== '받은신청') return;
    setReceivedLoading(true);
    fetchReceivedFriendRequests(userId)
      .then(setReceivedRequests)
      .catch(() => setReceivedError('받은 신청을 불러오는데 실패했습니다.'))
      .finally(() => setReceivedLoading(false));
  }, [tab, userId]);

  // 받은 신청 목록이 변경될 때마다 스크롤 상태 확인
  useEffect(() => {
    if (tab === '받은신청') {
      checkReceivedScrollNeeded();
    }
  }, [receivedRequests, tab, checkReceivedScrollNeeded]);

  // 탭이 변경될 때마다 해당 탭의 스크롤 상태 확인
  useEffect(() => {
    // 탭 변경 후 DOM 업데이트를 위해 약간의 지연을 둠
    const timer = setTimeout(() => {
      if (tab === '친구목록') {
        checkScrollNeeded();
      } else if (tab === '친구신청') {
        checkSearchScrollNeeded();
      } else if (tab === '받은신청') {
        checkReceivedScrollNeeded();
      }
    }, 100);
    
    return () => clearTimeout(timer);
  }, [tab, checkScrollNeeded, checkSearchScrollNeeded, checkReceivedScrollNeeded]);

  // WebSocket 메시지 수신 처리
  useEffect(() => {
    if (!ws) return;
    const onMessage = (event: MessageEvent) => {
      try {
        const msg = JSON.parse(event.data) as wsMessage;
        if ('state' in msg) {
          if (msg.state === 'FRIEND_LIST' && Array.isArray(msg.data)) {
            const newStates: Record<number, FriendState> = {};
            (msg.data as FriendListResponse['data']).forEach((entry) => {
              newStates[entry.id] = entry.state;
            });
            setFriendStates(newStates);
            if (userId != null && newStates[userId]) {
              setMyState(newStates[userId]);
            }
          }
          if (msg.state === 'ROOM_PASSWORD' && (msg as RoomPasswordResponse).data) {
            const { password } = (msg as RoomPasswordResponse).data;
            if (isFollowing && followTargetId != null) {
              if (password) {
                // 비밀번호 필요한 방일 경우 모달 열기
                setShowPasswordModal(true);
              } else {
                // 비밀번호 필요 없는 방은 바로 따라가기 요청 전달
                sendFriendFollow(followTargetId);
              }
            }
          }
          if (msg.state === 'ROOM_JOIN' && msg.data) {
            if (isFollowing) {
              showInfoModal(`"${msg.data.title}" 방에 입장했습니다!`);
              setShowPasswordModal(false);
              setFollowTargetId(null);
              setIsFollowing(false);
            }
          }
        }
      } catch {
        // 메시지 파싱 실패 무시
      }
    };
    ws.addEventListener('message', onMessage);
    return () => ws.removeEventListener('message', onMessage);
  }, [ws, userId, isFollowing, followTargetId]);

  // 친구 검색 폼 제출
  const handleSearch = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!searchInput) return;
    setSearchLoading(true);
    setSearchError(null);
    try {
      const res = await searchUserByNickname(searchInput);
      const filtered = res.filter(u => u.userId !== userId);
      setSearchResults(filtered);
    } catch {
      setSearchError('검색에 실패했습니다.');
    } finally {
      setSearchLoading(false);
    }
  };

  // 친구 요청 요청
  const handleRequest = async (receiverId: number) => {
    if (!userId) return;
    setRequestingId(receiverId);
    try {
      await requestFriend(userId, receiverId);
      // 보낸 신청 목록 갱신
      const updatedSent = await fetchSentFriendRequests(userId);
      setSentRequests(updatedSent);
    } finally {
      setRequestingId(null);
    }
  };

  // 친구 요청 수락
  const handleAccept = async (requestId: number) => {
    setProcessingId(requestId);
    try {
      await acceptFriendRequest(requestId);
      if (userId) {
        fetchReceivedFriendRequests(userId).then(setReceivedRequests);
      }
    } finally {
      setProcessingId(null);
    }
  };

  // 친구 요청 거절
  const handleDecline = async (requestId: number) => {
    setProcessingId(requestId);
    try {
      await declineFriendRequest(requestId);
      if (userId) {
        fetchReceivedFriendRequests(userId).then(setReceivedRequests);
      }
    } finally {
      setProcessingId(null);
    }
  };

  // 친구 삭제
  const handleDelete = (friendId: number) => {
    setConfirmMessage('정말 친구를 삭제하시겠습니까?');
    setShowConfirmModal(true);
    setConfirmCallback(() => async () => {
      try {
        await deleteFriend(friendId);
        if (userId) {
          const updated = await fetchFriendList(userId);
          setFriends(updated);
        }
        setToggleVisible(false);
      } catch {
        setShowInfoModal(true); // 안내 모달로 에러 안내
        // setInfoMessage('삭제 중 오류가 발생했습니다.');
      }
        setShowConfirmModal(false); // 모달 닫기
    });
  };

  // 따라가기 요청 (ROOM_PASSWORD 확인)
  const handleFollowClick = () => {
    if (!selectedFriend) return;
    const targetId = selectedFriend.friendId;
    setIsFollowing(true);
    setFollowTargetId(targetId);
    const req: RoomPasswordRequest = { type: 'ROOM_PASSWORD', data: { targetId } };
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(req));
    setToggleVisible(false);
  };

  // 귓속말 클릭 핸들러
  const handleWhisperClick = () => {
    if (!selectedFriend) return;
    
    // 채팅 입력 필드에 귓속말 명령어 자동 입력
    const whisperCommand = `/귓속말 ${selectedFriend.friendNickname} `;
    
    // 전역 이벤트를 통해 채팅 입력 필드에 명령어 전달
    const whisperEvent = new CustomEvent('insertWhisperCommand', {
      detail: { command: whisperCommand }
    });
    window.dispatchEvent(whisperEvent);
    
    setToggleVisible(false);
  };

  // FriendFollowRequest 요청 (비밀번호 포함 가능)
  const sendFriendFollow = (targetId: number, password?: string) => {
    const req: FriendFollowRequest = { type: 'FRIEND_FOLLOW', data: { targetId } };
    if (password) req.data.password = password;
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(req));
  };

  // 비밀번호 모달 제출 처리
  const handlePasswordSubmit = (password: string) => {
    if (followTargetId == null) return;
    sendFriendFollow(followTargetId, password);
    setShowPasswordModal(false);
  };

  // 우클릭 메뉴 열기
  const handleContextMenu = (e: React.MouseEvent<HTMLLIElement>, friend: FriendInfo) => {
    e.preventDefault();
    setToggleX(e.clientX);
    setToggleY(e.clientY);
    setSelectedFriend(friend);
    setSelectedFriendState(friendStates[friend.friendId]);
    setToggleVisible(true);
  };

  // 따라가기 버튼 활성화 여부: 친구 상태 WAITING, 내 상태 ONLINE
  const canFollow = Boolean(selectedFriend && selectedFriendState === 'WAITING' && myState === 'ONLINE');
  const canDelete = Boolean(selectedFriend);
  // 귓속말 버튼 활성화 여부: 친구가 온라인 상태가 아닐 때만 비활성화
  const canWhisper = Boolean(selectedFriend && selectedFriendState !== 'OFFLINE');

  // 요청 중 상태 (로딩 UI 적용용)
  const [, setRequestingId] = useState<number | null>(null);

  return (
    <div className={styles.panel}>
      {/* 탭 바 */}
      <div className={styles.tabs}>
        {tabLabels.map((label) => (
          <button
            key={label}
            onClick={() => setTab(label)}
            className={`${styles.tabButton} ${tab === label ? styles.tabActive : ''}`}
          >
            {label}
            {label === '받은신청' && receivedRequests.length > 0 && (
              <span style={{
                marginLeft: 6,
                color: 'red',
                fontWeight: 700
              }}>
                ({receivedRequests.length})
              </span>
            )}
          </button>
        ))}
      </div>

      {/* 탭 내용 */}
      {tab === '친구목록' && (
        <>
          {friendLoading && <p>로딩 중...</p>}
          {friendError && <p style={{ color: 'red' }}>{friendError}</p>}
          {!friendLoading && friends.length === 0 && (
            <div className={styles.content}>
              <div className={styles.helperText}>친구가 없습니다.</div>
            </div>
          )}
          {friends.length > 0 && (
          <div className={styles.content}>
          <div className={styles.scrollWrap}>
          <ul 
            ref={listRef}
            className={`${styles.list} ${!needsScroll ? styles.noScroll : ''}`}
          >
            {friends.map((friend) => (
              <li
                key={friend.friendId}
                onContextMenu={(e) => handleContextMenu(e, friend)}
                className={styles.listItem}
                title="우클릭 시 메뉴"
              >
                <span className={`${styles.presence} ${friendStates[friend.friendId] === 'ONLINE' ? styles.online : styles.offline}`} />
                <img
                  src={`${import.meta.env.VITE_API_URL}` + friend.profileImage?.profileImageUrl || DEFAULT_PROFILE}
                  alt="프로필"
                  className={styles.avatar}
                  onError={(e) => {
                    e.currentTarget.src = DEFAULT_PROFILE;
                  }}
                />
                <span className={styles.nickname}>{friend.friendNickname}</span>
              </li>
            ))}
          </ul>
          <div className={`${styles.rail} ${!needsScroll ? styles.hidden : ''}`} aria-hidden="true">
            <div className={styles.arrowUp} />
            <div className={styles.track} />
            <div className={styles.arrowDown} />
          </div>
          </div>
          </div>
          )}
        </>
      )}

{tab === '친구신청' && (
  <>
    {/* 친구 검색 폼 */}
    <div className={styles.content}>
      <form onSubmit={handleSearch} className={styles.searchBar}>
        <input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="닉네임검색"
          className={styles.searchInput}
        />
        <button type="submit" className={styles.searchBtn} aria-label="검색" />
      </form>

      {searchLoading && <p>검색 중...</p>}
      {searchError && <p style={{ color: 'red' }}>{searchError}</p>}

      {searchResults.length > 0 ? (
        <div className={styles.scrollWrap}>
          <ul 
            ref={searchListRef}
            className={`${styles.list} ${!searchNeedsScroll ? styles.noScroll : ''}`}
          >
            {searchResults.map((user) => {
              // dev-fe 기능 주입: 친구/신청 여부 판단
              const isFriend = friends.some((f) => f.friendId === user.userId);
              const isRequested = sentRequests.some(r => r.friendId === user.userId);
              
              return (
                <li
                  key={user.userId}
                  className={styles.listItem}
                  title="클릭해서 친구추가"
                >
                  <span className={`${styles.presence} ${styles.offline}`} />
                  <img
                    src={`${import.meta.env.VITE_API_URL}` + user.profileImage?.profileImageUrl || DEFAULT_PROFILE}
                    alt="프로필"
                    className={styles.avatar}
                    onError={(e) => {
                      e.currentTarget.src = DEFAULT_PROFILE;
                    }}
                  />
                  <span className={styles.nickname}>{user.nickname}</span>

                  {/* 버튼/상태 영역 - 스타일은 HEAD 유지, 로직은 dev-fe 반영 */}
                  {isFriend ? (
                    <span className={styles.badgeFriend}>이미친구</span>
                  ) : isRequested ? (
                    <button
                      disabled
                      className={styles.requestBtnDone}
                      aria-label="신청완료"
                    >
                      신청완료
                    </button>
                  ) : (
                    <button
                      disabled={searchLoading}
                      onClick={() => handleRequest(user.userId)}
                      className={styles.requestBtn}
                    >
                      신청
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

          {/* 커스텀 스크롤 UI 유지 */}
          <div className={`${styles.rail} ${!searchNeedsScroll ? styles.hidden : ''}`} aria-hidden="true">
            <div className={styles.arrowUp} />
            <div className={styles.track} />
            <div className={styles.arrowDown} />
          </div>
        </div>
      ) : (
        <div className={styles.list}>
          {!searchLoading && searchInput && (
            <div className={styles.helperText}>검색 결과 없음</div>
          )}
        </div>
      )}
    </div>
  </>
)}


      {tab === '받은신청' && (
        <>
          {receivedLoading && <p>로딩 중...</p>}
          {receivedError && <p style={{ color: 'red' }}>{receivedError}</p>}
          {receivedRequests.length > 0 ? (
          <div className={styles.content}>
          <div className={styles.scrollWrap}>
          <ul 
            ref={receivedListRef}
            className={`${styles.list} ${!receivedNeedsScroll ? styles.noScroll : ''}`}
          >
            {receivedRequests.map((req) => (
              <li
                key={req.requestId}
                className={styles.listItem}
                title="수락/거절 클릭"
              >
                <span className={`${styles.presence} ${styles.offline}`} />
                <img
                  src={`${import.meta.env.VITE_API_URL}` + req.userProfileImage?.profileImageUrl || DEFAULT_PROFILE}
                  alt="프로필"
                  className={styles.avatar}
                  onError={(e) => {
                    e.currentTarget.src = DEFAULT_PROFILE;
                  }}
                />
                <span className={styles.nickname}>{req.friendNickname}</span>
                <div className={styles.actions}>
                  <button
                    onClick={() => handleAccept(req.requestId)}
                    disabled={processingId === req.requestId}
                    className={`${styles.iconBtn} ${styles.iconAccept}`}
                    aria-label="수락"
                  />
                  <button
                    onClick={() => handleDecline(req.requestId)}
                    disabled={processingId === req.requestId}
                    className={`${styles.iconBtn} ${styles.iconDelete}`}
                    aria-label="삭제"
                  />
                </div>
              </li>
            ))}
          </ul>
          <div className={`${styles.rail} ${!receivedNeedsScroll ? styles.hidden : ''}`} aria-hidden="true">
            <div className={styles.arrowUp} />
            <div className={styles.track} />
            <div className={styles.arrowDown} />
          </div>
          </div>
          </div>
          ) : (
            <div className={styles.content}>
              <div className={styles.emptyContainer}>
                <div className={styles.helperText}>받은 신청이 없습니다.</div>
              </div>
            </div>
          )}
        </>
      )}

      {/* 우클릭 메뉴 */}
      <div ref={toggleMenuRef}>
        <FriendClickToggle
          visible={toggleVisible}
          x={toggleX}
          y={toggleY}
          onClose={() => setToggleVisible(false)}
          canFollow={canFollow}
          canDelete={canDelete}
          canWhisper={canWhisper}
          onFollow={handleFollowClick}
          onDelete={() => selectedFriend && handleDelete(selectedFriend.friendId)}
          onWhisper={handleWhisperClick}
        />
      </div>

      {/* 비밀번호 입력 모달 */}
      {showPasswordModal && (
        <PasswordInputModal
          roomTitle={passwordRoomTitle}
          onSubmit={handlePasswordSubmit}
          onClose={() => setShowPasswordModal(false)}
        />
      )}

      {/* 안내 메시지 모달 */}
      {/* {showInfoModal && (
        <InfoMessageModal message={infoMessage} onClose={() => setShowInfoModal(false)} />
      )} */}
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
            if (confirmCallback) confirmCallback();
          }}
          onCancel={() => setShowConfirmModal(false)}
          title="확인"
          confirmText="확인"
          cancelText="취소"
        />
      )}
    </div>
  );
};

export default FriendPanel;
