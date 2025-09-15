package com.ssafy.dto.user;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

@AllArgsConstructor
@Builder
@Data
public class UserDto {
    private int id;
    private boolean isHost;
}
