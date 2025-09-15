package com.ssafy.dto.gaming;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

@AllArgsConstructor
@Builder
@Data
public class ResponseRoundDto {
    private int userId;
    private int curRound;
}
