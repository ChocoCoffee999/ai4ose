// src/components/ShowRoomName/ShowRoomName.tsx
import React from 'react';
import styles from './ShowRoomName.module.css';

interface ShowRoomNameProps {
  roomTitle: string;
}

const ShowRoomName: React.FC<ShowRoomNameProps> = ({ roomTitle }) => {
  return <div className={styles.roomTitle}>{roomTitle}</div>;
};

export default ShowRoomName;
