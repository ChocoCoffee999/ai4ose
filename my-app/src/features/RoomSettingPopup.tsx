import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { RoomSetting } from '@/types/room';
import styles from '@/css/RoomSettingPopup.module.css';
import gameKeyIcon from '@/assets/gameKey_icon.png';

type Props = {
  onClose: () => void;
  onCreateRoom: (roomData: RoomSetting) => void;
  initialValue?: RoomSetting;
  mode?: 'create' | 'edit';
};

const discussionTimeOptions = [1, 3, 5];
const roundCountOptions = [1, 2, 3, 4];

const RoomSettingPopup: React.FC<Props> = ({
  onClose,
  onCreateRoom,
  initialValue,
  mode = 'create',
}) => {
  const [title, setTitle] = useState(initialValue?.title ?? '');
  const [password, setPassword] = useState(initialValue?.password ?? '');
  const [discussionTime, setDiscussionTime] = useState(
    initialValue?.discussionTime ?? discussionTimeOptions[0],
  );
  const [maxRounds, setMaxRounds] = useState(
    initialValue?.maxRounds ?? roundCountOptions[0],
  );

  // ✅ 방 제목 input ref
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialValue) {
      setTitle(initialValue.title ?? '');
      setPassword(initialValue.password ?? '');
      setDiscussionTime(
        initialValue.discussionTime ?? discussionTimeOptions[0],
      );
      setMaxRounds(initialValue.maxRounds ?? roundCountOptions[0]);
    }
  }, [initialValue]);

  // ✅ create → 그냥 포커스
  // ✅ edit → 포커스 + 전체 텍스트 선택
  useEffect(() => {
    const inputEl = titleInputRef.current;
    if (!inputEl) return;

    inputEl.focus();

    if (mode === 'edit') {
      inputEl.select(); // 전체 텍스트 자동 선택
    }
  }, [mode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateRoom({
      title,
      password,
      discussionTime,
      maxRounds,
    });
    onClose();
  };

  const buttonLabel = mode === 'edit' ? '수정' : '만들기';

  const content = (
    <div className={styles.overlay} onClick={onClose}>
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className={styles.popup}
      >
        <div className={styles.titleBox}>
          {mode === 'edit' ? '방 수정' : '방만들기'}
        </div>
        <button 
          type="button" 
          onClick={onClose} 
          className={styles.closeButton}
          aria-label="닫기"
        >
          ×
        </button>
        
        <div className={styles.content}>
          <div className={styles.inputRow}>
            <span className={styles.label}>방제목</span>
            <input
              ref={titleInputRef}
              className={styles.input}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={14}
              placeholder="방 제목을 입력하세요"
            />
          </div>
          
          <div className={styles.inputRow}>
            <span className={styles.label}>비밀번호</span>
            <div className={styles.passwordContainer}>
              <input
                className={styles.passwordInput}
                value={password}
                type="password"
                onChange={(e) => setPassword(e.target.value)}
                placeholder="비밀번호를 입력하세요"
              />
              <img 
                src={gameKeyIcon}
                alt="비밀번호 아이콘" 
                className={styles.keyIcon}
              />
            </div>
          </div>
          
          <div className={styles.parallelContainer}>
            <div className={styles.inputRow}>
              <span className={styles.label}>토론시간</span>
              <select
                className={styles.select}
                value={discussionTime}
                onChange={(e) => setDiscussionTime(Number(e.target.value))}
              >
                {discussionTimeOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}분
                  </option>
                ))}
              </select>
            </div>
            
            <div className={styles.inputRow}>
              <span className={styles.label}>라운드수</span>
              <select
                className={styles.select}
                value={maxRounds}
                onChange={(e) => setMaxRounds(Number(e.target.value))}
              >
                {roundCountOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}라운드
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        
        <div className={styles.buttonContainer}>
          <button type="submit" className={styles.confirmButton}>
            {buttonLabel}
          </button>
        </div>
      </form>
    </div>
  );

  return createPortal(content, document.body);
};

export default RoomSettingPopup;
