import defaultProfile from '@/assets/default_profile.png';

/*
 * 프로필없으면 기본사진 나타내는 유틸하나 만들게요
 */
export const getSafeProfileImageUrl = (profileImageUrl?: string): string => {
  
  if (!profileImageUrl || profileImageUrl.trim() === '') {
    return defaultProfile;
  }
  
  // 상대 경로인 경우 (절대 경로가 아닌 경우)
  if (!profileImageUrl.startsWith('http://') && !profileImageUrl.startsWith('https://')) {
    // 상대 경로는 유효한 것으로 간주
    return profileImageUrl;
  }
  
  // 절대 URL인 경우 유효성 검사
  try {
    new URL(profileImageUrl);
    return profileImageUrl;
  } catch {
    return defaultProfile;
  }
};

/**
 * 업로드된 프로필 이미지 URL인지 확인하는 함수
 * 기본 이미지나 빈 값이 아닌 실제 업로드된 이미지인지 판단
 */
export const isUploadedProfileUrl = (imageUrl?: string): boolean => {
  if (!imageUrl || imageUrl.trim() === '') {
    return false;
  }
  
  // 기본 이미지인지 확인 (파일명에 'default'가 포함되어 있거나 기본 이미지 경로인 경우)
  if (imageUrl.includes('default') || imageUrl.includes('default_profile')) {
    return false;
  }
  
  // 상대 경로이거나 절대 URL인 경우 모두 유효한 업로드된 이미지로 간주
  return true;
};

/**
 * 이미지 로드 실패 시 기본 이미지로 fallback하는 핸들러
 */
export const handleImageError = (event: React.SyntheticEvent<HTMLImageElement, Event>) => {
  const img = event.currentTarget;
  img.src = defaultProfile;
};
