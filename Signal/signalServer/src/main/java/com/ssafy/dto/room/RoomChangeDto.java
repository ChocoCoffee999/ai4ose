package com.ssafy.dto.room;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

//제목 , 비밀번호 , 토론시간 , 라운드 수

@Data
@NoArgsConstructor
public class RoomChangeDto {
    private String title;
    private String password;
    private int discussionTime;
    private int maxRounds;

}
