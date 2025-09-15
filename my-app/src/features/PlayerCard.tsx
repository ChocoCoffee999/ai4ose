import React, { useRef, useEffect, useState } from 'react';
import { PlayerCardProps } from '@/types/PlayerCard.types';
import styles from '@/css/PlayerCard.module.css';
import {
  fetchFriendList,
  fetchSentFriendRequests,
  requestFriend,
  deleteFriend,
  searchUserByNicknameExact,
} from '@/api/friend';
import InfoMessageModal from '@/features/InfoMessageModal';

const PlayerCard: React.FC<
  PlayerCardProps & {
    /** 이 카드의 유저가 방장인지 여부(표시용) */
    isHostPlayer?: boolean;
    /** (선택) 외부에서 쓰던 토글 핸들러 – 전달만 받아 타입 에러 방지 */
    onFriendClickToggle?: (nickname: string, userId: string) => void;
  }
> = ({
  track,
  nickname,
  userId,      // 상대 아이디 (string)
  myUserId,    // 내 아이디 (string)
  amIHost,     // ✅ "내가 방장인지" (권한용)
  isReady = false,
  volume,
  audioTrack,
  onToggleSound,
  onAddFriend,
  onDeleteFriend,
  onKick,
  onWhisper,
  onVolumeChange,
  speaking = false,
  isHostPlayer = false,       // ✅ "이 카드의 유저가 방장인지" (표시용)
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  // 최신 친구상태
  const [currentFriendStatus, setCurrentFriendStatus] =
    useState<'friend' | 'none' | 'requested'>('none');
  const [processing, setProcessing] = useState(false);

  // 안내창
  const [modalMessage, setModalMessage] = useState('');
  const [showModal, setShowModal] = useState(false);
  const showInfoModal = (msg: string) => {
    setModalMessage(msg);
    setShowModal(true);
  };

  // 비디오/오디오 트랙 attach
  useEffect(() => {
    if (videoRef.current && track) {
      track.attach(videoRef.current);
      return () => track.detach(videoRef.current!);
    }
  }, [track]);

  useEffect(() => {
    if (audioRef.current && audioTrack) {
      audioTrack.attach(audioRef.current);
      audioRef.current.play().catch(() => {});
      return () => audioTrack.detach(audioRef.current!);
    }
  }, [audioTrack]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.volume = volume ?? 1;
    if (audioRef.current) audioRef.current.volume = volume ?? 1;
  }, [volume]);

  const isMe = userId === myUserId;

  // 외부 클릭 시 메뉴 닫기
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest(`.${styles.menu}`)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, [menuOpen]);

  // ✅ 우클릭/버튼 클릭 공통 로직: 메뉴 열고 친구상태 최신화
  const toggleMenuAndRefresh = async () => {
    if (isMe) return;
    if (menuOpen) {
      setMenuOpen(false);
      return;
    }
    setMenuOpen(true);
    setCurrentFriendStatus('none');
    try {
      const friends = await fetchFriendList(Number(myUserId));
      if (friends.some((f) => f.friendNickname === nickname)) {
        setCurrentFriendStatus('friend');
        return;
      }
      const sentList = await fetchSentFriendRequests(Number(myUserId));
      if (sentList.some((r) => r.friendNickname === nickname)) {
        setCurrentFriendStatus('requested');
        return;
      }
      setCurrentFriendStatus('none');
    } catch {
      setCurrentFriendStatus('none');
    }
  };

  // 우클릭(컨텍스트 메뉴)
  const handleContextMenu = async (e: React.MouseEvent) => {
    e.preventDefault();
    await toggleMenuAndRefresh();
  };

  // 친구 신청
  const handleRequestFriend = async () => {
    setProcessing(true);
    try {
      const sentList = await fetchSentFriendRequests(Number(myUserId));
      if (sentList.some((r) => r.friendNickname === nickname)) {
        showInfoModal('이미 친구 신청을 보냈습니다.');
        setCurrentFriendStatus('requested');
      } else {
        const targetUser = await searchUserByNicknameExact(nickname);
        if (!targetUser) {
          showInfoModal('유저를 찾을 수 없습니다!');
          return;
        }
        await requestFriend(Number(myUserId), targetUser.userId);
        showInfoModal('친구 신청을 보냈습니다.');
        setCurrentFriendStatus('requested');
        // onAddFriend();
      }
    } catch (e){
      showInfoModal('카드 : 친구 신청 중 오류가 발생했습니다.');
    } finally {
      setProcessing(false);
      setMenuOpen(false);
    }
  };

  // 친구 삭제
  const handleDeleteFriend = async () => {
    setProcessing(true);
    try {
      const targetUser = await searchUserByNicknameExact(nickname);
      if (!targetUser) {
        showInfoModal('유저를 찾을 수 없습니다!');
        return;
      }
      await deleteFriend(targetUser.userId);
      showInfoModal('친구가 삭제되었습니다.');
      setCurrentFriendStatus('none');
      onDeleteFriend();
    } finally {
      setProcessing(false);
      setMenuOpen(false);
    }
  };

  return (
    <div
      className={`${styles.card} ${speaking ? styles.speaking : ''}`}
      onContextMenu={handleContextMenu}
      style={{
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {track ? (
        <video
          ref={videoRef}
          autoPlay
          muted={isMe}
          playsInline
          className={styles.video}
          style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : (
        <div className={styles.placeholder} style={{ background: '#000' }}>
          <span style={{ color: '#fff' }}>NO CAM</span>
        </div>
      )}

      <audio ref={audioRef} autoPlay style={{ display: 'none' }} />

      {/* ✅ 닉네임 라벨: 좌하단 + 👑 방장 배지 */}
      {nickname && (
        <div
          style={{
            position: 'absolute',
            left: 8,
            bottom: 8,
            padding: '4px 8px',
            background: 'rgba(0,0,0,0.55)',
            color: '#fff',
            borderRadius: 8,
            fontSize: 12,
            lineHeight: 1.2,
            maxWidth: '85%',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            zIndex: 2,
            pointerEvents: 'none',
            textShadow: '0 1px 2px rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
          title={nickname}
        >
          {isHostPlayer && (
            <span
              aria-label="host"
              style={{
                filter: 'drop-shadow(0 0 2px rgba(255,215,0,0.9))',
                fontSize: 14,
                lineHeight: 1,
              }}
            >
              👑
            </span>
          )}
          <span>{nickname}</span>
        </div>
      )}

      {/* ⋯ 메뉴 버튼: 우상단 → 클릭 시 우클릭 메뉴와 동일하게 오픈 */}
      {!isMe && (
        <button
          className={styles.menuButton}
          onClick={async (e) => {
            e.preventDefault();
            e.stopPropagation();
            await toggleMenuAndRefresh();
          }}
          style={{
            position: 'absolute',
            top: 6,
            right: 6,
            zIndex: 3,
            background: 'rgba(0,0,0,0.45)',
            color: '#fff',
            border: 'none',
            borderRadius: 6,
            padding: '2px 8px',
            cursor: 'pointer',
          }}
        >
          ⋯
        </button>
      )}

      {/* READY 배지 */}
      {isReady && <div className={styles.ready}>READY</div>}

      {/* 컨텍스트 메뉴 (우클릭/버튼 공용) */}
      {menuOpen && !isMe && (
        <div className={styles.menu} style={{ zIndex: 4 }}>
          <div style={{ padding: '4px 8px' }}>
            <label style={{ fontSize: '12px' }}>
              🔊 볼륨: {Math.round((volume ?? 1) * 100)}
            </label>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={(volume ?? 1) * 100}
              onChange={(e) => onVolumeChange(parseInt(e.target.value) / 100)}
              style={{ width: '100%' }}
            />
          </div>
          <button onClick={onWhisper} style={{ width: '100%', marginBottom: '4px' }}>
            💬 귓속말
          </button>
          {currentFriendStatus === 'friend' ? (
            <button disabled={processing} onClick={handleDeleteFriend}>
              친구 삭제하기
            </button>
          ) : currentFriendStatus === 'requested' ? (
            <button disabled>친구 신청 완료됨</button>
          ) : (
            <button disabled={processing} onClick={handleRequestFriend}>
              친구 신청하기
            </button>
          )}
          {amIHost && onKick && <button onClick={onKick}>강퇴</button>}
        </div>
      )}

      {/* 안내창 */}
      {showModal && (
        <InfoMessageModal
          message={modalMessage}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
};

export default PlayerCard;
