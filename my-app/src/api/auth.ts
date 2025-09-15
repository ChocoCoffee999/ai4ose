import axios from 'axios';
import type { RegisterRequest, LoginRequest, LoginResponse, PasswordResetRequest } from '../types/auth';
import imageCompression from 'browser-image-compression';

// const BASE_URL = 'http://192.168.31.250:8082/api/v1';
const BASE_URL = import.meta.env.VITE_WAS_URL+'/api/v1';


// 세션 기반 인증 (쿠키 자동 전송)
const createAuthAxios = () => {
  return axios.create({
    withCredentials: true, // 쿠키 자동 전송
    headers: {
      'Content-Type': 'application/json',
    },
  });
};

// 이메일 인증 코드 요청
export const sendAuthCode = async (email: string): Promise<void> => {
  await axios.get(`${BASE_URL}/email/request`, { params: { email } });
};

// 이메일 인증 코드 검증
export const verifyAuthCode = async (email: string, otp: string): Promise<boolean> => {
  try {
    // query params 형태로 전달
    await axios.get(`${BASE_URL}/email/verify`, { params: { email, otp } });
    return true;  // HTTP 200 응답이면 인증 성공
  } catch {   // (error)
    // HTTP status가 200이 아니면 catch로 빠짐 -> 인증 실패
    return false;
  }
};

// 회원가입 API
export const registerUser = async (data: RegisterRequest): Promise<void> => {
  const { email, password, nickname } = data;
  await axios.post(`${BASE_URL}/user`, { email, password, nickname }, { headers: { 'Content-Type': 'application/json' } });
};

// 로그인 API

export const loginUser = async (data: LoginRequest): Promise<LoginResponse> => {
  const response = await axios.post<LoginResponse>(`${BASE_URL}/auth/login`, data, { withCredentials: true });
  return response.data;
};



// 이메일 중복 체크
export const checkEmailDuplicate = async (email: string): Promise<boolean> => {
  try {
    const response = await axios.get(`${BASE_URL}/user/check`, { params: { email } });
    return response.data.duplicated === false;
  } catch {
    return false;
  }
};

// 닉네임 중복 체크
export const checkNicknameDuplicate = async (nickname: string): Promise<boolean> => {
  try {
    const response = await axios.get(`${BASE_URL}/user/check`, { params: { nickname } });
    return response.data.duplicated === false;
  } catch {
    return false;
  }
};

// 이메일 가입 여부 확인 (중복 체크와 반대 개념)
export const checkEmailExists = async (email: string): Promise<boolean> => {
  try {
    const response = await axios.get(`${BASE_URL}/user/check`, { params: { email } });
    return response.data.duplicated === true;
  } catch {
    return false;
  }
};

// 비밀번호 재설정 API (이메일 인증 후)
export const resetPassword = async (data: PasswordResetRequest): Promise<void> => {
  const { email, password } = data;
  await axios.put(`${BASE_URL}/user/change-password`, { email, newPassword: password }, { headers: { 'Content-Type': 'application/json' } });
};

// 비밀번호 변경 API (로그인한 사용자)
export const changePassword = async (email: string, newPassword: string): Promise<void> => {
  const authAxios = createAuthAxios();
  await authAxios.put(`${BASE_URL}/user/change-password`, { email, newPassword });
};

// // 내 정보 조회 (로그인한 사용자) - 인증 필요
export const getMyInfo = async (): Promise<any> => {
  const authAxios = createAuthAxios();
  const response = await authAxios.get(`${BASE_URL}/user/me`);
  return response.data;
};

// 특정 사용자 정보 조회 (userId 기반) - 인증 필요
export const getUserInfo = async (userId: number): Promise<any> => {
  const authAxios = createAuthAxios();
  const response = await authAxios.get(`${BASE_URL}/user/${userId}`);
  return response.data;
};

// 유저 정보 수정 - 인증 필요 (비밀번호 제외)
export const updateUserInfo = async (userId: number, data: { nickname?: string; email?: string; password?: string }): Promise<void> => {
  const authAxios = createAuthAxios();
  await authAxios.put(`${BASE_URL}/user/${userId}`, data);
};

// 프로필 이미지 업로드 - 인증 필요
export const uploadProfileImage = async (userId: number, imageFile: File): Promise<void> => {

  const options = { maxSizeMB: 1, maxWidthOrHeight: 1024 };
  const compressedFile = await imageCompression(imageFile, options);

  const formData = new FormData();
  formData.append('userId', userId.toString());
  formData.append('image', compressedFile);
  
  await axios.put(`${BASE_URL}/user/profile-image`, formData, { 
    withCredentials: true,
    headers: { 
      'Content-Type': 'multipart/form-data',
    } 
  });
};

// 회원 탈퇴 _인증 필요
export const deleteUser = async (userId: number): Promise<void> => {
  const authAxios = createAuthAxios();
  await authAxios.delete(`${BASE_URL}/user/${userId}`);
};

// 로그아웃_인증 필요
export const logout = async (): Promise<void> => {
  const authAxios = createAuthAxios();
  await authAxios.post(`${BASE_URL}/auth/logout`);
  // 세션 쿠키가 자동으로 제거
};

// 세션 확인 함수 (실제로는 서버에서 확인해야 함)
export const isAuthenticated = (): boolean => {
  // 세션 기반이므로 항상 true 반환 (실제 인증은 서버에서 확인)
  return true;
};