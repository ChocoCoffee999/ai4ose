import React, { forwardRef } from 'react';

type FriendClickToggleProps = {
  visible: boolean;
  x: number;
  y: number;
  onClose: () => void;
  canFollow: boolean;
  canDelete: boolean;
  canWhisper: boolean; // 귓속말 가능 여부 (온라인 상태)
  onFollow: () => void;
  onDelete: () => void;
  onWhisper: () => void; // 귓속말 클릭 핸들러
};

const FriendClickToggle = forwardRef<HTMLDivElement, FriendClickToggleProps>(
  ({ visible, x, y, onClose, canFollow, canDelete, canWhisper, onFollow, onDelete, onWhisper }, ref) => {
    if (!visible) return null;

    return (
      <div
        ref={ref}
        style={{
          position: 'fixed',
          top: y,
          left: x,
          minWidth: 120,
          backgroundColor: '#f9f9f9',
          border: '1px solid #bbb',
          boxShadow: '1px 4px 10px rgba(0,0,0,0.08)',
          zIndex: 9999,
          padding: 0,
        }}
        tabIndex={-1}
        onBlur={onClose}
      >
        <button disabled={!canWhisper} onClick={onWhisper} style={{ width: '100%', borderBottom: '1px solid #bbb' }}>
          귓속말
        </button>
        <button disabled={!canFollow} onClick={onFollow} style={{ width: '100%' }}>
          따라가기
        </button>
        <button disabled={!canDelete} onClick={onDelete} style={{ width: '100%' }}>
          삭제하기
        </button>
      </div>
    );
  }
);

export default FriendClickToggle;
