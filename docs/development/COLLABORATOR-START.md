# 協作者上手（muse 與之後加入的人）

> 規則的完整版在 [`../../CLAUDE.md`](../../CLAUDE.md) 與 [`AI-CONTEXT.md`](AI-CONTEXT.md)，這頁只講「怎麼開始、怎麼不跟別人打架」。

## 1. 先讀（約 10 分鐘）
1. [`AI-CONTEXT.md`](AI-CONTEXT.md)：專案概觀、目錄分層、必守規則。
2. [`WORKFLOW.md`](WORKFLOW.md)：一個任務怎麼做、怎麼測。
3. 要找「某功能在哪個檔」：[`../architecture/MODULE-INDEX.md`](../architecture/MODULE-INDEX.md)。

## 2. 第一次設定
```powershell
git clone https://github.com/boyinslps/typehero.git
cd typehero
npm install
npm run check
```
`npm run check` 全過才開始改東西；沒過就先回報，不要硬改。

## 3. 開分支，不直接推 main
- 每個任務一個分支：`git switch -c muse/簡短說明`。
- 做完開 Pull Request，**由老師決定合併**。推 `main` 要老師明說可以。
- 改之前先 `git pull`；同一時間不要兩個人改同一個檔案（先在群組講一聲）。

## 4. 每次發版要做（缺一不可）
1. `config/version.js` 的 `APP_VERSION` 只加最後一碼（3.18.20 → 3.18.21）。
2. `data/versions.js` 的 `VERSION_LOG` 最前面加一筆；`CHANGELOG.md` 同步。
3. `npm run release:stamp`、`npm run docs:index`、`npm run check`。
4. 只跑改到的區塊的瀏覽器測試：`node tools/architecture/impact.mjs --git`，照它印的「跑法」跑。
5. 電腦教室的更新訊息（`pcclass` 的 `games/index.html`）由老師決定要不要改，沒說就不動。

## 5. 絕對不能進倉庫的東西
- 服務帳戶金鑰、通關密語、私鑰、任何 token。
- 學生姓名、座號、真實成績。

## 6. 給學生看的字、畫面、署名
- 文字用國小四到六年級看得懂的白話（用詞表 `GDD-NEWWORLD.md` §2.3）。
- 美術只用 `PX` 程式畫，不放圖檔。
- 保留「made by 資訊老師黃博胤」署名，背景用淡色，不用純白。

## 7. 權限
- GitHub：協作者（寫入），但照第 3 節走 PR。
- Firebase／Google Cloud：只給「檢視者」，要看用量再加「Monitoring 檢視者」；不要給「編輯者」，免得改到學生資料。
- 要動線上資料（Firestore）一律先把草稿給老師看。

made by 資訊老師黃博胤
