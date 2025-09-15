import React from 'react';
import type { Room } from '../types/room';
import styles from '@/css/RoomList.module.css';
import turnIcon from '@/assets/turn_icon.png';
import personIcon from '@/assets/person_icon.png';
import gameKeyIcon from '@/assets/gameKey_icon.png';

type Props = {
  rooms: Room[];
  onEnterRoom: (roomId: string) => void;
};

const RoomList: React.FC<Props> = ({ rooms, onEnterRoom }) => (
  <div className={styles.listRoot}>
    {rooms.map(room => {
      const isInGame = room.inProgress === true;
      const isFull = room.members.length >= room.maxMemberCount;
      const canEnter = !isInGame && !isFull;
      return (
        <div key={room.roomId} className={styles.card}>
          <div className={styles.roomInfo}>
            <div className={styles.titleContainer}>
              {room.password && (
                <img src={gameKeyIcon} alt="비밀방" className={styles.keyIcon} />
              )}
              <div className={styles.title}>{room.title}</div>
            </div>
            <div className={styles.metaContainer}>
              <div className={styles.metaBox}>
                <img src={turnIcon} alt="턴수" className={styles.metaIcon} />
                <span>{room.maxRounds}</span>
              </div>
              <div className={styles.metaBox}>
                <img src={personIcon} alt="인원수" className={styles.metaIcon} />
                <span>{room.members.length} / {room.maxMemberCount}</span>
              </div>
            </div>
          </div>
          {isInGame ? (
            <div className={styles.inGameButton}>게임중</div>
          ) : (
            <button
              className={`${styles.joinButton} ${isFull ? styles.disabledLikeInGame : ''}`}
              onClick={() => onEnterRoom(room.roomId)}
              disabled={!canEnter}
            >
              입장
            </button>
          )}
        </div>
      );
    })}
  </div>
);

export default RoomList;
