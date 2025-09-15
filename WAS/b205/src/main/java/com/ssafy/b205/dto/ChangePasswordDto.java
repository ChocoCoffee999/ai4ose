package com.ssafy.b205.dto;

import lombok.Data;

@Data
public class ChangePasswordDto {
    String email;
    String newPassword;
}
