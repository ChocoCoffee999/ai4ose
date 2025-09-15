import axios from 'axios';
import type { FriendInfo, SearchUserResult, FriendRequestInfo } from '../types/auth';

// const BASE_URL = 'http://192.168.31.250:8082/api/v1';
const BASE_URL = import.meta.env.VITE_WAS_URL+'/api/v1/friend';

// 친구 목록 조회 (내 친구 리스트 전체)
export async function fetchFriendList(userId: number): Promise<FriendInfo[]> {
  const res = await axios.get<FriendInfo[]>(`${BASE_URL}/${userId}`);
  return res.data;
}

// 닉네임으로 유저 검색 (부분일치)
export async function searchUserByNickname(nickname: string): Promise<SearchUserResult[]> {
  const res = await axios.get<SearchUserResult[]>(`${import.meta.env.VITE_API_URL}/api/v1/user`);
  // 예시: 부분일치 필터 (API가 서버사이드에서 바로 해주면 이 라인 필요 없음)
  return res.data.filter(user => user.nickname.includes(nickname));
}

// 친구 요청 보내기
export async function requestFriend(requesterId: number, receiverId: number) {
  return axios.post(`${BASE_URL}/request`, { requesterId, receiverId });
}

// 받은 친구 신청 목록
export async function fetchReceivedFriendRequests(userId: number): Promise<FriendRequestInfo[]> {
  const res = await axios.get<FriendRequestInfo[]>(`${BASE_URL}/request/${userId}`);
  return res.data;
}

// 보낸 친구 신청 목록
export async function fetchSentFriendRequests(userId: number): Promise<FriendRequestInfo[]> {
  const res = await axios.get<FriendRequestInfo[]>(`${BASE_URL}/receive/${userId}`);
  return res.data;
}

// 친구 요청 수락
export async function acceptFriendRequest(requestId: number) {
  return axios.get(`${BASE_URL}/accept/${requestId}`);
}

// 친구 요청 거절
export async function declineFriendRequest(requestId: number) {
  return axios.get(`${BASE_URL}/decline/${requestId}`);
}

// 친구 삭제
export async function deleteFriend(friendId: number) {
  return axios.delete(`${BASE_URL}/${friendId}`);
}

// 특정 닉네임으로 유저 정보 조회
export async function searchUserByNicknameExact(nickname: string): Promise<SearchUserResult | null> {
  const res = await axios.get<SearchUserResult>(`${import.meta.env.VITE_API_URL}/api/v1/user/find?nickname=${nickname}`);
  return res.data;
}