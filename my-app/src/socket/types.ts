// src/socket/types.ts
interface BaseSend<T extends string, D = unknown> {
  type: T;
  data?: D;
}

interface BaseRecv<S extends string, D = unknown> {
  state?: S;          // 일부 응답은 state
  type?: S;           // 일부 응답은 type
  data: D;
}

/* ---------- 클라이언트→서버 ---------- */
export type ClientPacket =
  | BaseSend<'LOGIN', { userId: number }>
  | BaseSend<'LOGOUT'>
  | BaseSend<'ROOM_CREATE', RoomCreateData>
  | BaseSend<'ROOM_JOIN', RoomJoinData>
  | BaseSend<'ROOM_LIST'>
  | BaseSend<'ROOM_CHANGE', RoomChangeData>
  | BaseSend<'ROOM_MAX_MEMBER_CHANGE', { maxMembers: number }>
  | BaseSend<'ROOM_LEAVE'>
  | BaseSend<'ROOM_MESSAGE', { message: string; nickName: string }>
  | BaseSend<'WHISPER', { targetId: number; message: string; nickName: string }>
  | BaseSend<'TOTAL_MESSAGE', { message: string; nickName: string }>
  | BaseSend<'GAME_READY', { userId: number; ready: boolean }>
  | BaseSend<'GAME_START'>
  | BaseSend<'GAME_LOADING', { userId: number }>
  | BaseSend<'GAME_END'>
  | BaseSend<'VOTE', { userId: number }>
  | BaseSend<'IMG', { imageData: string }>
  | BaseSend<'FRIEND_LIST', { freindIds: number[] }>
  | BaseSend<'FREIND_FOLLOW', { targetId: number; password?: string }>;

/* ---------- 서버→클라이언트 ---------- */
export type ServerPacket =
  | BaseRecv<'LOGIN', string>                    // 로그인 / 로그아웃 결과
  | BaseRecv<'ROOM_JOIN', {
      roomId: string;
      title: string;
      password: string;
      readyCount: number;
      discussionTime: number;
      maxRounds: number;
      maxMemberCount: number;
      members: { id: number; host: boolean }[];
      memberReads: { id: number; ready: boolean }[];
    }>
  | BaseRecv<'JOIN', string>                     // ROOM_CREATE / FRIEND_FOLLOW 성공 roomId
  | BaseRecv<'ROOM_LIST', RoomInfo[]>
  | BaseRecv<'ROOM_CHANGE', RoomChangeData>
  | BaseRecv<'ROOM_MAX_MEMBER_CHANGE', number>
  | BaseRecv<'ROOM_USER', RoomUserData>
  | BaseRecv<'ROOM_LEAVE', string>
  | BaseRecv<'ROOM_DELETE', string>
  | BaseRecv<'ROOM_MESSAGE', { message: string; nickName: string }>
  | BaseRecv<'WHISPER', string>
  | BaseRecv<'TOTAL_MESSAGE', { message: string; nickName: string }>
  | BaseRecv<'GAME_READY', { userId: number; ready: boolean }>
  | BaseRecv<'GAME_START', string>
  | BaseRecv<'GAME_TIME', number>
  | BaseRecv<'GAME_END', string>
  | BaseRecv<'ROUND', { userId: number }>
  | BaseRecv<'RESULT', { userId: number; resultCount: number }[]>
  | BaseRecv<'IMG', { userId: number; imageData: string }[]>
  | BaseRecv<'ROOM_CHANGE', RoomChangeData>
  | BaseRecv<'FREIND_LIST', { id: number; state: 'OFFLINE' | 'WAITING' | 'GAMING' }[]>
  | BaseRecv<'INFORMATION', string>
  | BaseRecv<'BAD', string>;

/* ---------- 세부 타입 ---------- */
interface RoomMember {
  id: number;
  host: boolean;
  nickname?: string;  // ✅ 추가
}
export interface RoomInfo {
  roomId: string;
  title: string;
  password: string;
  discussionTime: number;
  maxRounds: number;
  maxMemberCount: number;
  members: RoomMember[];
  inProgress?: boolean;
}

type RoomCreateData = Omit<RoomInfo, 'roomId' | 'members' | 'maxMemberCount' | 'inProgress'>;
type RoomJoinData = { roomId: string; password?: string };
interface RoomChangeData {
  title: string;
  password?: string;
  discussionTime: number;
  maxRounds: number;
}
interface RoomUserData {
  id: number;
  host: boolean;
  leave: boolean;
}
