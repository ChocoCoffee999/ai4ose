import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import VideoComponent from '@/components/VideoComponent';
import { useLiveKit } from '@/components/LiveKitContext';
import { useWebSocket } from '@/context/websocket/useWebSocket';
import { useRoom } from '@/context/room/RoomProvider';
import { useAuth } from '@/context/auth/useAuth';
import styles from '@/css/CountDown.module.css';
import IngameLayout from '@/layout/IngameLayout';

import img1 from '@/assets/countdown_1.png';
import img2 from '@/assets/countdown_2.png';
import img3 from '@/assets/countdown_3.png';
import countdownSfx from '@/audio/카운트다운사운드.mp3';

/* 타입 */
interface ImgInfo {
  userId: number;
  imagePath: string;
  nickname? : string;
}

const CountDownPage: React.FC = () => {
  const navigate = useNavigate();
  const { roomId } = useParams();
  const location = useLocation();
  const { keywordName, aiPath, maxMemberCount } = location.state as {
    keywordName: string;
    aiPath: string;
    maxMemberCount?: number;
  };
  

  /* 컨텍스트 */
  const { localVideoTrack } = useLiveKit();
  const { roomInfo } = useRoom();
  const ws = useWebSocket();
  const { user } = useAuth();
  const myUserId = user?.userId ?? 0;
  const memberCnt = roomInfo?.members.length ?? 1;
  const myNickname = user?.nickname ?? ''; // ✅ 추가

  /* 상태 */
  const [serverTick, setTick] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);
  const [imgs, setImgs] = useState<ImgInfo[]>([]);
  const [hasCaptured, setHasCaptured] = useState(false); // 중복 캡처 방지
  const [captureTimeout, setCaptureTimeout] = useState<NodeJS.Timeout | null>(null); // 캡처 타이머
  const [showCount, setShowCount] = useState<number | null>(null); // 화면에 표시할 카운트

  // IngameLayout 관련 상태들
  const [showProfileToggle, setShowProfileToggle] = useState(false);
  const [invitePanelOpen, setInvitePanelOpen] = useState(false);
  const [showSoundToggle, setShowSoundToggle] = useState(false);
  const friendButtonRef = useRef<HTMLButtonElement>(null);
  const profileImageUrl = user?.profileImageUrl ?? '/default_profile.png';


    const counterImageMap: Record<number, string> = { 3: img3, 2: img2, 1: img1 };

    const audioRef = useRef<HTMLAudioElement>(null);
