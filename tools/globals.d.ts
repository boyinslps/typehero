/* 測試旗標（window.__NW_STAGES__、__BOARD_ROT__ 等）在型別檢查裡一律當成「可能存在」。
   為什麼不逐一宣告：旗標清單之後會收進 config/flags.js，那時才有單一來源可以宣告。 */
interface Window {
  [flag: `__${string}__`]: any;
  [flag: `__${string}`]: any;
}

/* Firebase SDK 是用網址 import（學生端零建置），tsc 解不到；svc/fb.js 是唯一用到的地方，型別當 any */
declare module "https://www.gstatic.com/firebasejs/11.0.1/*";
