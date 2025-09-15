import React, { useEffect, useState } from 'react';
import styles from '@/css/RoundResultPopup.module.css';
import { getUserInfo } from '@/api/auth';

interface RoundResultPopupProps {
  isOpen: boolean;
  winnerUserId: number;
  winnerImagePath: string;
  aiImagePath: string;
  keywordName: string;
  roundNumber: number;
  onClose: () => void;

  // ✅ 추가: 닉네임을 부모에서 계산해서 전달
  winnerNickname: string;
  winnerAIrate : number,
  winnerHumanrate : number
}

const RoundResultPopup: React.FC<RoundResultPopupProps> = ({
  isOpen,
  winnerUserId,
  winnerImagePath,
  aiImagePath,
  keywordName,
  roundNumber,
  onClose,
  winnerNickname,
  winnerAIrate,
  winnerHumanrate
}) => {
  const [timeLeft, setTimeLeft] = useState(5);
  const [effectiveNickname, setEffectiveNickname] = useState(winnerNickname);

  // ✅ 닉네임이 폴백 형태이거나 비어있으면 API에서 직접 가져오기
  useEffect(() => {
    if (!isOpen || !winnerUserId) return;

    const isFallback = !winnerNickname || 
                       winnerNickname === `User ${winnerUserId}` || 
                       /^User\s+\d+$/.test(winnerNickname);

    if (isFallback) {
      // API에서 직접 사용자 정보 가져오기
      getUserInfo(winnerUserId)
        .then((userInfo) => {
          if (userInfo?.nickname) {
            setEffectiveNickname(userInfo.nickname);
          } else {
            setEffectiveNickname(`User ${winnerUserId}`);
          }
        })
        .catch(() => {
          setEffectiveNickname(`User ${winnerUserId}`);
        });
    } else {
      setEffectiveNickname(winnerNickname);
    }
  }, [isOpen, winnerUserId, winnerNickname]);

  // ✅ 닉네임 표시 로직(없으면 User {id}로 폴백)
  const nicknameDisplay = effectiveNickname || `User ${winnerUserId}`;


  const formatRate = (rate: number) => {
    return (rate * 100).toFixed(2);
  };

  // 5초 타이머
  useEffect(() => {
    if (!isOpen) return;

    setTimeLeft(5);
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onClose();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // 라운드 결과 팝업
  return (
    <div className={styles.overlay}>
      <div className={styles.popup}>
        <div className={styles.container}>
          {/* 제목 배지 */}
          <div className={styles.titleBadge}>
            <span className={styles.titleText}>{roundNumber}라운드 결과</span>
          </div>

          {/* 타이머 */}
          <div className={styles.timer}>
            {timeLeft}
            {/* <span className={styles.timerTextInner}>{timeLeft}</span> */}
          </div>

          {/* 메인 콘텐츠 */}
          <div className={styles.mainContent}>
            {/* 키워드 섹션 */}
            <div className={styles.keywordSection}>
              <div className={styles.keywordLabel}>키워드</div>
              <div className={styles.keywordText}>{keywordName}</div>
            </div>

            {/* 이미지 비교 */}
            <div className={styles.imageComparison}>
              <div className={styles.imageSection}>
                <div className={styles.imageContainer}>
                  <div className={styles.imageLabel}>AI 이미지</div>
                  <img
                    src={aiImagePath}
                    alt="AI 이미지"
                    className={styles.aiImage}
                  />
                </div>
              </div>

              <div className={styles.imageSection}>
                <div className={styles.imageContainer}>
                  {/* ✅ 닉네임 표시(없으면 User {id}) */}
                  <div className={styles.imageLabel} title={nicknameDisplay}>
                    {nicknameDisplay}
                  </div>
                  <img
                    src={winnerImagePath}
                    alt="1등 사진"
                    className={styles.winnerImage}
                  />
                </div>
              </div>

              

            </div>
           

               {/* 승률 비교 영역 */}
          <div className={styles.rateSection}>
            <div className={styles.rateBox}>
              <span className={styles.rateLabel}>AI 점수</span>
              <span className={styles.rateValue}>{formatRate(winnerAIrate)}%</span>
            </div>
            <div className={styles.rateBox}>
              <span className={styles.rateLabel}>투표 수</span>
              <span className={styles.rateValue}>{winnerHumanrate}</span>
            </div>
          </div>
            {/* /.imageComparison */}
          </div>
          {/* /.mainContent */}
        </div>
        {/* /.container */}
      </div>
      {/* /.popup */}
    </div>
  );
};

export default RoundResultPopup;
