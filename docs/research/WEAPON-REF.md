# 武器外型參考庫（畫武器前先看這份）

> 為什麼有這份：12 把主題武器一開始只是「4 種基本款換色」，炎牙刀、羽刃、水刀全是同一個交叉雙刀的樣子。以後畫武器照下面流程，從參考庫抽樣子，不再從基本款改。
> 程式：`art/weapon-ref.js`（樣子清單、已分配表、`drawBlade` 畫刀函式）；抽樣工具 `tools/art/weapon-pick.mjs`。

## 流程（每次畫新武器都照做）
1. `node tools/art/weapon-pick.mjs <類別> <魔物id>`：列出這個類別的所有樣子、哪些已被用、抽一個還沒用過的。
2. 照樣子的參數畫（刀用 `drawBlade`；弓、弩、杖先寫在 `weapon-ref.js` 的樣子清單，再依 note 畫）。魔物特徵（羽毛、菇傘、泡泡、獠牙）加在**配件與顏色**上，不要改類別的基本樣子。
3. 畫完把「魔物→樣子」寫回 `art/weapon-ref.js` 的 `ASSIGNED`，再用 `tools/art/gear-preview.mjs` 看圖，`gear-lint.mjs` 檢查防具。
4. 樣子用完了就先補參考庫，**不要重複用**。

## 武器類別（遊戲的 4 類）對應真實樣子
遊戲玩法只有 4 類（`data/weapons.js` 的 base）：法杖 staff、長弓 bow、雙刀 dagger、連弩 crossbow。玩法不變，只在外型上從下面抽。

| 遊戲類別 | 真實樣子（id 名） | 畫的重點 |
|---|---|---|
| 雙刀 dagger | 匕首 dirk｜短劍 leaf｜彎刀 falchion｜蛇形刃 kris｜太刀 katana｜廓爾喀彎刀 kukri｜細劍 rapier | 看刀身：直／葉形／往前彎／波浪；長短與護手 |
| 長弓 bow | 長弓 long｜短弓 short｜反曲弓 recurve｜複合角弓 composite｜平弓 flat | 看弓臂：圓弧、兩端外翹、短粗 |
| 連弩 crossbow | 手弩 hand｜連發弩 repeat｜重弩 arbalest | 看大小與有沒有箭匣 |
| 法杖 staff | 長杖 staff｜短杖 wand｜權杖 scepter｜法球杖 orb | 看長度與頂端（寶珠、錘頭、爪抓球） |

## 這次分配（雙刀）
| 魔物 | 樣子 | 理由 |
|---|---|---|
| 初心的小刀 | 匕首 | 最基本 |
| 咕咕 | 短劍（葉形） | 像一片羽毛 |
| 泡泡蛙 | 蛇形刃 | 刀身像水波 |
| 炎牙狼 | 彎刀 | 像獠牙，刀尖往前彎；炎牙刀 |

- 遊戲裡這類武器叫「雙刀」，圖示現在畫「一把主刀」，不再是交叉兩把；玩法與名字不變。要不要把「雙刀」的圖示畫成「主刀＋小副刀」，請老師決定。
- 弓、弩、杖的樣子目前先列清單，下一輪畫弓、弩、杖時照同樣流程抽取。

## 資料來源（網路查證，內容摘要）
- 刀劍：[Types of swords（維基）](https://en.wikipedia.org/wiki/Types_of_swords)：直刃兩面開刃可砍可刺；彎刀單刃、刀尖往前彎、以砍為主；匕首介於小刀與短劍之間；太刀（katana）是單刃微彎、長 60 公分以上。蛇形刃、廓爾喀彎刀、細劍的樣子參考一般刀劍圖鑑（搜尋結果沒有逐項說明，屬通識，已標出）。
- 弓：長弓、平弓、反曲弓、複合弓、短弓的區別見[弓的種類說明](https://archery360.com/2020/07/16/types-of-traditional-bows/)與[反曲弓（維基）](https://en.wikipedia.org/wiki/Recurve_bow)：長弓弓臂圓弧、握把居中；平弓弓臂寬扁；反曲弓兩端外翹；複合弓用角、木、筋，可以做得很短。
- 弩與杖：搜尋結果沒有找到逐項說明，手弩／連發弩／重弩、長杖／短杖／權杖／法球杖是常見遊戲分類（例：[Warcraft 武器類型](https://warcraft.wiki.gg/wiki/Weapon_type) 把 Staff 與 Wand 分開）。
- 設計重點：[遊戲武器類型整理](https://juegostudio.com/blog/types-of-rpg-weapons) 提到弓看起來像佔位圖會毀掉遊戲幻想——所以外型要讓人一眼看得出是哪種。
