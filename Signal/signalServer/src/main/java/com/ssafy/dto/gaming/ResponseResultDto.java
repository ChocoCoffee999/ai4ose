package com.ssafy.dto.gaming;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.util.List;

@AllArgsConstructor
@Builder
@Data
public class ResponseResultDto {
    int userId;
    int resultCount;
}
