package com.ssafy.b205.dto;

import com.ssafy.b205.domain.UserProfileImage;
import lombok.AllArgsConstructor;
import lombok.Data;

import java.sql.Timestamp;

@Data
@AllArgsConstructor
public class UserResponseDto {
    private Integer userId;
    private String nickname;
    private String email;
    private Timestamp registDate;
    private UserProfileImage profileImage;
}
