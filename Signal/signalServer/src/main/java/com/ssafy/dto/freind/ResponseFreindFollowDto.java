package com.ssafy.dto.freind;

import com.ssafy.dto.user.UserDto;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@AllArgsConstructor
@Builder
public class ResponseFreindFollowDto {
    private String roomId;
    private String title;
    private String password;
    private int readyCount;
    private int discussionTime;
    private int maxRounds;
    //private int maxMemberCount;
    private List<UserDto> members;
}
