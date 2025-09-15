package com.ssafy.b205.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class DuplicateCheckResponseDto {
    private String field;
    private String value;
    private boolean duplicated;
}
