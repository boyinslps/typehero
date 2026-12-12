# 防具外型參考庫（畫新防具前先讀）

跟 `WEAPON-REF.md` 同一套流程：**查參考 → 分類 → 抽「這一格還沒用過」的樣子 → 畫 → 登記 → 預覽與檢查**。程式在 `art/armor-ref.js`，工具 `tools/art/armor-pick.mjs`。

## 流程（做新套裝或改圖都照這個）
1. `node tools/art/armor-pick.mjs hat 新套id`（vest／gloves／boots 同）→ 拿到推薦樣子。
2. 先看魔物特性（鳥＝羽毛與爪、菇＝傘蓋與孢子、蛙＝眼睛與蹼、狼＝耳朵與獠牙），再決定畫法；**顏色沿用魔物原本的主色**，靠形狀與配色區分，不亂換色相。
3. 在 `art/gear-sets.js` 的 `PAL`／`ART` 加一套（半邊 8 字元文字畫，左右鏡射成 16×16）。
4. 到 `art/armor-ref.js` 的 `ASSIGNED` 登記，同一格不重複。
5. `node tools/art/gear-preview.mjs 輸出.png gear:xxx … --scale 8`，**自己看圖**；再 `node tools/art/gear-lint.mjs`（孤點、色數、光源方向）。
6. 檢查：一眼認得出是哪隻魔物？同一格 6 套的外型彼此不同？16×16 縮小後還看得出？

## 類別（通識整理，標明不是逐項查證）
| 格 | 樣子 |
|---|---|
| 頭盔 | 兜帽、軟帽、碗盔、羽冠盔、角盔、頭環、傘帽 |
| 盔甲 | 長袍、背心、皮甲、鱗甲、鎖甲、板甲、披肩甲 |
| 護手 | 綁手、手套、護手甲、護腕、爪套、蹼手套 |
| 護腳 | 軟鞋、長靴、脛甲靴、爪靴、蹼靴、涼鞋、獠牙靴 |

## 這次分配（現況近似；逐件對照見程式 `ASSIGNED`）
咕咕＝羽冠＋披肩＋爪靴（原本咕咕帽像青蛙，已改成紅冠＋橘嘴＋耳羽）；疾風＝碗盔＋板甲，羽毛改成往下垂（原本像角）；菇菇＝傘帽；森菇＝兜帽、皮甲、涼鞋；泡泡＝眼睛頭環、鱗甲、蹼；炎牙＝角盔、鎖甲、爪套、獠牙靴。

## 資料來源
- 網路上找不到單一完整的 RPG 防具分類表；[Arena 基礎防具表（UESP）](https://en.uesp.net/wiki/Arena:Base_Armor)、[Realm Royale 防具種類](https://primagames.com/tips/realm-royale-all-armor-types-and-bonuses)、[World Anvil 防具與盾牌](https://www.worldanvil.com/w/the-arbour-coast-fivedaysdark/a/armor-and-shields-article) 只列出「頭／身／手／腳」四格與少數種類。
- 上面表格的細分（兜帽、碗盔、頭環、鱗甲、護手甲、脛甲、爪靴…）是通識與遊戲美術慣例，**不是逐項查證**。
