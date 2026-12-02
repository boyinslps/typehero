# 架構第一階段（分析與設計）

> 2026-12-02，基準 `f086e3d`（v3.17.0）。只分析與設計，沒有改程式碼或測試。

完整內容拆成 [`docs/architecture/`](architecture/)，從 [OVERVIEW.md](architecture/OVERVIEW.md) 開始讀：

| 檔案 | 內容 |
|---|---|
| [OVERVIEW.md](architecture/OVERVIEW.md) | 索引、結論、前 5 大風險、第二階段順序、需要老師決定的事 |
| [CURRENT-STATE.md](architecture/CURRENT-STATE.md) | 現況盤點與問題清單（附行號）、敏感資訊掃描 |
| [DEPENDENCY-GRAPH.md](architecture/DEPENDENCY-GRAPH.md) | 全域／原世界／新世界／教師頁／依賴（現況與目標） |
| [DATA-FLOW.md](architecture/DATA-FLOW.md) | 存檔、戰鬥結算、信箱、排行、老師端資料流 |
| [FIREBASE-DATA.md](architecture/FIREBASE-DATA.md) | 集合、欄位、規則強度、存檔版本、刪鍵陷阱 |
| [MODULE-INDEX.md](architecture/MODULE-INDEX.md) | 模組索引草案 |
| [TARGET-ARCHITECTURE.md](architecture/TARGET-ARCHITECTURE.md) | 目標架構、物品資料庫、三個情境的上下文成本 |
| [MIGRATION-PLAN.md](architecture/MIGRATION-PLAN.md) | 遷移階段、驗收、安全守則、AI 協作系統、守門設計 |
| [ADR/](architecture/ADR/) | 001 零建置、002 單一來源、003 Firebase 轉接 |
