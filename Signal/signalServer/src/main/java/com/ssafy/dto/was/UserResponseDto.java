package com.ssafy.dto.was;

import lombok.Getter;
import lombok.Setter;
import lombok.ToString;

import java.sql.Timestamp;

@ToString
@Getter
@Setter
public class UserResponseDto {
    private Integer memberId;
    private String password;
    private String nickname;
    private String email;
    private Timestamp registDate;
}
