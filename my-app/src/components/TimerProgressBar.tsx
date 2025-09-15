import React, { useEffect, useState } from 'react';

interface TimerProgressBarProps {
  remaining: number;
  total: number;
}

const TimerProgressBar: React.FC<TimerProgressBarProps> = ({ remaining, total }) => {
  const safeTotal = Math.max(1, total || 1);
  const clampedRemaining = Math.max(0, Math.min(remaining, safeTotal));
  const percent = Math.max(0, Math.min(100, (clampedRemaining / safeTotal) * 100));

  // 시간을 분:초 형식으로 변환하는 함수
  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  // 색상을 파란색에서 빨간색으로 변화 (시간이 떨어질수록 빨간색)
  const progressColor = `linear-gradient(90deg, #3957ff, #8f39ff, #FF3B30)`;
  const barBoxShadow =
    clampedRemaining <= 5
      ? '0 0 14px 4px #FF3B3088, 0 2px 16px #ffaeaa'
      : '0 1px 8px 0 #3957ff22';
  const numberAnimation = clampedRemaining <= 5 ? 'shake 0.5s infinite' : undefined;

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      margin: '6px 0 14px 0',
      width: '100%',
      flexDirection: 'column',
    }}>
      <div style={{
        width: '100%',
        background: '#f7f7fa',
        borderRadius: 16,
        boxShadow: '0 2px 18px #bbc0d820',
        padding: '20px 0 14px 0',
        position: 'relative',
      }}>
        {/* Progress Bar */}
        <div style={{
          position: 'relative',
          width: '88%',
          margin: '0 auto',
          height: 22,
          borderRadius: 12,
          background: '#e7e8f1',
          overflow: 'hidden',
          boxShadow: barBoxShadow,
          border: '1.5px solid #d0d0df',
        }}>
          <div
            style={{
              width: `${percent}%`,
              height: '100%',
              borderRadius: 12,
              boxShadow: barBoxShadow,
              transition: 'width 0.2s linear, box-shadow 0.2s',
              position: 'absolute',
              left: 0,
              top: 0,
              zIndex: 1,
              backgroundImage: progressColor,
              backgroundSize: '200% 100%',
              backgroundPosition: percent > 50 ? 'left' : 'right',
            }}
          />
          {/* 시간 표시 */}
          <div style={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            left: 0,
            top: 0,
            zIndex: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
            fontWeight: 600,
            fontSize: 18,
            letterSpacing: 1,
            color: clampedRemaining <= 5 ? '#FF3B30' : '#232330',
            textShadow: clampedRemaining <= 5 ? '0 0 8px #fff, 0 2px 8px #ffbeb8' : '0 2px 8px #fff8',
            animation: numberAnimation,
            userSelect: 'none',
          }}>
            {clampedRemaining > 0 ? formatTime(clampedRemaining) : '⏰'}
          </div>
        </div>
      </div>
      <style>{`
        @keyframes shake {
          0% { transform: translateX(0); }
          25% { transform: translateX(-2px); }
          50% { transform: translateX(2px); }
          75% { transform: translateX(-1px); }
          100% { transform: translateX(0); }
        }
      `}</style>
    </div>
  );
};

export default TimerProgressBar;