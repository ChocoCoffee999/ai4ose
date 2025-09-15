import React, { useEffect, useMemo, useState } from 'react';
import { useRoom } from '../context/room/RoomProvider';
import styles from '@/css/FinalResultPopup.module.css';
import { getUserInfo } from '@/api/auth';
import DefaultProfileImage from "@/assets/default_profile.png";
interface FinalResultPopupProps {
  isOpen: boolean;
  resultData: { userId: number; resultCount: number }[];
  userInfoMap: Record<number | string, string>;
  members: any[];
  onClose: () => void;
}

type UserLite = { userId: number; nickname: string; profileImage: string };

const FinalResultPopup: React.FC<
  Partial<FinalResultPopupProps> & Pick<FinalResultPopupProps, 'isOpen' | 'onClose'>
> = ({ isOpen, resultData = [], userInfoMap = {}, members = [], onClose }) => {
  const [timeLeft, setTimeLeft] = useState(5);
  const { roomInfo } = useRoom();

  // members가 비면 room 컨텍스트 사용
  const effectiveMembers = useMemo(() => {
    if (Array.isArray(members) && members.length > 0) return members;
    return Array.isArray(roomInfo?.members) ? roomInfo!.members : [];
  }, [members, roomInfo?.members]);

  // userId -> {nickname, profileImage} 캐시
  const [userCache, setUserCache] = useState<Record<number, UserLite>>({});

  // API 응답을 UI용으로 변환
  const normalizeUser = (user: any, userId: number): UserLite => {
    const rawImg =
      typeof user?.profileImage === 'string'
        ? user.profileImage
        : user?.profileImage?.profileImageUrl ?? '';

    const base = (import.meta as any).env?.VITE_API_URL?.replace(/\/$/, '') || '';
    const imgPath = typeof rawImg === 'string' ? rawImg : '';
    const profileImage = imgPath ? `${base}${imgPath.startsWith('/') ? '' : '/'}${imgPath}` : '';

    const nicknameFromUser = user?.nickname ?? user?.identity;
    const nicknameFromMap = userInfoMap[userId] ?? userInfoMap[String(userId)];
    const fromMember =
      effectiveMembers.find((m: any) => m?.userId === userId) ?? null;
    const nicknameFromMember = fromMember?.nickname ?? fromMember?.identity;

    const finalNickname = (nicknameFromUser || nicknameFromMap || nicknameFromMember || `User ${userId}`).toString();

    return { userId, nickname: finalNickname, profileImage };
  };

  // 상위 3명만 보여주므로, 해당 userId들만 호출
  const top3 = useMemo(() => {
    return [...resultData]
      .sort((a, b) => b.resultCount - a.resultCount || a.userId - b.userId)
      .slice(0, 3);
  }, [resultData]);

  // 상위 3명의 유저 정보를 불러와 캐시에 저장
  useEffect(() => {
    if (!isOpen || top3.length === 0) return;

    let cancelled = false;
    const ids = Array.from(new Set(top3.map((r) => r.userId)));
    const missing = ids.filter((id) => !userCache[id]);

    if (missing.length === 0) return;

    (async () => {
      try {
        const results = await Promise.allSettled(missing.map((id) => getUserInfo(id)));
        const updates: Record<number, UserLite> = {};
        results.forEach((res, idx) => {
          const userId = missing[idx];
          if (res.status === 'fulfilled') {
            updates[userId] = normalizeUser(res.value, userId);
          } else {
            // 실패 시에도 fallback 닉네임/이미지 적용
            updates[userId] = normalizeUser(undefined, userId);
          }
        });
        if (!cancelled) {
          setUserCache((prev) => ({ ...prev, ...updates }));
        }
      } catch {
        // 개별 실패는 위에서 처리됨
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, top3.map((r) => r.userId).join('|')]);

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

  // 항상 3칸 렌더
  const slots: ({ userId: number; resultCount: number } | null)[] = [0, 1, 2].map((i) => top3[i] ?? null);

  return (
    <div className={styles.overlay}>
      <div className={styles.popup}>
        <div className={styles.container}>
          <div className={styles.titleBadge}>
            <span className={styles.titleText}>최종 결과</span>
          </div>

          <div className={styles.timer}>
            {timeLeft}
            {/* <span className={styles.timerTextInner}>{timeLeft}</span> */}
          </div>

          <div className={styles.mainPanel}>
            <div className={styles.resultsList}>
              {slots.map((result, index) => {
                const rank = index + 1;

                if (result) {
                  const u = userCache[result.userId]; // 비동기 완료 전까지 undefined일 수 있음
                  const showName = u?.nickname ?? `User ${result.userId}`;
                  const showImg = u?.profileImage ?? '';

                  return (
                    <div
                      key={result.userId}
                      className={`${styles.resultRow} ${styles[`rank${rank}`]}`}
                    >
                      <div className={styles.rankCol}>{rank}등</div>

                      <div className={styles.avatarCol}>
                        <div className={styles.avatarRing}>
                          {showImg ? (
                            <img src={showImg || DefaultProfileImage } alt="프로필" />
                          ) : (
                            <img src={DefaultProfileImage}></img>
                          )}
                        </div>
                      </div>

                      <div className={styles.nameCol}>
                        <div className={styles.namePill} title={showName}>
                          {showName}
                        </div>
                      </div>

                      <div className={styles.winsCol}>
                        <span className={styles.winsCount}>{result.resultCount}</span>
                        <span className={styles.winsLabel}>회 우승</span>
                      </div>
                    </div>
                  );
                }

                // 빈 슬롯
                return (
                  <div
                    key={`rank-${rank}-empty`}
                    className={`${styles.resultRow} ${styles[`rank${rank}`]} ${styles.emptyRow}`}
                  >
                    <div className={styles.rankCol}>{rank}등</div>
                    <div className={styles.avatarCol}>
                      <div className={styles.avatarRing} />
                    </div>
                    <div className={styles.nameCol}>
                      <div className={styles.namePill} aria-hidden="true">
                        &nbsp;
                      </div>
                    </div>
                    <div className={styles.winsCol}>
                      <span className={styles.winsCount}>-</span>
                      <span className={styles.winsLabel}>회 우승</span>
                    </div>
                  </div>
                );
              })}
            </div>
            {/* 하단 종료 문구는 제거 */}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FinalResultPopup;
