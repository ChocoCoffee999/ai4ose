package com.ssafy.b205.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class UserProfileImageResponseDto {
    private Integer userId;
    private String profileImageUrl;
}
