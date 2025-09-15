export interface ProfileImage {
  profileId: number;
  profileImageUrl: string;
}

export type FriendState = 'WAITING' | 'ONLINE' | 'GAMING' | 'OFFLINE';

export interface FriendInfo {
  friendId: number;
  friendNickname: string;
  friendEmail: string;
  profileImage: ProfileImage;
  state?: FriendState; // WebSocket으로 받은 상태를 병합(선택적)
}

export interface FriendRequestInfo {
  requestId: number;
  friendId: number;
  friendNickname: string;
  friendEmail: string;
  userProfileImage?: ProfileImage;
}

export interface User {
    userId: number;
    nickname: string;
    email: string;
    registDate: string; // 필요하다면 프론트에서 Date로 파싱해서 사용
    profileImage?: ProfileImage;
    
    friends?: FriendInfo[];

    friendsRequestsReceived?: FriendInfo[];
    friendsRequestsSent?: FriendInfo[];
}

export interface SearchUserResult {
  userId: number;
  nickname: string;
  profileImage?: ProfileImage;
}

export interface RegisterRequest {
    email: string;
    authCode: number | '';
    password: string;
    passwordConfirm: string;
    nickname: string;
}

export type LoginRequest = Pick<RegisterRequest, 'email' | 'password'>;

export type LoginResponse = Pick<User, 'userId' | 'nickname'>;

export type PasswordResetRequest = Pick<RegisterRequest, 'email' | 'authCode' | 'password' | 'passwordConfirm'>;
