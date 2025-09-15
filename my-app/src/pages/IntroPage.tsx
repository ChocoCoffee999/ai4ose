import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom';
import { initAndPlayFromSavedPosition, startSeekAutoSave, armPlaybackOnUserGesture } from '@/audio/bgm';
import { useAuth } from '@/context/auth/useAuth';
import logo from '../assets/ai4ose_logo.png';
import styles from '@/css/IntroPage.module.css';
import { getMyInfo } from '@/api/auth';

const IntroPage: React.FC = () => {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  
  useEffect(() => {
    // ✅ 인트로 진입 시 userId 비우기 (WebSocket 연결 방지)
    setUser(null);

    const fetchUser = async () => {
      try{
        const res = await getMyInfo();
        setUser(res);
        navigate('/main');
      }catch(err){
        setUser(null);
      }
    };
    fetchUser()
    // Intro 진입 시 바로 BGM 시작 및 위치 저장 시작
    initAndPlayFromSavedPosition();
    const stop = startSeekAutoSave();
    // 자동재생 정책 보조: 최초 사용자 제스처 발생 시 재생 보장
    const cleanupGesture = armPlaybackOnUserGesture();
    return () => {
      stop();
      cleanupGesture();
    };
  }, [setUser]);
  return (
    <div className={styles.introPage}>
      <div className={styles.overlapWrapper}>
        <div className={styles.overlap}>
          <button className={styles.startButton} onClick={() => navigate('/login')}>
            <div className={styles.textWrapper}>START</div>
          </button>
          <img className={styles.logo} src={logo} alt="logo" />
        </div>
      </div>
    </div>
  );
};

export default IntroPage;