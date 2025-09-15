package com.ssafy.dto.img;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

@Data
@AllArgsConstructor
@Builder
public class ResponseImageDto {
    private int userId;
    private String imagePath; // Base64 문자열
}
