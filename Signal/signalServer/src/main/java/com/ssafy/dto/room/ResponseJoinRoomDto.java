package com.ssafy.dto.room;

import com.ssafy.dto.user.UserDto;
import com.ssafy.dto.user.UserReadyDto;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@AllArgsConstructor
@Builder
public class ResponseJoinRoomDto {
    private String roomId;
    private String title;
    private String password;
    private int readyCount;
    private int discussionTime;
    private int maxRounds;
    private int maxMemberCount;
    private List<UserDto> members;
    private List<UserReadyDto> memberReads;
}
