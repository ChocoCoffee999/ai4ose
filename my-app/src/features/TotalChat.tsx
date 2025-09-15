// src/features/TotalChat.tsx
import React, { useEffect } from 'react';
import { useChat } from '@/hooks/useChat';
import styles from '@/css/TotalChat.module.css';
import replyIcon from '@/assets/reply_icon.png';

const TITLE = "전체채팅";

const TotalChat: React.FC = () => {
  const { messages, input, setInput, handleKeyDown, sendMessage, error, scrollRef } = useChat({ mode: 'total' });

  // 귓속말 명령어 자동 삽입 이벤트 리스너
  useEffect(() => {
    const handleWhisperCommand = (event: CustomEvent) => {
      const { command } = event.detail;
      setInput(command);
      
      // 입력 필드에 포커스 주기
      const inputElement = document.querySelector('input[type="text"]') as HTMLInputElement;
      if (inputElement) {
        inputElement.focus();
        // 커서를 텍스트 끝으로 이동
        inputElement.setSelectionRange(command.length, command.length);
      }
    };

    window.addEventListener('insertWhisperCommand', handleWhisperCommand as EventListener);
    
    return () => {
      window.removeEventListener('insertWhisperCommand', handleWhisperCommand as EventListener);
    };
  }, [setInput]);

  return (
    <div className={styles.root}>
      <div className={styles.title}>{TITLE}</div>
      <div className={styles.messages} ref={scrollRef}>
        {messages.length === 0 ? (
          <div style={{ color: '#888', textAlign: 'center', marginTop: 30 }}>채팅이 없습니다.</div>
        ) : (
          messages.map((msg, idx) => (
            <div key={idx}>
              {msg.type === 'whisper' ? (
                <>
                  <span className={styles.tagWhisper}>귓속말</span>
                  <b>{msg.nickName}</b>: {msg.message}
                </>
              ) : (
                <>
                  <b>{msg.nickName}</b>: {msg.message}
                </>
              )}
            </div>
          ))
        )}
      </div>
      <div className={styles.inputRow}>
        <input
          className={styles.textInput}
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="채팅을 입력하세요"
        />
        <button className={styles.sendButton} type="button" onClick={() => void sendMessage()}>
          <img src={replyIcon} alt="전송" className={styles.replyIcon} />
        </button>
      </div>
      {error && <div style={{ color: 'red', fontSize: 12, padding: '4px 8px' }}>{error}</div>}
    </div>
  );
};

export default TotalChat;
