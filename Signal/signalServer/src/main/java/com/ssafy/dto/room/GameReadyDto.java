package com.ssafy.dto.room;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class GameReadyDto {
    private int userId;
    private boolean ready;
}
