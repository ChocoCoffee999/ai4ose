package com.ssafy.dto.user;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

@AllArgsConstructor
@Builder
@Data
public class RoomUserChangeDto {
    private int id;
    private boolean isHost;
    private boolean isLeave;
}
