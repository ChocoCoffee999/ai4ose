package com.ssafy.dto.room;


import com.ssafy.dto.user.UserDto;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@AllArgsConstructor
@Builder
public class ResponseRoomInfoDto {
    private String roomId;
    private String title;
    private String password;
    private int discussionTime;
    private int maxRounds;
    private int maxMemberCount;
    private boolean inProgress;
    private List<UserDto> members;
}
