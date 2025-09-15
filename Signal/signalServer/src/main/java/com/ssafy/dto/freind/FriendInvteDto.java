package com.ssafy.dto.freind;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class FriendInvteDto {
    private int inviteId;
    private int targetId;
    private String nickName;
}
