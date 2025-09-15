// src/components/MyCamera.tsx
import React from 'react';
import { LocalVideoTrack } from 'livekit-client';
import VideoComponent from './VideoComponent';
import styles from '@/css/PlayerCard.module.css';

interface MyCameraProps {
  track: LocalVideoTrack | null;
  participantIdentity: string;
  onToggleMic: () => void;
  onToggleCam: () => void;
  micOn: boolean;
  camOn: boolean;
  speaking?: boolean;
  isReady?: boolean;
  isHost?: boolean; // ✅ 추가: 내가 방장인지
}

const MyCamera: React.FC<MyCameraProps> = ({
  track,
  participantIdentity,
  onToggleMic,
  onToggleCam,
  micOn,
  camOn,
  speaking = false,
  isReady = false,
  isHost = false, // ✅ 기본값
}) => {
  const active = !!speaking;

  const borderColor = active ? '#B02C1B' : '#999';
  const boxShadow = active
    ? '0 0 0 2px rgba(176, 44, 27, .35), 0 0 12px rgba(176, 44, 27, .55)'
    : 'none';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        border: `2px solid ${borderColor}`,
        borderRadius: '8px',
        padding: '10px',
        marginBottom: 0,
        backgroundColor: '#fff',
        height: '369px',
        minHeight: '369px',
        boxSizing: 'border-box',
        boxShadow,
        transition: 'border-color 160ms ease, box-shadow 160ms ease',
      }}
    >
      <div
        style={{
          flex: 1,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: '#000',
          borderRadius: '12px',
          overflow: 'hidden',
          maxHeight: '302.5px',
          minHeight: '302.5px',
        }}
      >
        {camOn && track ? (
          <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            <VideoComponent track={track} participantIdentity={participantIdentity} local />

            {/* ✅ 닉네임 라벨 (좌하단) + 방장일 때 왕관 */}
            {participantIdentity && (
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
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  textShadow: '0 1px 2px rgba(0,0,0,0.6)',
                }}
                title={isHost ? `방장 • ${participantIdentity}` : participantIdentity}
              >
                {isHost && <span aria-label="host" title="방장">👑</span>}
                <span>{participantIdentity}</span>
              </div>
            )}

            {/* READY 배지 */}
            {isReady && <div className={styles.ready}>READY</div>}
          </div>
        ) : (
          <span style={{ color: '#fff', fontSize: '14px' }}>카메라 꺼짐</span>
        )}
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-around',
          padding: '0 2px',
          marginTop: '11px',
        }}
      >
        <button 
          onClick={onToggleMic} 
          style={{ 
            padding: '6px 12px',
            background: '#FFECD4',
            border: '1px solid #bbb',
            borderRadius: '10px'
          }}
        >
          {micOn ? '🎙️ 마이크 끄기' : '🔇 마이크 켜기'}
        </button>
        <button
          onClick={onToggleCam}
          style={{ 
            padding: '6px 12px',
            background: '#FFECD4',
            border: '1px solid #bbb',
            borderRadius: '10px'
          }}
        >
          {camOn ? '📷 카메라 끄기' : '🎥 카메라 켜기'}
        </button>
      </div>
    </div>
  );
};

export default MyCamera;
