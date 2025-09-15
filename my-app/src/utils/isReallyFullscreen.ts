/**
 * 브라우저 창이 화면을 사실상 꽉 채우고 있는지 판정
 * - F11 전용이 아니라 ‘창 최대화’ 상태까지 허용
 * - 허용 오차(기본 16px) 내에서만 false → true 전환
 */
export function isReallyFullscreen(allowance = 16): boolean {
  // 브라우저 장식까지 포함한 실제 창 크기
  const widthDiff  = Math.abs(window.outerWidth  - screen.availWidth);
  const heightDiff = Math.abs(window.outerHeight - screen.availHeight);

  return widthDiff <= allowance && heightDiff <= allowance;
}
