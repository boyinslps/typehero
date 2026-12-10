/* 稱號詞條的特效階級（0＝沒有特效，所以抓蟲新手不在表裡）。
   放在 data/ 是因為 art/（畫特效）與 core/progress/title-fx.js（判斷）都要讀，而 art 只准依賴 data。
   數字越大越華麗：1～3 是 glitch 由輕到重，4（職業除錯師）是「駭客任務」代碼雨。
   不放進 words.js 的列裡，是為了不動詞條的資料格式（驗證、黃金輸出）；之後別的系列要加特效，加在這張表。 */
/** @type {Record<string, number>} */
export const TITLE_FX_RANK = { bug3: 1, bug5: 2, bug10: 3, bugking: 4 };
export const TITLE_FX_MAX = 4;
