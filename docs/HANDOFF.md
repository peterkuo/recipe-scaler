# Recipe Scaler 專案交接

> **狀態：本機已驗收提交，待 GH 發布員單線建倉與 Pages 發布**

## 目標與使用情境

- 產品：**食譜份量與單位換算器 Recipe Scaler**（9 人陪審團公投榜 #074，對標 Paprika / Kitchen Calculator 80/20 核心）。
- 解決痛點：貼上食材清單一鍵縮放份量，支援杯匙克數與 50+ 常見食材密度換算；烤箱溫度與烤模尺寸不誤乘；100% 純前端離線、免登入、零廣告、3 秒即開。
- 目標裝置：全裝置 RWD（行動裝置 `390×844` 採「換算結果／編輯食材」雙分頁首屏直達；桌面 `1280×800` 雙欄並排編輯與即時換算）。
- 地區歸類：**（C）可泛化工具**（不標記 `data-region`；量杯標準 240 / 250 / 200 ml 收於「？」偏好設定）。

## 使用者已確認的偏好、專案例外及原因

- 當次明確授權直接依專業判斷完成實作、自動化測試驗收、本機 Git 首次提交、填妥 18 語系 `tools/directory-names.json` 與交接文件、登記 Local 清單並釋放鎖，無需中途停下詢問。
- **嚴守 GH 單線發布解耦規範**：本對話不執行 `gh repo create`、不等候 `gh-throttle.mjs` 冷卻、不推送 GitHub、不改寫 `webApps` 公開清單，統一交由常駐窗口「**GH 發布員**」單線排隊建倉與發布。
- `Beta` 發表標記：頁首顯示低調純文字 `v001 · Beta by TaiOne`（`version.js` 保持 `v001`）。

## 檔案分工、資料保存、版本與快取機制

- `index.html` / `style.css`：無印亞麻紙調（`#f6f2ea` / `#fffdf8` / `#475d45`），安全區 `--top-gap`、Top Layer `#toast`（`popover="manual"` + Undo，R098/R099）、`prefers-reduced-motion`、無外部 CDN、`@import` 或 `url()`。
- `ingredients.js`：純離線解析與換算引擎（分數／Unicode 分數／範圍／中英文單位／中文食材前置格式／55+ 種食材密度表／`°F↔°C` 換算與防誤乘／量杯標準 240/250/200ml）。
- `app.js`：UI 狀態與事件、`schemaVersion: 1` 安全 `localStorage`（僅使用 `getItem`/`setItem`/`removeItem` 相容歷史隔離）、R053/R102 可讀摘要分享與複製、清空 Undo、快速單項換算、收藏食譜與 JSON 匯出／匯入、全域錯誤防護。
- `locales.js`：18 語系完整介面文字與 `detectLanguage` 規則（繁中、英文與其餘 16 語系）。
- `site.js`：SW 註冊、手動／瀏覽器更新分流、`hasCustomRecipe()` 防中斷保護、GoatCounter `/recipe-scaler/`。
- `version.js`：`const RELEASE = 'v001';`；`sw.js` 採 `browser` / `manual` 雙快取隔離，含 `./ingredients.js`。
- `tools/icons.mjs`：純 Node 繪製極簡量杯圖示（`icons/app-{180,192,512}.png`）。

## 單檔離線版產生與驗收、授權和素材來源

- 單檔產生：`node tools/prepare-preview.mjs` 產生 `offline.html`（內嵌完整 MIT 授權與 JS/CSS，保留 `#feedback` 與 `#moreApps` 精確白名單連結）。
- `tools/history.mjs` 與 `tools/verify.mjs` 已將 R042 官方目錄連結 `#moreApps`（`https://peterkuo.github.io/webApps/`）與意見箱連結 `#feedback`（`https://peterkuo.github.io/webApps/feedback/?...`）列入精確白名單，其餘外部連結一律禁止。
- `history/index.json` 為 `[]`（首版尚無歷史舊版）。

## 施工前查核與適用規範狀態

