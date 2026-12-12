# 裝備鍵對照表（美術 ↔ 資料 ↔ 存檔）

給「把新裝備接進遊戲（步驟 B）」的人。**名字與品質範圍都是起點**，老師還沒逐件確認。
存檔裡每件裝備的 `k` 就是 `GEAR_DEFS` 的鍵；`cleanGear` 不認得的 `k` 會整件丟掉，所以**已上線的 7 件鍵不能改名**。

## 防具 24 件（圖：`GR[圖鍵]`；`art/gear-sets.js` 註冊，已上線的舊鍵直接別名到新圖）
| 套裝 | 部位 | 遊戲鍵 `k` | 名字（起點） | 圖鍵 | 狀態 |
|---|---|---|---|---|---|
| 咕咕套（草原） | 頭盔 | `coo_hat` | 咕咕帽 | `coo_g_hat` | 已上線，鍵不變 |
| | 盔甲 | `coo_g_vest` | 咕咕羽衣 | `coo_g_vest` | 新 |
| | 護手 | `coo_gloves` | 羽毛護手 | `coo_g_gloves` | 已上線 |
| | 護腳 | `coo_g_boots` | 咕咕爪靴 | `coo_g_boots` | 新 |
| 疾風套（森林） | 頭盔／盔甲／護手／護腳 | `coo_f_hat` `coo_f_vest` `coo_f_gloves` `coo_f_boots` | 疾風盔／疾風甲／疾風護手／疾風靴 | 同鍵 | 新 |
| 菇菇套（草原） | 頭盔 | `shroom_cap` | 蘑菇帽 | `shroom_g_hat` | 已上線 |
| | 盔甲／護手／護腳 | `shroom_g_vest` `shroom_g_gloves` `shroom_g_boots` | 菇菇背心／菇菇護腕／菇菇鞋 | 同鍵 | 新 |
| 森菇套（森林） | 四件 | `shroom_f_hat` `shroom_f_vest` `shroom_f_gloves` `shroom_f_boots` | 森菇兜帽／森菇皮甲／森菇護手／森菇涼鞋 | 同鍵 | 新 |
| 泡泡套（草原） | 頭盔 | `frog_g_hat` | 泡泡帽 | `frog_g_hat` | 新 |
| | 盔甲 | `frog_vest` | 蛙皮背心 | `frog_g_vest` | 已上線 |
| | 護手 | `frog_g_gloves` | 泡泡蹼手套 | `frog_g_gloves` | 新 |
| | 護腳 | `frog_boots` | 泡泡靴 | `frog_g_boots` | 已上線 |
| 炎牙套（森林） | 頭盔 | `wolf_f_hat` | 炎牙盔（原 `wolf_helm`，分支 new-gear-sets 那件作廢） | `wolf_f_hat` | 新 |
| | 盔甲 | `wolf_mail` | 炎狼皮甲 | `wolf_f_vest` | 已上線 |
| | 護手 | `wolf_f_gloves` | 狼爪護手 | `wolf_f_gloves` | 新 |
| | 護腳 | `wolf_f_boots` | 炎狼靴 | `wolf_f_boots` | 新 |

已上線 6 件防具＋炎牙刀共 7 件；新防具 **18 件**。

## 武器 12 把（圖：`W[wk]`）
| 魔物 | 長弓 | 雙刀 | 法杖 | 連弩 |
|---|---|---|---|---|
| 咕咕 | `coo_bow` | `coo_dagger` | — | — |
| 毒菇（跳跳菇） | — | — | `shroom_staff` | `shroom_crossbow` |
| 泡泡蛙 | `frog_bow` | `frog_dagger` | `frog_staff` | `frog_crossbow` |
| 炎牙狼 | `wolf_bow` | **`flame_dagger`（舊鍵，圖已別名到 `wolf_dagger`）** | `wolf_staff` | `wolf_crossbow` |

- 新武器 **11 把**；`wk` 要等於上表的圖鍵，要有 `base`（bow／dagger／staff／crossbow）。**步驟 B 實作（2026-12-12）：新裝備放 `data/gear-loot.js` 的 `LOOT_DEFS`（裝備列）與 `LOOT_WEAPONS`（武器資料，等於 `EXTRA_WEAPONS` 的形狀），不放進 `GEAR_DEFS`／`EXTRA_WEAPONS`**——打造清單、圖鑑來源、教師頁圖紙清單都是逐列走那兩張表，混進去每個迴圈都要多一道過濾。`gearDef`、`weaponInfo`、`weaponBase` 多查這兩張表。
- 規格 §3.1 的「木長弓、木雙刀、木法杖、木連弩」是外觀色分類；圖鍵以上表為準（咕咕＝木系弓與刀、跳跳菇＝木系杖與弩）。
- **新武器不要寫 `elem`**：`gearMul` 在步驟 D 之前還會乘屬性，寫了會改到數字。屬性只當外觀時用別的欄位（例 `look`）。
- `heroLook`（`core/gear/look.js`）只特判 `flame_dagger`；新 `wk` 要經 `weaponBase` 換成 bow／dagger／staff／crossbow，否則人物圖壞掉。

## 品質範圍（起點，來自 `docs/research/GEAR-TABLE-AFFIX.md` §2）
草原三套：頭盔、護手 灰～藍；盔甲、護腳 灰～紫。森林三套：頭盔、護手 綠～紫；盔甲、護腳 綠～橙。主題武器 灰～橙（炎牙刀 藍～橙）。
