// src/ClickSoundProvider.tsx
import { useEffect, useRef, PropsWithChildren } from "react";

import clickSfxUrl from "@/audio/click.wav";

// 효과음 볼륨을 전역적으로 제어할 수 있는 함수들
export function getSfxVolume(): number {
  const saved = localStorage.getItem('sfxVolume');
  const v = saved ? parseFloat(saved) : NaN;
  return Number.isFinite(v) ? v : 0.5;
}

export function setSfxVolume(volume: number) {
  localStorage.setItem('sfxVolume', String(volume));
  // 전역 이벤트를 발생시켜 다른 ClickSoundProvider 인스턴스들이 볼륨 변경을 감지하도록 함
  window.dispatchEvent(new CustomEvent('sfxVolumeChanged', { detail: { volume } }));
}

export function getSfxMuted(): boolean {
  return localStorage.getItem('sfxMuted') === 'true';
}

export function setSfxMuted(muted: boolean) {
  localStorage.setItem('sfxMuted', String(muted));
  window.dispatchEvent(new CustomEvent('sfxMutedChanged', { detail: { muted } }));
}

export default function ClickSoundProvider({ children }: PropsWithChildren) {
  const poolRef = useRef<HTMLAudioElement[]>([]);
  const idxRef = useRef(0);
  const currentVolumeRef = useRef(getSfxVolume());
  const currentMutedRef = useRef(getSfxMuted());

  useEffect(() => {
    const url = clickSfxUrl;   // ✅ src/audio/click.mp4 사용
    const POOL = 6;

    const updateAudioPool = () => {
      const volume = getSfxVolume();
      const muted = getSfxMuted();
      currentVolumeRef.current = volume;
      currentMutedRef.current = muted;
      
      poolRef.current.forEach(audio => {
        audio.volume = muted ? 0 : volume;
      });
    };

    poolRef.current = Array.from({ length: POOL }, () => {
      const a = new Audio(url);
      a.preload = "auto";
      a.volume = currentMutedRef.current ? 0 : currentVolumeRef.current;
      return a;
    });

    // 초기 볼륨 설정
    updateAudioPool();

    // 볼륨 변경 이벤트 리스너
    const handleVolumeChange = (e: CustomEvent) => {
      currentVolumeRef.current = e.detail.volume;
      if (!currentMutedRef.current) {
        poolRef.current.forEach(audio => {
          audio.volume = e.detail.volume;
        });
      }
    };

    const handleMutedChange = (e: CustomEvent) => {
      currentMutedRef.current = e.detail.muted;
      poolRef.current.forEach(audio => {
        audio.volume = e.detail.muted ? 0 : currentVolumeRef.current;
      });
    };

    window.addEventListener('sfxVolumeChanged', handleVolumeChange as EventListener);
    window.addEventListener('sfxMutedChanged', handleMutedChange as EventListener);

    const shouldSkip = (t: EventTarget | null) =>
      !!(t as HTMLElement | null)?.closest(
        'input, textarea, select, [contenteditable="true"], audio, video, [data-nosound], [disabled]'
      );

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || e.isPrimary === false) return; // 좌클릭만
      if (shouldSkip(e.target)) return;

      const pool = poolRef.current;
      const a = pool[idxRef.current % pool.length];
      idxRef.current += 1;

      try {
        a.currentTime = 0;
        void a.play();
      } catch {}
    };

    document.addEventListener("pointerdown", onPointerDown, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener('sfxVolumeChanged', handleVolumeChange as EventListener);
      window.removeEventListener('sfxMutedChanged', handleMutedChange as EventListener);
      poolRef.current.forEach(a => { a.pause(); a.src = ""; });
      poolRef.current = [];
    };
  }, []);

  return <>{children}</>;
}