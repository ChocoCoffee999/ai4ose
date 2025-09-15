import {
  MemberState,
  setPlayerState,
  setIsFreindsPannel,
  setIsRoomPannel,
  setIsAllChatingPannel,
  setRoomMessageList,
  setAllChatingMessageList,
  setWhisperMessageQueue,
  setFreindsList,
  setRoomList
} from './tcpClient.js';

import { safeLog } from './LogUtil.js';

function handleLogin(client, id, nickName) {
  const payload = {
    type: 'LOGIN',
    data: JSON.stringify({
      memberId: id,
      nickName: nickName,
    }),
  };
  sendJson(client, payload);
}

function handleLogout() {
  const payload = { type: 'LOGOUT' };
  sendJson(null, payload);
  // 상태 초기화 예시
  setPlayerState(MemberState.OFFLINE);
  setIsFreindsPannel(false);
  setIsRoomPannel(false);
  setIsAllChatingPannel(false);
  setRoomMessageList([]);
  setAllChatingMessageList([]);
  setWhisperMessageQueue([]);
  setFreindsList([]);
  setRoomList([]);
}

function handleJoinRoom(client, roomId) {
  const payload = {
    type: 'JOIN',
    roomId: roomId,
  };
  sendJson(client, payload);
  setPlayerState(MemberState.WAITING);
  setIsRoomPannel(true); // 예시
}

function handleRoomCreate(client, roomName) {
  const payload = {
    type: 'ROOM_CREATE',
    data: roomName,
  };
  sendJson(client, payload);
  setIsRoomPannel(true); // 예시
}

function handleRoomList(client) {
  const payload = { type: 'ROOM_LIST' };
  sendJson(client, payload);
  setPlayerState(MemberState.WAITING);
  setIsRoomPannel(true); // 예시
}

function handleRoomLeave(client) {
  const payload = { type: 'ROOM_LEAVE' };
  sendJson(client, payload);
  setPlayerState(MemberState.ONLINE);
  setIsRoomPannel(false);
  setRoomMessageList([]);
}

function handleRoomDelete(client) {
  const payload = { type: 'ROOM_DELETE' };
  sendJson(client, payload);
  setPlayerState(MemberState.ONLINE);
  setIsRoomPannel(false);
  setRoomMessageList([]);
}

function handleRoomMessage(client, message, nickName) {
  const payload = {
    type: 'MESSAGE',
    data: {
      message: message,
      nickName: nickName,
    },
  };
  sendJson(client, payload);
}

function handleWhisper(client, targetId, nickname, message) {
  const payload = {
    type: 'WHISPER',
    targetId: targetId,
    nickname: nickname,
    data: message,
  };
  sendJson(client, payload);
}

function handleTotalMessage(client, message) {
  const payload = {
    type: 'TOTAL_MESSAGE',
    data: message,
  };
  sendJson(client, payload);
}

function handleGameStart(client) {
  const payload = { type: 'GAMESTART' };
  sendJson(client, payload);
  setPlayerState(MemberState.GAMING);
}

function handleGameEnd(client) {
  const payload = { type: 'GAMEEND' };
  sendJson(client, payload);
  setPlayerState(MemberState.ONLINE);
}

function handleFreindList(client, freindNicks) {
  const payload = {
    type: 'FREINDLIST',
    data: JSON.stringify(freindNicks),
  };
  sendJson(client, payload);
  setIsFreindsPannel(true); // 예시
}

function handleFreindFollow(client, targetNick) {
  const payload = {
    type: 'FREINDFOLLOW',
    data: targetNick,
  };
  sendJson(client, payload);
}

function handleDefault(rl) {
  safeLog('❌ 잘못된 명령입니다.');
  rl.prompt();
}

function sendJson(client, payload) {
  const STX = 0x02;
  const ETX = 0x03;
  const jsonStr = JSON.stringify(payload);
  const jsonBuffer = Buffer.from(jsonStr, 'utf-8');

  const framedBuffer = Buffer.alloc(2 + jsonBuffer.length);
  framedBuffer[0] = STX;
  jsonBuffer.copy(framedBuffer, 1);
  framedBuffer[framedBuffer.length - 1] = ETX;

  if (client) {
    client.write(framedBuffer);
  }
}

export {
  handleLogin,
  handleLogout,
  handleRoomCreate,
  handleRoomList,
  handleJoinRoom,
  handleRoomDelete,
  handleTotalMessage,
  handleRoomMessage,
  handleWhisper,
  handleGameStart,
  handleGameEnd,
  handleFreindList,
  handleRoomLeave,
  handleFreindFollow,
  handleDefault,
};
