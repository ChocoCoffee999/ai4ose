package com.ssafy.b205.dto;

import lombok.Data;

@Data
public class LoginRequest {
    private String email;
    private String password;
}
