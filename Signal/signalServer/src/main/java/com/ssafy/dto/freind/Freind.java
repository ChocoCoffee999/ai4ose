package com.ssafy.dto.freind;

import com.ssafy.member.MemberState;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Builder
@Data
@AllArgsConstructor
@NoArgsConstructor
public class Freind {
    private int id;
    private MemberState state;
}
