import { LocalVideoTrack, RemoteVideoTrack } from 'livekit-client';
import { useEffect, useRef } from 'react';
import styles from '@/css/VideoComponent.module.css';

interface VideoComponentProps {
  track: LocalVideoTrack | RemoteVideoTrack | null;
  participantIdentity: string;
  local?: boolean;
  // LiveKit 스트림 자체에 좌우반전 적용되어 mirror prop 불필요
}

function VideoComponent({ track, participantIdentity, local = false }: VideoComponentProps) {
  const videoEl = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (videoEl.current && track && typeof track.attach === 'function') {
      try {
        track.attach(videoEl.current);
      } catch (error) {
      }
    }

    return () => {
      if (track && typeof track.detach === 'function') {
        try {
          track.detach();
        } catch (error) {
        }
      }
    };
  }, [track, participantIdentity, local]);

  if (!track) {
    return (
      <div id={`camera-${participantIdentity}`} className={styles['video-container']}>
        <div className={styles['video-loading']}>
          <p>카메라 연결 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div id={`camera-${participantIdentity}`} className={styles['video-container']}>
      <video
        ref={videoEl}
        autoPlay
        muted={local}
        style={{
          // LiveKit 스트림 자체에 좌우반전 적용되어 CSS transform 불필요
        }}
      />
    </div>
  );
}

export default VideoComponent;