- 查核日期：2026-12-26。
- 依據：`C:\projects\webApp\AGENTS.md`、`webapp-kit/AGENTS.md`、`START.md`、`design.md`、`languages.md`、`legal.md`、`publishing.md`、`docs/TASTE.md`。
- 已落實：R034（說明分段加粗）、R042（頁首不可點 `v001 · Beta by TaiOne` ＋ 問號底部目錄連結）、R053/R102（主頁複製／分享輸出可讀摘要）、R098/R099（Top Layer Toast ＋ 清空 4.2s Undo）、R100（語言下拉選單收進「？」頂端）、意見箱連結、GoatCounter、MIT 授權與 18 語系 `directory-names.json`。

## 共用測試清單與公開目錄狀態

- Local 清單：於收尾前執行 `node tools/catalog.mjs --add recipe-scaler 食譜份量換算器` 與 `--refresh`（登記於本機 `catalog.local` / `webApps.html`）。
- GitHub 公開目錄（`webApps`）：**尚未收錄（待 GH 發布員單線建倉、啟用 Pages、線上驗收後投遞 `directory-queue`）**。
- `tools/directory-names.json`：已填妥 18 語系當地顯示名稱並通過 `validateDirectoryNames`。

## 本機預覽、測試、建置及發布指令

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

- 發布指令（供 GH 發布員單線執行）：
  1. 確認本機 `main` 乾淨且 `origin` 指向 `https://github.com/peterkuo/recipe-scaler.git`（公開、Pages 來源 `main` 根目錄）。
  2. `node tools/publish.mjs`（沿用 `v001`，不再加一）。
  3. 確認 Pages 部署完成，檢查 `https://peterkuo.github.io/recipe-scaler/` 與 `version.js`，再投遞 `directory-queue` 同步公開清單。

## GitHub 儲存庫、分支、Pages 來源、正式網址（待建立）

- 狀態：**待 GH 發布員單線建倉與 Pages 發布**（本機目前為獨立 Git 倉，分支 `main`，尚無遠端 `origin`）。
- 預計儲存庫：`peterkuo/recipe-scaler`（Public）
- 預計 Pages 來源：`main` 分支 `/ (root)`
- 預計正式網址：`https://peterkuo.github.io/recipe-scaler/`
- 預計統計路徑：GoatCounter `/recipe-scaler/`（端點 `https://taione.goatcounter.com/count`）

## 已測項目與結果、實機待測項目

- **已通過（自動化）**：
  - `node --test tools/verify.mjs`：21/21 pass（含 18 語系、離線單檔、SW 快取、GoatCounter 隔離、孤兒控件、重複 id、解析與密度換算單元測試）。
  - `stability-lint recipe-scaler`：0 error(s), 0 warn(s)。
  - `stability-smoke recipe-scaler`：5/5 gates。
  - 無頭 Edge CDP 功能驗收（詳見交付摘要，暫存腳本已清除）：桌面 `1280×800` 與手機 `390×844` 無水平溢位、零 `console.error`/`pageerror`/失敗請求、`2×`＋`Metric` 密度換算（`360 g`、`175°C`）、重載持久化、繁中切換、清空 Undo Toast、快速換算與互換、收藏食譜、`de` 與 `ar` RTL 不破版、`file://` 實開 `offline.html` 正常。
- **待實測（實機 / 正式站上線後）**：
  - iPhone / iPad Safari 與 Android Chrome 實機「加入主畫面」圖示名稱、頂端安全區、虛擬鍵盤遮擋、`navigator.share` 原生分享選單。
  - 正式站上線後 GoatCounter `/recipe-scaler/` 請求與後台入帳確認。
  - 轉正式版（移除 `Beta` 標記）前須執行 5 角色黑盒假人驗貨（Persona QA）。

## 已知限制與下一步

- 食材密度表涵蓋 55+ 種常見烘焙與料理食材，遇未收錄食材於「公制／美制」模式維持體積或重量轉換（不強行亂猜克數）。
- 英文與繁／簡中解析支援最完整；其他語系介面已完整翻譯，食材單位解析以常見國際與英文縮寫為主。
- 下一步：由「GH 發布員」單線排隊完成建倉、推送、Pages 啟用與 `directory-queue` 投遞。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T18:11:53.965Z
- **GitHub 儲存庫**：https://github.com/peterkuo/recipe-scaler（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/recipe-scaler/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs recipe-scaler --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
