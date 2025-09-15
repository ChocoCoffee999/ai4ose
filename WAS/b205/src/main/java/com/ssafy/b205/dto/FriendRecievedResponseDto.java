package com.ssafy.b205.dto;

import com.ssafy.b205.domain.UserProfileImage;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class FriendRecievedResponseDto {
    private Integer requestId;
    private Integer friendId;
    private String friendNickname;
    private String friendEmail;
    private UserProfileImage userProfileImage;
}
