// ✅ ESM 방식으로 변환된 코드

import {
  handleRoomCreate,
  handleRoomList,
  handleJoinRoom,
  handleTotalMessage,
  handleRoomMessage,
  handleWhisper,
  handleGameStart,
  handleGameEnd,
  handleRoomLeave,
  handleDefault,
  handleLogin,
  handleFreindList,
  handleFreindFollow
} from './SignalHandlers.js';

export const MemberState = {
  WAITING: 'WAITING',
  ONLINE: 'ONLINE',
  GAMING: 'GAMING',
  OFFLINE: 'OFFLINE',
};

import { safeLog } from './LogUtil.js';
import * as responseHandler from './SignalResponseHandler.js';
import net from 'net';
import readline from 'readline';

const HOST = 'localhost';
const PORT = 8081;

let myId = Math.floor(Math.random() * 10000);
export let myNick = `user${myId}`;

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  prompt: '💬 명령어 입력 > '
});

export const client = new net.Socket();
export let playerState = MemberState.OFFLINE;

export function setPlayerState(state) {
  playerState = state;
}

export let isFreindsPannel = false;
export let isRoomPannel = false;
export let isAllcahtingPannel = false;

export let roomMessageList = [];
export let allChatingMessageList = [];
export let whisperMessageQueue = [];
export let freindsList = [];
export let roomList = [];

// Setter 함수들 추가
export function setIsFreindsPannel(value) {
  isFreindsPannel = value;
}

export function setIsRoomPannel(value) {
  isRoomPannel = value;
}

export function setIsAllChatingPannel(value) {
  isAllcahtingPannel = value;
}

export function setRoomMessageList(list) {
  roomMessageList = list;
}

export function setAllChatingMessageList(list) {
  allChatingMessageList = list;
}

export function setWhisperMessageQueue(list) {
  whisperMessageQueue = list;
}

export function setFreindsList(list) {
  freindsList = list;
}

export function setRoomList(list) {
  roomList = list;
}


client.on('data', (data) => {
  try {
    const raw = data.toString();
    const message = JSON.parse(raw);
    const { state, data: payload } = message;
    const handler = responseHandler[`handle${state}`];

    if (typeof handler === 'function') {
      handler(payload);
    } else {
      responseHandler.handleUnknown(state, payload);
    }
  } catch (e) {
    safeLog('❌ JSON 파싱 실패 또는 잘못된 응답:', e.message);
  }
});

client.connect(PORT, HOST, () => {
  safeLog(`✅ Connected to ${HOST}:${PORT}`);
  safeLog(`🧑‍💻 내 ID: ${myId}`);
  handleLogin(client, myId, myNick);
  showMenu();
  rl.prompt();
});

client.on('close', () => {
  safeLog('❌ 서버와 연결 종료됨');
  rl.close();
});

client.on('error', (err) => {
  console.error(`⚠️ 오류 발생: ${err.message}`);
});

function showMenu() {
  console.log('\n📋 사용 가능한 명령어');
  console.log('1. 방 생성');
  console.log('2. 방 목록');
  console.log('3. 방 참여');
  console.log('4. 방 나가기');
  console.log('5. 전체 채팅 보내기');
  console.log('6. 방 채팅 보내기');
  console.log('7. 귓속말 보내기');
  console.log('8. 게임 시작');
  console.log('9. 게임 종료');
  console.log('10. 친구 목록 요청');
  console.log('11. 친구 따라가기');
  console.log('0. 종료');
}

rl.on('line', (line) => {
  const input = line.trim();
  const [cmd, ...args] = input.split(' ');

  switch (cmd) {
    case '1':
      rl.question('방 이름: ', name => {
        handleRoomCreate(client, name);
        rl.prompt();
      });
      break;
    case '2':
      handleRoomList(client);
      rl.prompt();
      break;
    case '3':
      rl.question('참여할 방 ID: ', id => {
        handleJoinRoom(client, id);
        rl.prompt();
      });
      break;
    case '4':
      handleRoomLeave(client);
      rl.prompt();
      break;
    case '5':
      rl.question('보낼 메세지: ', msg => {
        handleTotalMessage(client, msg);
        rl.prompt();
      });
      break;
    case '6':
      rl.question('룸 메세지: ', msg => {
        handleRoomMessage(client, msg, myNick);
        rl.prompt();
      });
      break;
    case '7':
      rl.question('귓속말 대상 닉네임: ', nick => {
        rl.question('메세지: ', msg => {
          handleWhisper(client, nick, myNick, msg);
          rl.prompt();
        });
      });
      break;
    case '8':
      handleGameStart(client);
      rl.prompt();
      break;
    case '9':
      handleGameEnd(client);
      rl.prompt();
      break;
    case '10':
      rl.question('친구 닉네임들 (쉼표 구분): ', input => {
        const nickList = input.split(',').map(s => s.trim());
        handleFreindList(client, nickList);
        rl.prompt();
      });
      break;
    case '11':
      rl.question('따라갈 친구 닉네임: ', nick => {
        handleFreindFollow(client, nick);
        rl.prompt();
      });
      break;
    case '12':
      console.log('\n🟢 roomMessageList:', roomMessageList);
      console.log('🟢 allChatingMessageList:', allChatingMessageList);
      console.log('🟢 whisperMessageQueue:', whisperMessageQueue);
      console.log('🟢 freindsList:', freindsList);
      console.log('🟢 roomList:', roomList);
      rl.prompt();
      break;
    case '0':
      handleLogout();
      client.end();
      break;
    default:
      handleDefault(() => showMenu(), rl);
      break;
  }
});
