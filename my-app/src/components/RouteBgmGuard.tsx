import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { applyBgmMuted } from '@/audio/bgm';

const RouteBgmGuard: React.FC = () => {
  const location = useLocation();
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    const path = location.pathname;
    const shouldMute =
      path.startsWith('/waiting-room/') ||
      path.startsWith('/game-room/') ||
      path.startsWith('/countdown/');

    // 기존 타이머 정리
    if (intervalRef.current != null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (shouldMute) {
      // 즉시 음소거 적용
      applyBgmMuted(true);
      // 경로에 머무는 동안 임시 음소거를 주기적으로 재적용하여 우선순위 보장
      intervalRef.current = window.setInterval(() => applyBgmMuted(true), 1000);
    } else {
      // 저장된 사용자 설정으로 복원
      const saved = localStorage.getItem('bgmMuted') === 'true';
      applyBgmMuted(saved);
    }

    return () => {
      if (intervalRef.current != null) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [location.pathname]);

  return null;
};

export default RouteBgmGuard;


