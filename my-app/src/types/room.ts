export interface RoomMember {
  userId: string;
  isHost: boolean;
  nickname?: string;
  profileImage?: string;
}

export interface Room {
  roomId: string;
  title: string;
  password?: string;
  discussionTime: number;
  maxRounds: number;
  currentRound?: number;
  members: RoomMember[];
  maxMemberCount: number;
  inProgress: boolean;
}

export type JoinRoomInfo = Omit<Room, 'inProgress'> & { 
  readyCount: number;
  memberReads: { id: number; ready: boolean }[];
};

export interface RoomSetting {
  title: string;
  password?: string;
  discussionTime: number;
  maxRounds: number;
  maxMemberCount?: number;
}