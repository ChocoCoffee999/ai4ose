package com.ssafy.dto.room;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

@Data
@AllArgsConstructor
@Builder
public class ResponseGameReadyDto {
    private String roomId;
    private int userId;
    private boolean ready;
    private int readyCount;
}
