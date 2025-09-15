package com.ssafy.b205.dto;

import lombok.Data;

@Data
public class UserRequestDto {
    private String password;
    private String nickname;
    private String email;
}