const [playedAtThree, setPlayedAtThree] = useState(false);

  /* ① GAME_LOADING 전송 */
  useEffect(() => {
    if (ws && myUserId) {
      ws.send(
        JSON.stringify({ type: 'GAME_LOADING', data: { userId: myUserId } }),
      );
    }
  }, [myUserId, ws]);

  /* 컴포넌트 언마운트 시 타이머 정리 */
  useEffect(() => {
    return () => {
      if (captureTimeout) {
        clearTimeout(captureTimeout);
      }
    };
  }, [captureTimeout]);

  /* ② WS 메시지 처리 */
  useEffect(() => {
    if (!ws) return;
    
    const handler = (e: MessageEvent) => {
      const msg = JSON.parse(e.data);
      if (msg.state === 'KEYWORDTIME') {
        setTick(msg.data);
        
        // 이전 캡처 타이머가 있으면 취소
        if (captureTimeout) {
          clearTimeout(captureTimeout);
          setCaptureTimeout(null);
        }
        
        // 화면에 카운트 표시
        setShowCount(msg.data);
        
         if (msg.data === 4 && !playedAtThree) {
            const audio = audioRef.current;
            if (audio) {
              audio.currentTime = 0;
              audio.volume = 0.3; 
              audio.play().catch(() => {/* autoplay 차단시 무시 */});
            }
            setPlayedAtThree(true);
          }

        // data가 1일 때 1초 후에 1을 숨기고 찰칵 (이미지 캡처)
        if (msg.data === 1 && !hasCaptured) {
          const timeout = setTimeout(() => {
            setShowCount(null); // 1을 화면에서 숨김
            setHasCaptured(true);
            doCapture();
          }, 1000);
          setCaptureTimeout(timeout);
        }
      } else if (msg.state === 'IMG') {
        // 1) 서버 경로 보정
        const correctedImages = msg.data.map((img: ImgInfo) => ({
          ...img,
          imagePath: img.imagePath.startsWith('http')
            ? img.imagePath
            : `${import.meta.env.VITE_SIG_URL}${img.imagePath}`,
        }));
      
        // 2) roomInfo.members에서 userId→nickname 매핑 만들기
        const nicknameMap = new Map<number, string>();
        (roomInfo?.members ?? []).forEach((m: any) => {
          const id = Number(m.userId ?? m.id);
          const nick = m.nickname;
          if (Number.isFinite(id) && nick) nicknameMap.set(id, nick);
        });
      
        // 3) 닉네임 주입 (우선순위: members.nickname > 내 닉네임(내 사진) > 폴백)
        const imagesWithNickname = correctedImages.map(img => ({
          ...img,
          nickname:
            nicknameMap.get(img.userId) ??
            (img.userId === myUserId ? myNickname : `User ${img.userId}`),
        }));
      
        // 4) 상태 반영
        setImgs(imagesWithNickname);
      
        // 5) 이동 로직 (기존 로직 유지하되 imagesWithNickname 사용)
        if (imagesWithNickname.length > 0) {      
          if (imagesWithNickname.length === memberCnt) {
                         setTimeout(() => {
               navigate(`/game-room/${roomId}`, {
                 state: { 
                   images: imagesWithNickname, 
                   keywordName, 
                   aiPath,
                   maxMemberCount,
                   userInfoMap: location.state?.userInfoMap,
                   members: location.state?.members,
                 },
               });
             }, 2000);
          } else {
                         setTimeout(() => {
               if (imagesWithNickname.length > 0) {
                 navigate(`/game-room/${roomId}`, {
                   state: { 
                     images: imagesWithNickname, 
                     keywordName, 
                     aiPath,
                     maxMemberCount,
                     userInfoMap: location.state?.userInfoMap,
                     members: location.state?.members,
                   },
                 });
               }
             }, 5000);
          }
        }      
      } else if (msg.state === 'ROOM_DELETE') {
        navigate('/main');
      }
    };
    ws.addEventListener('message', handler);
    return () => ws.removeEventListener('message', handler);
  }, [memberCnt, navigate, roomId, keywordName, ws, hasCaptured, captureTimeout]);

  /* ③ 스냅샷 + 업로드 */
  async function doCapture() {
    if (!localVideoTrack) {
      return;
    }
    
    // 캡처 타이머 정리
    if (captureTimeout) {
      clearTimeout(captureTimeout);
      setCaptureTimeout(null);
    }
    
    setFlash(true);
    setTimeout(() => setFlash(false), 150);

    // 화면에 렌더링된 비디오 요소를 찾아서 캡처 (좌우반전 적용된 상태)
    const videoElement = document.querySelector('video');
    if (!videoElement) {
      return;
    }

    const canvas = document.createElement('canvas');
    // 이미지 크기를 줄여서 파일 크기 감소
    canvas.width = Math.min(videoElement.videoWidth, 640);
    canvas.height = Math.min(videoElement.videoHeight, 480);
    
    const ctx = canvas.getContext('2d')!;
    
    // 일반 캡처 (좌우반전 없음)
    ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
    
    // JPEG로 변경하고 품질을 낮춰서 파일 크기 감소
    const blob = await new Promise<Blob | null>((r) =>
      canvas.toBlob(r, 'image/jpeg', 0.7),
    );
    
    if (!blob) {
      return;
    }

    // FormData로 이미지 업로드
    const formData = new FormData();
    formData.append(
      'meta',
      new Blob(
        [JSON.stringify({ roomId, userId: myUserId })],
        { type: 'application/json' }
      )
    );
    formData.append('imageData', blob, 'shot.jpg');


    try {
      const response = await fetch(`${import.meta.env.VITE_SIG_URL}/api/upload`, {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const errorText = await response.text();
      } else {
      }
    } catch (error) {
    }
  }

  /* ---------------- 스타일 ---------------- */
  // 서버 데이터를 화면 표시 숫자로 매핑
  // data: 3 → 3, data: 2 → 2, data: 1 → 1
  const counterMap: Record<number, number> = { 3: 3, 2: 2, 1: 1 };

  /* ---------------- 렌더 ---------------- */
  return (
    <IngameLayout
      roomTitle={roomInfo?.title ?? '방 정보 불러오는 중…'}
      profileImageUrl={profileImageUrl}
      setShowProfileToggle={setShowProfileToggle}
      setShowFriendPanel={setInvitePanelOpen}
      setShowSoundToggle={setShowSoundToggle}
      friendButtonRef={friendButtonRef}
    >
      <div className={styles.countdownMainBox}>
        <audio ref={audioRef} src={countdownSfx} preload="auto" />
        {/* 캠 */}
        {localVideoTrack && (
          <VideoComponent track={localVideoTrack} participantIdentity="me" local />
        )}

        {/* 키워드 */}
        <div className={styles.keywordBox}>
          {keywordName}
        </div>

        {/* 카운트 */}
        {/* {showCount && (
          <div className={styles.countdownNumber}>
            {counterMap[showCount]}
          </div>
        )}
         */}

         {showCount && showCount <= 3 && (
          <img  
        className={styles.countdownImage}
        src={counterImageMap[showCount]}
        alt={`${showCount}`}
        draggable={false}
      />
    )}
    

        {/* 플래시 */}
        <div className={`${styles.flashEffect} ${flash ? styles.active : ''}`} />
      </div>
    </IngameLayout>
  );
};

export default CountDownPage;
