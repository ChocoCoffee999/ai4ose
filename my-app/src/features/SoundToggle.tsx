import React, { useEffect, useState } from 'react';
import { getOrCreateBgm, setBgmMuted, setBgmVolume } from '@/audio/bgm';
import { getSfxVolume, setSfxVolume, getSfxMuted, setSfxMuted } from './ClickSoundProvider';
import styles from '@/css/SoundToggle.module.css';
import volumeOnIcon from '@/assets/Volume_icon.png';
import volumeOffIcon from '@/assets/Volumeoff_icon.png';

type SoundToggleProps = {
  onClose?: () => void;
};

const SoundToggle: React.FC<SoundToggleProps> = ({ onClose }) => {
  const [volume, setVolume] = useState<number>(() => {
    const saved = localStorage.getItem('bgmVolume');
    const parsed = saved ? parseFloat(saved) : NaN;
    return Number.isFinite(parsed) ? parsed : 0.5;
  });
  const [isMuted, setIsMuted] = useState<boolean>(() => {
    const saved = localStorage.getItem('bgmMuted');
    return saved === 'true';
  });

  // 최초 표시 시 인스턴스 보장 및 상태 반영 (재생은 하지 않음)
  useEffect(() => {
    const howl = getOrCreateBgm(volume, isMuted);
    howl.volume(volume);
    howl.mute(isMuted);
    return () => {};
  }, []);

  // 볼륨 변경 시 즉시 반영 및 저장
  useEffect(() => {
    setBgmVolume(volume);
  }, [volume]);

  // 음소거 변경
  useEffect(() => {
    setBgmMuted(isMuted);
  }, [isMuted, volume]);

  // 효과음 상태 - 실제 ClickSoundProvider와 연결
  const [sfxVolume, setSfxVolumeState] = useState<number>(() => getSfxVolume());
  const [isSfxMuted, setIsSfxMutedState] = useState<boolean>(() => getSfxMuted());

  // 효과음 볼륨 변경 시 실제 적용
  useEffect(() => {
    setSfxVolume(sfxVolume);
  }, [sfxVolume]);

  // 효과음 음소거 변경 시 실제 적용
  useEffect(() => {
    setSfxMuted(isSfxMuted);
  }, [isSfxMuted]);

  return (
    <div className={styles.panel}>
      {onClose && (
        <div className={styles.closeArea}>
          <button className={styles.closeBtn} onClick={onClose} aria-label="닫기">✕</button>
        </div>
      )}

      {/* 배경음 섹션 */}
      <div className={styles.section}>
        <div className={styles.title}>배경음 조절</div>
        <div className={styles.controls}>
          <div className={styles.sliderShell}>
            <input
              className={styles.slider}
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              aria-label="BGM 볼륨"
            />
          </div>
          {(() => {
            const path = window.location.pathname;
            const isForcedMute =
              path.startsWith('/waiting-room/') ||
              path.startsWith('/game-room/') ||
              path.startsWith('/countdown/');
            const icon = isMuted ? volumeOffIcon : volumeOnIcon;
            const title = isForcedMute
              ? '이 페이지에서는 BGM이 자동으로 꺼집니다.'
              : isMuted
              ? '음소거 해제'
              : '음소거';
            return (
              <button
                className={styles.muteButton}
                onClick={() => {
                  if (isForcedMute) return;
                  setIsMuted((v) => !v);
                }}
                aria-label="BGM 음소거 토글"
                disabled={isForcedMute}
                title={title}
              >
                <img className={styles.icon} src={icon} alt={isMuted ? '음소거됨' : '음소거 해제'} />
              </button>
            );
          })()}
        </div>
      </div>

      {/* 구분선 */}
      <div className={styles.divider}></div>

      {/* 효과음 섹션 - 실제 기능 연결 */}
      <div className={styles.section}>
        <div className={styles.title}>효과음 조절</div>
        <div className={styles.controls}>
          <div className={styles.sliderShell}>
            <input
              className={styles.slider}
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={sfxVolume}
              onChange={(e) => setSfxVolumeState(parseFloat(e.target.value))}
              aria-label="효과음 볼륨"
            />
          </div>
          <button
            className={styles.muteButton}
            onClick={() => setIsSfxMutedState((v) => !v)}
            aria-label="효과음 음소거 토글"
            title={isSfxMuted ? '음소거 해제' : '음소거'}
          >
            <img
              className={styles.icon}
              src={isSfxMuted ? volumeOffIcon : volumeOnIcon}
              alt={isSfxMuted ? '음소거됨' : '음소거 해제'}
            />
          </button>
        </div>
      </div>
    </div>
  );
};

export default SoundToggle;


