import { Howl } from 'howler';
import bgmFileUrl from '@/assets/BGM/backgroundMusic.mp3?url';

let bgmHowl: Howl | null = null;
let seekSaveIntervalId: number | null = null;

function getSavedVolume(): number {
  const saved = localStorage.getItem('bgmVolume');
  const v = saved ? parseFloat(saved) : NaN;
  return Number.isFinite(v) ? v : 0.5;
}

function getSavedMuted(): boolean {
  return localStorage.getItem('bgmMuted') === 'true';
}

function getSavedSeek(): number | null {
  const saved = localStorage.getItem('bgmSeek');
  const s = saved ? parseFloat(saved) : NaN;
  return Number.isFinite(s) ? s : null;
}

export function getOrCreateBgm(initialVolume?: number, initialMuted?: boolean): Howl {
  if (!bgmHowl && typeof window !== 'undefined' && window.__bgmHowl) {
    bgmHowl = window.__bgmHowl;
  }

  if (!bgmHowl) {
    const volume = initialVolume ?? getSavedVolume();
    const muted = initialMuted ?? getSavedMuted();
    bgmHowl = new Howl({
      src: [bgmFileUrl],
      loop: true,
      volume,
      html5: true,
      mute: muted,
      preload: true,
    });
    if (typeof window !== 'undefined') {
      window.__bgmHowl = bgmHowl;
    }
  }
  return bgmHowl;
}

export function initAndPlayFromSavedPosition(): void {
  const howl = getOrCreateBgm();
  // 복원: 볼륨/음소거
  howl.volume(getSavedVolume());
  howl.mute(getSavedMuted());

  // 복원: 위치
  const seek = getSavedSeek();
  if (seek != null) {
    try {
      howl.seek(seek);
    } catch {}
  }

  // 재생 시도 (브라우저 정책에 따라 실패 가능)
  try {
    if (!howl.playing()) howl.play();
  } catch {}
}

export function startSeekAutoSave(intervalMs = 3000): () => void {
  const howl = getOrCreateBgm();
  const save = () => {
    try {
      const pos = Number(howl.seek());
      if (Number.isFinite(pos)) {
        localStorage.setItem('bgmSeek', String(pos));
      }
    } catch {}
  };
  // 이미 실행 중이면 중복 생성 방지
  if (seekSaveIntervalId != null) {
    return () => {
      if (seekSaveIntervalId != null) {
        clearInterval(seekSaveIntervalId);
        seekSaveIntervalId = null;
      }
    };
  }
  save();
  seekSaveIntervalId = window.setInterval(save, intervalMs);
  return () => {
    if (seekSaveIntervalId != null) {
      clearInterval(seekSaveIntervalId);
      seekSaveIntervalId = null;
    }
  };
}

export function setBgmVolume(volume: number) {
  const howl = getOrCreateBgm();
  howl.volume(volume);
  localStorage.setItem('bgmVolume', String(volume));
}

export function setBgmMuted(muted: boolean) {
  const howl = getOrCreateBgm();
  howl.mute(muted);
  localStorage.setItem('bgmMuted', String(muted));
}

// 저장소에는 반영하지 않고 현재 인스턴스에만 음소거 적용
export function applyBgmMuted(muted: boolean) {
  const howl = getOrCreateBgm();
  howl.mute(muted);
}

// 사용자 제스처 발생 시 재생 보장 (자동재생 정책 우회)
export function armPlaybackOnUserGesture(): () => void {
  const playFromGesture = () => {
    try {
      const howl = getOrCreateBgm();
      if (!howl.playing()) {
        howl.play();
      }
    } catch {}
    cleanup();
  };
  const cleanup = () => {
    document.removeEventListener('pointerdown', playFromGesture);
    document.removeEventListener('keydown', playFromGesture);
    document.removeEventListener('visibilitychange', onVisible);
  };
  const onVisible = () => {
    if (document.visibilityState === 'visible') playFromGesture();
  };
  document.addEventListener('pointerdown', playFromGesture, { once: true });
  document.addEventListener('keydown', playFromGesture, { once: true });
  document.addEventListener('visibilitychange', onVisible);
  return cleanup;
}


