---
name: typehero-gear-art
description: 打字勇者畫裝備圖（武器、頭盔、盔甲、護手、護腳）的固定流程：抽外型參考、用 PX 程式畫、登記、預覽、lint。任何新增或修改裝備與武器像素圖時先用它。
---

# 畫裝備圖

流程全文在 `docs/UI-ART-SPEC.md` 的「畫裝備（武器與防具）的固定流程」；這裡只放指令。

```bash
node tools/art/weapon-pick.mjs <staff|bow|dagger|crossbow> <魔物id>   # 抽沒用過的武器外型
node tools/art/armor-pick.mjs <hat|vest|gloves|boots> <套裝id>        # 抽沒用過的防具外型
node tools/art/gear-preview.mjs out.png gear:coo_g_hat weapon:coo_bow --scale 8   # 預覽，要自己讀圖
node tools/art/gear-lint.mjs gear:coo_g_hat                           # 孤點、色數、光源、填滿率
```

- 圖寫在 `art/gear-sets.js`；參考庫 `art/weapon-ref.js`、`art/armor-ref.js`；鍵對照 `docs/research/GEAR-KEY-MAP.md`。
- 只用 `PX`／`art/core.js` 程式畫，不放圖檔；顏色沿用魔物原色；屬性只剩外觀。
- 已上線的鍵不能改名；同類外型不重複；畫完在 `ASSIGNED` 登記、看圖、再回報。
- 只動 `art/`、`tools/art/`、`docs/`；接進 `data/`、`core/` 的事走工作流程（`docs/development/WORKFLOW.md`）。
