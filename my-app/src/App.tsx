import React, { useEffect, useState } from 'react';
import AppRouter from './routes/AppRouter';
import FullscreenPrompt from '@/components/FullscreenPrompt';
import { LiveKitProvider } from '@/components/LiveKitContext';
import { isReallyFullscreen } from '@/utils/isReallyFullscreen';
import RouteBgmGuard from '@/components/RouteBgmGuard';
import { startSeekAutoSave } from '@/audio/bgm';
import { UserDirectoryProvider } from '@/context/UserDirectoryContext'; // ★ 추가

const App: React.FC = () => {
  const [showPrompt, setShowPrompt] = useState(false);

  // 진짜 전체화면 감지
  const checkFullscreen = () => {
    setShowPrompt(!isReallyFullscreen()); // allowance 기본 16px
  };

  useEffect(() => {
    // 이벤트 바인딩
    window.addEventListener('resize', checkFullscreen);
    document.addEventListener('fullscreenchange', checkFullscreen);

    // 전역에서 재생 위치 저장 유지 (세션 전체 동안 1회 시작)
    const stopSave = startSeekAutoSave();

    // 최초 진입시 체크
    checkFullscreen();

    return () => {
      window.removeEventListener('resize', checkFullscreen);
      document.removeEventListener('fullscreenchange', checkFullscreen);
      stopSave();
    };
  }, []);

  return (
    <>
      {showPrompt && (
        <FullscreenPrompt
          onClose={() => {
            if (isReallyFullscreen()) setShowPrompt(false);
          }}
        />
      )}
      {/* ★ 여기서 전체를 한 겹 감싸 전역 userId→닉네임/프로필 디렉터리 사용 가능하게 함 */}
      <UserDirectoryProvider>
        <LiveKitProvider>
          <RouteBgmGuard />
          <AppRouter />
        </LiveKitProvider>
      </UserDirectoryProvider>
    </>
  );
};

export default App;
