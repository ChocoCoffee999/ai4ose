package com.ssafy.dto.room;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

@Data
@AllArgsConstructor
@Builder
public class ResponsePasswordCheckRoomDto {
    private boolean isPassword;
}
