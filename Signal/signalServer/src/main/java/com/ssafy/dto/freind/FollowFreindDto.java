package com.ssafy.dto.freind;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class FollowFreindDto {
    private int targetId;
    private String password;
}
