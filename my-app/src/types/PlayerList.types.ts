import { Track, RemoteAudioTrack } from 'livekit-client';

export interface Player {
  userId: string;
  nickname: string;
  track: Track | null; // null 허용
  speaking: boolean;
  audioTrack: RemoteAudioTrack | null;
  friendStatus: 'none' | 'requested' | 'friend';
}

export interface PlayerListProps {
  players: Player[];
  myUserId: string;
  hostUserId: string;
  readyMap: Record<string, boolean>; // ready 상태 맵
  onToggleSound: (userId: string) => void;
  onAddFriend: (userId: string) => void;
  onDeleteFriend: (userId: string) => void;
  onKick: (userId: string) => void;
  onWhisper?: (userId: string) => void;
  volumeMap: Record<string, number>;
  onChangeVolume: (userId: string, volume: number) => void;

  /** 🔽 추가: 슬롯 닫기/열기 규칙을 위한 옵션들 (옵셔널, 기존 기능 영향 없음) */
  maxMemberCount?: number;                 // 서버 정원(나 포함)
  amIHost?: boolean;                       // 방장 여부
  onChangeMax?: (nextMax: number) => void; // 방장이 정원 변경할 때 콜백
}
