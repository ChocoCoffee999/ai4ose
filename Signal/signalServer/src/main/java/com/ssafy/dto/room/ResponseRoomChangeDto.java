package com.ssafy.dto.room;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

//제목 , 비밀번호 , 토론시간 , 라운드 수

@Data
@AllArgsConstructor
@Builder
public class ResponseRoomChangeDto {
    private String title;
    private String password;
    private int discussionTime;
    private int maxRounds;
}
