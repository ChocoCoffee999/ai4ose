// src/features/InGameChatToggle.tsx
import React, { useEffect, useRef } from 'react';
import type { ChatMessage } from '@/types/chat';
import styles from '@/css/InGameChatToggle.module.css'

interface InGameChatToggleProps {
  onClose: () => void;
  messages: ChatMessage[];
  input: string;
  setInput: (v: string) => void;
  handleKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  sendMessage: () => void;
  error: string | null;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  markAsRead?: () => void; // 읽음 표시 함수 추가
}

const InGameChatToggle: React.FC<InGameChatToggleProps> = ({
  onClose, messages, input, setInput, handleKeyDown, sendMessage, error, scrollRef, markAsRead
}) => {
  const toggleRef = useRef<HTMLDivElement | null>(null);

  // 채팅창이 열릴 때 읽음 표시
  useEffect(() => {
    if (markAsRead) {
      markAsRead();
    }
  }, [markAsRead]);

  // 채팅창이 열릴 때 스크롤을 맨 아래로 이동
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, []); // 컴포넌트가 마운트될 때만 실행

  // 바깥 클릭 감지
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        toggleRef.current &&
        !toggleRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  return (
    <div ref={toggleRef} className={styles.root}>
      {/* 헤더 */}
      <div className={styles.title}>
        게임방 채팅
        <button
          onClick={onClose}
          className={styles.closeBtn}
          aria-label="채팅 닫기"
          type="button"
        >
          ×
        </button>
      </div>

      {/* 메시지 영역 */}
      <div className={styles.messages} ref={scrollRef}>
        {messages.length === 0 ? (
          <div className={styles.empty}>채팅이 없습니다.</div>
        ) : (
          messages.map((msg, idx) => (
            <div key={idx} className={styles.messageLine}>
              {msg.type === 'whisper' && (
                <span className={styles.tagWhisper}>귓속말</span>
              )}
              <b className={styles.nick}>{msg.nickName ?? '익명'}</b>
              <span className={styles.body}>: {msg.message}</span>
            </div>
          ))
        )}
      </div>

      {/* 입력 영역 */}
      <div className={styles.inputRow}>
        <input
          type="text"
          className={styles.textInput}
          placeholder="메시지를 입력하세요."
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus
        />
        <button
          type="button"
          className={styles.sendButton}
          onClick={() => void sendMessage()}
        >
          전송
        </button>
      </div>

      {/* 에러 */}
      {error && <div className={styles.error}>{error}</div>}
    </div>
  );
};

export default InGameChatToggle;
