import React from 'react';
import { PlayerListProps } from '@/types/PlayerList.types';
import PlayerCard from '@/features/PlayerCard';

const GRID_SLOTS = 6;

type Slot =
  | { kind: 'player'; index: number; player: PlayerListProps['players'][number] }
  | { kind: 'empty'; index: number; canClose?: boolean }
  | { kind: 'blocked'; index: number; canOpen?: boolean };

const PlayerList: React.FC<
  PlayerListProps & {
    maxMemberCount?: number;                 // 서버 관리 정원(나 포함). 기본 7
    amIHost?: boolean;                       // 내가 방장인지 (권한)
    onChangeMax?: (nextMax: number) => void; // 정원 변경 콜백
    onFriendClickToggle?: (nickname: string, userId: string) => void;
    speakingIds?: Set<string>;                         // Active speakers (identity 기준)
    audioLevelMap?: Record<string, number>;  
  }
> = ({
  players,
  myUserId,
  hostUserId,
  volumeMap,
  readyMap,
  onToggleSound,
  onAddFriend,
  onDeleteFriend,
  onKick,
  onWhisper,
  onChangeVolume,
  maxMemberCount = 7,
  amIHost = false,
  onChangeMax,
  onFriendClickToggle,
    speakingIds,
  audioLevelMap,
}) => {
  const othersCount = players.length;

  // 닫힌 칸 수 = (1 + 6) - 정원 (최대 6)
  const blockedCount = Math.min(
    GRID_SLOTS,
    Math.max(0, (1 + GRID_SLOTS) - (maxMemberCount ?? (1 + GRID_SLOTS)))
  );
  const rightmostOpenIndex = GRID_SLOTS - blockedCount; // 0이면 전부 닫힘

  // 슬롯 구성: players → empty → blocked
  const slots: Slot[] = [];
  let p = 0;
  for (let i = 1; i <= GRID_SLOTS; i += 1) {
    if (i > rightmostOpenIndex) {
      const firstBlocked = rightmostOpenIndex + 1;
      slots.push({ kind: 'blocked', index: i, canOpen: i === firstBlocked });
    } else if (p < players.length) {
      slots.push({ kind: 'player', index: i, player: players[p++] });
    } else {
      const canClose = i === rightmostOpenIndex && othersCount <= rightmostOpenIndex - 1;
      slots.push({ kind: 'empty', index: i, canClose });
    }
  }

  // 정원 -1 (오픈칸의 맨 오른쪽만)
  const closeOne = () => {
    if (!amIHost || !onChangeMax) return;
    const nextBlocked = blockedCount + 1;
    const nextMax = 1 + (GRID_SLOTS - nextBlocked);
    onChangeMax(nextMax);
  };

  // 정원 +1 (블록칸의 맨 왼쪽만)
  const openOne = () => {
    if (!amIHost || !onChangeMax) return;
    const nextBlocked = Math.max(0, blockedCount - 1);
    const nextMax = 1 + (GRID_SLOTS - nextBlocked);
    onChangeMax(nextMax);
  };

  // 바깥 래퍼
  const slotStyle: React.CSSProperties = {
    position: 'relative',
    width: '100%',
    aspectRatio: '4 / 3',
    borderRadius: 8,
    boxSizing: 'border-box',
  };

  // 안쪽 박스
  const innerBase: React.CSSProperties = {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000',
    borderRadius: 8,
    boxSizing: 'border-box',
    userSelect: 'none',
    overflow: 'hidden',
  };

  return (
    <>
      {slots.map((slot) => {
        if (slot.kind === 'player') {
          const pl = slot.player;
          const isHostPlayer = pl.userId === hostUserId; // ✅ 이 카드의 유저가 방장인가?
           const identity = (pl as any).participantIdentity ?? pl.nickname ?? pl.userId;
            const speaking =
            speakingIds?.has(identity) ?? Boolean((pl as any).speaking);
            const level = audioLevelMap?.[identity];
           const active = !!speaking;
            const borderColor = active ? '#B02C1B' : '#999';
            const boxShadow = active
              ? '0 0 0 2px rgba(176, 44, 27, .35), 0 0 12px rgba(176, 44, 27, .55)'
              : 'none';

            return (
              <div key={`slot-player-${pl.userId}`} style={slotStyle}>
                <div
                  style={{
                    ...innerBase,
                    border: `2px solid ${borderColor}`,
                    boxShadow,
                    transition: 'border-color 160ms ease, box-shadow 160ms ease',
                  }}
                >
                <PlayerCard
                  track={pl.track}
                  nickname={pl.nickname}
                  userId={pl.userId}
                  myUserId={myUserId}
                  amIHost={myUserId === hostUserId}       // ✅ 나는 방장인가 (권한)
                  isHostPlayer={isHostPlayer}              // ✅ 이 카드 유저가 방장인가 (표시)
                  friendStatus={pl.friendStatus}
                  isReady={readyMap?.[pl.userId] || false}
                  speaking={speaking}
                  audioTrack={pl.audioTrack}
                  onToggleSound={() => onToggleSound(pl.userId)}
                  onAddFriend={() => onAddFriend(pl.userId)}
                  onDeleteFriend={() => onDeleteFriend(pl.userId)}
                  onKick={pl.userId !== myUserId ? () => onKick(pl.userId) : undefined}
                  onWhisper={() => onWhisper?.(pl.userId)}
                  volume={volumeMap?.[pl.userId] ?? 1}
                  onVolumeChange={(v) => onChangeVolume(pl.userId, v)}
                  onFriendClickToggle={onFriendClickToggle}
                />
              </div>
            </div>
          );
        }

        if (slot.kind === 'empty') {
          const clickable = amIHost && slot.canClose;
          return (
            <div key={`slot-empty-${slot.index}`} style={slotStyle}>
              <div
                style={{
                  ...innerBase, 
                  cursor: clickable ? 'pointer' : 'default',
                  boxShadow: clickable ? 'inset 0 0 0 2px rgba(255,255,255,0.35)' : 'none',
                  backgroundColor: '#000',
                }}
                title={clickable ? '이 칸을 닫아 정원을 1 줄이기' : undefined}
                onClick={clickable ? closeOne : undefined}
              />
            </div>
          );
        }

        // blocked
        const clickable = amIHost && !!slot.canOpen;
        return (
          <div key={`slot-blocked-${slot.index}`} style={slotStyle}>
            <div
              style={{
                ...innerBase,
                cursor: clickable ? 'pointer' : 'default',
                boxShadow: clickable ? 'inset 0 0 0 2px rgba(255,255,255,0.35)' : 'none',
              }}
              title={clickable ? '이 칸을 열어 정원을 1 늘리기' : undefined}
              onClick={clickable ? openOne : undefined}
            >
              <span
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 72,
                  fontWeight: 800,
                  lineHeight: 1,
                  color: 'rgba(255,255,255,0.85)',
                  pointerEvents: 'none',
                }}
              >
                ×
              </span>
            </div>
          </div>
        );
      })}
    </>
  );
};

export default PlayerList;
