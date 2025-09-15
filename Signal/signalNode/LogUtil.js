const readline = require('readline');


function safeLog(message) {
  readline.clearLine(process.stdout, 0);        // 현재 줄 지움
  readline.cursorTo(process.stdout, 0);         // 커서를 줄의 맨 앞으로 이동
  console.log(message);                         // 메시지 출력                             // 다시 프롬프트 출력
}

module.exports = {
  safeLog
};