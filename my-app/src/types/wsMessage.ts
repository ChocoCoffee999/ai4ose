import type { RoomMember, Room, JoinRoomInfo, RoomSetting } from './room';
import type { ChatSocket } from './chat'

/* ───────── 로그인 / 로그아웃 ───────── */
export type LoginRequest = {
  type: 'LOGIN';
  data: { userId: number };
};
export type LoginResponse = {
  state: 'LOGIN';
  data: string;
};

export type LogoutRequest = { type: 'LOGOUT' };
export type LogoutResponse = {
  state: 'LOGOUT';
  data: string;
};

/* ───────── 방 입장 / 생성 / 목록 ───────── */
export type RoomJoinRequest = {
  type: 'ROOM_JOIN';
  data: { roomId: string; password?: string };
};

// ✅ 새로운 서버 명세에 맞춰 수정
export type RoomJoinResponse = {
  state: 'ROOM_JOIN';
  data: {
    roomId: string;
    title: string;
    password: string;
    readyCount: number;
    discussionTime: number;
    maxRounds: number;
    maxMemberCount: number;
    members: { id: number; host: boolean }[];
    memberReads: { id: number; ready: boolean }[];
  };
};

export type RoomCreateRequest = {
  type: 'ROOM_CREATE';
  data: RoomSetting;
};
export type RoomListRequest = { type: 'ROOM_LIST' };
export type RoomListResponse = {
  state: 'ROOM_LIST';
  data: Room[];
};

/* ───────── 방 설정 변경 ───────── */
export type RoomChangeRequest = {
  type: 'ROOM_CHANGE';
  data: RoomSetting;
};
export type RoomChangeResponse = {
  state: 'ROOM_CHANGE';
  data: RoomSetting & { maxMemberCount?: number };
};

/* ───────── 실시간 방 상태 ───────── */
export type RoomUserResponse = {
  state: 'ROOM_USER';
  data: RoomMember;
};
export type RoomMaxMemberChangeRequest = {
  type: 'ROOM_MAX_MEMBER_CHANGE';
  data: { maxMembers: number };
};
export type RoomMaxMemberChangeResponse = {
  state: 'ROOM_MAX_MEMBER_CHANGE';
  data: number;
};

export type RoomLeaveRequest = { type: 'ROOM_LEAVE' };
export type RoomLeaveResponse = {
  state: 'ROOM_LEAVE';
  data: string;
};
export type RoomDeleteResponse = {
  state: 'ROOM_DELETE';
  data: string;
};

/* ───────── 게임 패킷 ───────── */
export type GameStartRequest = {
  type: 'GAME_START';
};
export type GameStartResponse = {
  state: 'GAME_START';
  data: string; // "게임 시작"
};

export type GameKeywordImgResponse = {
  state: 'GAME_KEYWORD_IMGPATH';
  data: { keywordName: string; imagePath: string };
};

export type GameReadyRequest = {
  type: 'GAME_READY';
  data: { userId: number; ready: boolean };
};

// ✅ 서버 명세에 맞춰 roomId 추가 (readyCount, userId, ready, roomId)
export type GameReadyResponse = {
  state: 'GAME_READY';
  data: { roomId: string; readyCount: number; userId: number; ready: boolean };
};

export type GameTimeResponse = {
  state: 'GAME_TIME';
  data: number; // 10 → 1
};

export type ImgBroadcastResponse = {
  state: 'IMG';
  data: { userId: number; imagePath: string }[];
};

/* ───────── 메시지 패킷 ───────── */

export type RoomMessageRequest = {
  type: 'ROOM_MESSAGE';
  data: ChatSocket;
}
export type RoomMessageResponse = {
  state: 'ROOM_MESSAGE';
  data: ChatSocket;
};

export type WhisperRequest = {
  type: 'WHISPER';
  data: {
    targetId: number;
    message: string;
    nickName: string;
  };
};
export type WhisperResponse = {
  state: 'WHISPER';
  data: ChatSocket;
};

export type TotalMessageRequest = {
  type: 'TOTAL_MESSAGE';
  data: ChatSocket;
};
export type TotalMessageResponse = {
  state: 'TOTAL_MESSAGE';
  data: ChatSocket;
};


/* ───────── 친구 패킷 ───────── */
export type FriendListRequest = {
  type: 'FRIEND_LIST';
  data: { friendIds: number[] };
};
export type FriendListResponse = {
  state: 'FRIEND_LIST';
  data: { id: number; state: 'WAITING' | 'ONLINE' | 'GAMING' | 'OFFLINE' }[];
};
export type FriendFollowRequest = {
  type: 'FRIEND_FOLLOW';
  data: { targetId: number; password?: string };
};

export type FriendInviteRequest = {
  type: 'FRIEND_INVITE';
  data: { inviteId: number; targetId: number; nickName: string };
}
export type FriendInviteResponse = {
  state: 'FRIEND_INVITE';
  data: { inviteId: number; nickName: string };
}

export type FriendInvitePermitRequest = {
  type: 'FRIEND_INVITE_PERMIT';
  data: { inviteId: number, password?: string};
}

export type RoomPasswordRequest = {
  type: 'ROOM_PASSWORD';
  data: { targetId: number };
}
export type RoomPasswordResponse = {
  state: 'ROOM_PASSWORD';
  data: { password: boolean };
}

/* ───────── 방 강퇴 ───────── */
export type RoomKickRequest = {
  type: 'ROOM_KICK';
  data: { userId: number };
};

export type RoomKickResponse = {
  state: 'ROOM_KICK';
  data: string;
};

/* ───────── 공통 ───────── */
export type BadResponse = { state: 'BAD'; data: string };
export type InformationResponse = { state: 'INFORMATION'; data: string };

export type ResultResponse = {
  state: 'RESULT';
  data: { userId: number; resultCount: number }[];
};

export type GameNavigationResponse = {
  state: 'GAME_NAVIGATION';
  data: string;
};

/* ───────── 유니온 타입 ───────── */
export type wsMessage =
  | LoginRequest
  | LoginResponse
  | LogoutRequest
  | LogoutResponse
  | RoomJoinRequest
  | RoomJoinResponse
  | RoomCreateRequest
  | RoomListRequest
  | RoomListResponse
  | RoomChangeRequest
  | RoomChangeResponse
  | RoomUserResponse
  | RoomMaxMemberChangeRequest
  | RoomMaxMemberChangeResponse
  | RoomLeaveRequest
  | RoomLeaveResponse
  | RoomDeleteResponse
  | RoomKickRequest
  | RoomKickResponse
  | GameStartRequest
  | GameStartResponse
  | GameKeywordImgResponse
  | GameReadyRequest
  | GameReadyResponse
  | GameTimeResponse
  | ImgBroadcastResponse
  | FriendListRequest
  | FriendListResponse
  | FriendFollowRequest
  | FriendInviteRequest
  | FriendInviteResponse
  | FriendInvitePermitRequest
  | RoomPasswordRequest
  | RoomPasswordResponse
  | BadResponse
  | InformationResponse
  | ResultResponse
  | GameNavigationResponse;