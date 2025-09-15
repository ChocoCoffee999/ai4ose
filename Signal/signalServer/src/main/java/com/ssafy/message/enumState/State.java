package com.ssafy.message.enumState;

public enum State {
    LOGIN,
    LOGOUT,
    // 방관련
    ROOM_JOIN,
    ROOM_PASSWORD,
    ROOM_CREATE,
    ROOM_KICK,
    ROOM_USER,
    ROOM_LIST,
    ROOM_CHANGE,
    ROOM_MAX_MEMBER_CHANGE,
    ROOM_LEAVE,
    ROOM_DELETE,
    //
    // 메세지 관련
    ROOM_MESSAGE,
    WHISPER,
    TOTAL_MESSAGE,
    //
    // 게임 실행
    GAME_START,
    GAME_READY,
    GAME_LOADING,
    GAME_NAVIGATION,
    GAME_KEYWORD_IMGPATH,
    //
    // 게임 중 관련
    VOTE,
    ROUND,
    DISCUSSIONTIME,
    KEYWORDTIME,
    RESULT,
    IMG,
    //
    // 친구 목록 관련
    FRIEND_LIST,
    FRIEND_FOLLOW,
    FRIEND_INVITE,
    FRIEND_INVITE_PERMIT,
    //
    // 안내 메세지
    BAD, // 잘못된 요청
    INFORMATION, // 정보 전달
    // 정보 전달 관려
    GAME_AIRESULT,
    GAME_HUMANRESULT,
    GAME_CALCURESULT,
}

