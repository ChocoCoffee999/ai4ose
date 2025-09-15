import { Track, RemoteAudioTrack } from 'livekit-client';

export type FriendStatus = 'none' | 'requested' | 'friend';

export interface PlayerCardProps {
  track: Track | null; // null 허용하도록 수정
  audioTrack?: RemoteAudioTrack | null;
  nickname: string;
  userId: string;
  myUserId: string;
  amIHost: boolean;
  friendStatus: FriendStatus;
  isReady?: boolean; // ready 상태 추가
  onToggleSound: () => void;
  onAddFriend: () => void;
  onDeleteFriend: () => void;
  onKick?: () => void;
  onWhisper?: () => void;
  speaking?: boolean; 
  volume?: number;
  onVolumeChange?: (volume: number) => void;
}
