import {
  allChatingMessageList,
  freindsList,
  setPlayerState,
  MemberState,
  playerState,
  roomMessageList,
  roomList,
  setIsFreindsPannel,
  setIsRoomPannel,
  setIsAllChatingPannel,
  setRoomMessageList,
  setAllChatingMessageList,
  setWhisperMessageQueue,
  setFreindsList,
  setRoomList
} from './tcpClient.js';

import { safeLog } from './LogUtil.js'; // 👈 LogUtil도 ESM으로 바꿔야 함

function handleLOGIN(data) {
  safeLog(`🔑 [로그인 확인] ${data}`);
  setPlayerState(MemberState.ONLINE);
}

function handleJOIN(data) {
  safeLog(`🟢 [방 참여 확인] ${data}`);
  setPlayerState(MemberState.WAITING);
}

function handleROOM_CREATE(data) {
  safeLog(`🟢 [방 생성 확인] ${data}`);
  setPlayerState(MemberState.WAITING);
}

function handleROOM_LIST(data) {
  safeLog(`📋 [방 목록]`);

  const updatedList = [];

  if (Array.isArray(data)) {
    data.forEach((room, i) => {
      safeLog(`  ${i + 1}. [${room.roomId}] ${room.name}`);
      updatedList.push({
        roomId: room.roomId,
        name: room.name
      });
    });
    setRoomList(updatedList);
  } else {
    safeLog("  ❌ 방 목록 없음");
    setRoomList([]);
  }
}

function handleROOM_LEAVE(data) {
  safeLog(`🟢 [방 떠남 확인] ${data}`);
  setPlayerState(MemberState.ONLINE);
  setRoomMessageList([]);
}

function handleROOM_DELETE(data) {
  safeLog(`❌ [방 삭제 확인] ${data}`);
  setPlayerState(MemberState.ONLINE);
  setRoomMessageList([]);
}

function handleMESSAGE(data) {
  console.log(playerState);
  if (MemberState.WAITING !== playerState && MemberState.GAMING !== playerState)
    return;

  safeLog(`📢 [룸 채팅] ${data}`);
  handleChatMessage(data, roomMessageList, setRoomMessageList);
}

function handleBAD(data) {
  safeLog(`요청이 잘못되었습니다. 응답 : ${data}`);
}

function handleWHISPER(data) {
  safeLog(`🤫 [귓속말] ${data}`);
  handleChatMessage(data, whisperMessageQueue, setWhisperMessageQueue);
}

function handleTOTAL_MESSAGE(data) {
  if (!isAllChatingPannel) return;

  safeLog(`📢 [전체 채팅] ${data}`);
  handleChatMessage(data, allChatingMessageList, setAllChatingMessageList);
}

function handleFREINDLIST(data) {
  let parsed;
  try {
    parsed = JSON.parse(data);
  } catch (e) {
    console.error("❌ JSON 파싱 오류:", e);
    return;
  }

  if (!Array.isArray(parsed)) {
    console.error("❌ 데이터 형식 오류: 배열이 아닙니다", parsed);
    return;
  }

  const newList = parsed.map(item => ({
    nickName: item.nickName,
    message: item.state,
    timestamp: new Date().toISOString()
  }));

  setFreindsList(newList);
}

function handleFREINDFOLLOW(data) {
  if (data === "BAD") {
    console.log("접근 실패");
  } else {
    console.log(`접근 완료 :  ${data}`);
  }
}

function handleUnknown(state, data) {
  safeLog(`❓ [알 수 없는 응답 상태: ${state}]`, data);
}

function handleChatMessage(data, messageList, setter) {
  let parsed;
  try {
    parsed = JSON.parse(data);
  } catch (e) {
    console.error("❌ JSON 파싱 오류:", e);
    return;
  }

  const newMessage = {
    nickName: parsed.nickName,
    message: parsed.message,
    timestamp: new Date().toISOString()
  };

  safeLog(`💬 [방 채팅] ${newMessage.nickName}: ${newMessage.message}`);
  setter([...messageList, newMessage]);
}

export {
  handleLOGIN,
  handleBAD,
  handleJOIN,
  handleROOM_LEAVE,
  handleROOM_CREATE,
  handleROOM_LIST,
  handleROOM_DELETE,
  handleMESSAGE,
  handleTOTAL_MESSAGE,
  handleWHISPER,
  handleFREINDLIST,
  handleFREINDFOLLOW,
  handleUnknown
};
