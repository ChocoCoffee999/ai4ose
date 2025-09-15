package com.ssafy.dto.img;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

@Data
@AllArgsConstructor
@Builder
public class ResponseImageAIDto {
    private int userId;
    private byte[] imageData; // Base64 문자열
}
