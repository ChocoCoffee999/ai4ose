// src/features/FriendInvitePanel.tsx
import React, { useState, useEffect } from "react";
import { fetchFriendList } from "@/api/friend";
import { FriendInfo } from "@/types/auth";
import { FriendInviteRequest, FriendListResponse } from "@/types/wsMessage";
import { useAuth } from "@/context/auth/useAuth";
import { useWebSocket } from "@/context/websocket/useWebSocket";
import styles from '@/css/FriendInvitePanel.module.css';

const DEFAULT_PROFILE = "/default_profile.png";

interface FriendInvitePanelProps {
  open: boolean;
  onClose: () => void;
}

const FriendInvitePanel: React.FC<FriendInvitePanelProps> = ({ open, onClose }) => {
  const { user } = useAuth();
  const userId = user?.userId;
  const nickname = user?.nickname;
  const ws = useWebSocket();

  const [friends, setFriends] = useState<FriendInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [checked, setChecked] = useState<number[]>([]);
  const [clickedFriendId, setClickedFriendId] = useState<number | null>(null);

  // 패널 열릴 때 친구 목록 로딩
  useEffect(() => {
    if (!open || !userId) return;
    setLoading(true);
    fetchFriendList(userId)
      .then((friendList) => {
        const initialFriends = friendList.map((f) => ({
          ...f,
          state: f.state ?? "OFFLINE",
        }));
        setFriends(initialFriends);

        // WebSocket으로 상태 요청
        const friendIds = initialFriends.map((f) => f.friendId);
        if (ws && friendIds.length > 0) {
          ws.send(
            JSON.stringify({
              type: "FRIEND_LIST",
              data: { friendIds },
            })
          );
        }
      })
      .finally(() => setLoading(false));
  }, [open, userId, ws]);

  // WebSocket 응답에서 친구 상태 업데이트
  useEffect(() => {
    if (!ws) return;
    const handleMessage = (event: MessageEvent) => {
      try {
        const msg: FriendListResponse = JSON.parse(event.data);
        if (msg.state === "FRIEND_LIST") {
          setFriends((prev) =>
            prev.map((f) => {
              const found = msg.data.find((d) => d.id === f.friendId);
              return found ? { ...f, state: found.state } : f;
            })
          );
        }
      } catch (e) {
      }
    };
    ws.addEventListener("message", handleMessage);
    return () => {
      ws.removeEventListener("message", handleMessage);
    };
  }, [ws]);



  const handleCheck = (id: number) => {
    if (userId && id === userId) return; // 자기 자신 제외
    setChecked((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleInvite = () => {
    if (!userId || !nickname || checked.length === 0) return;
    checked.forEach((targetId) => {
      const req: FriendInviteRequest = {
        type: "FRIEND_INVITE",
        data: {
          inviteId: userId,
          targetId,
          nickName: nickname,
        },
      };
      ws?.send(JSON.stringify(req));
    });
    onClose();
    setChecked([]);
    setClickedFriendId(null);
  };

  const onlineFriends: FriendInfo[] = friends
    .filter((f) => f.state === "ONLINE")
    .sort((a, b) => {
      if (clickedFriendId && a.friendId === clickedFriendId) return -1;
      if (clickedFriendId && b.friendId === clickedFriendId) return 1;
      return 0;
    });

  if (!open) return null;

  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        bottom: "90%",
        transform: "translateX(-50%)",
        width: '100%',
        padding: 14,
        background: "#F9DDBC",
        border: "2px solid #000000ff",
        zIndex: 100,
        borderRadius: 7,
      }}
    >
      {/* 헤더 */}
      <div style={{ display: "flex", marginBottom: 8, gap: 8 }}>
        <div className={styles.titleBox}>친구 초대하기</div>
        <button
          onClick={onClose}
          className={styles.closeButton}
          aria-label="닫기"
        >
          ×
        </button>
      </div>

      <div className={styles.friendListBox}>
        <div className={styles.friendListScroll}>
          {loading ? (
            <div>로딩 중...</div>
          ) : onlineFriends.length === 0 ? (
            <div>온라인인 친구가 없습니다.</div>
          ) : (
            onlineFriends.map((f) => (
              <div
                key={f.friendId}
                className={styles.friendListItem}
                onClick={() => setClickedFriendId(f.friendId)}
              >
                <img
                  src={`${import.meta.env.VITE_API_URL}`+ f.profileImage?.profileImageUrl || DEFAULT_PROFILE}
                  alt="프사"
                  className={styles.friendProfileImg}
                />
                <div className={styles.friendName}>{f.friendNickname}</div>
                <input
                  type="checkbox"
                  checked={checked.includes(f.friendId)}
                  onChange={(e) => {
                    e.stopPropagation();
                    handleCheck(f.friendId);
                  }}
                  style={{ marginRight: 8 }}
                />
              </div>
            ))
          )}
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "center" }}>
        <button
          onClick={handleInvite}
          disabled={checked.length === 0}
          className={styles.confirmButton}
        >
          초대하기
        </button>
      </div>
    </div>
  );
};

export default FriendInvitePanel;
