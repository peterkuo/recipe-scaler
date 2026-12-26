# recipe-scaler 專案規則

此為獨立的 GitHub Pages 純靜態 Web App（**食譜份量與單位換算器 Recipe Scaler**，9 人陪審團公投榜 #074）。先讀相鄰 `../webapp-kit/AGENTS.md` 及其共用章節；無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案具體例外優先。協作溝通使用繁體中文（台灣）。

- 每次施工先依共用開工流程檢查規範更新，再按固定順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（必先讀完第一層與第二層）、`docs/RIGHTS.md` 與 Git 工作區；預設嚴格隔離不讀其他專案。
- 只有本產品負責窗口可依授權改本產品。換題、拍板決策或踩坑時依共用庫 `docs/KNOWLEDGE.md` 自動記錄。使用者說「`收尾`」時執行標準收尾 SOP。
- App 交付內容修改後，第一次預覽前執行 `node tools/prepare-preview.mjs` 編下一版並重建 `offline.html`，再跑 `node --test tools/verify.mjs`。
- 獲准 Git & GH 後於乾淨 `main` 執行 `node tools/publish.mjs`，沿用已驗收預覽版號不再加一；新 App 首發採 **GH 單線解耦模式**，由「GH 發布員」單線排隊建倉、推送、啟用 Pages 與投遞 `directory-queue`。

## 新舊 App 交付重點

- 版號用小寫 `v` 加至少三位十進位整數（首版試作期顯示 `v001 · Beta`，`version.js` 維持 `v001`）。頁首低調顯示純文字不可點擊之 `v001 · Beta by TaiOne`（R042）。
- 瀏覽器與公開清單開啟自動查版，主畫面安裝版只在「？」按「檢查更新並安裝」更新，離線單檔 `offline.html` 固定版本。
- 保留「？」歷史版本（`history/index.json` 首版為 `[]`）、離線白名單內的意見許願箱連結與公開清單連結（`#feedback` 與 `#moreApps`）。
- 公開收錄前維持 `tools/directory-names.json` 18 語系名稱完整正確。

## 本專案特有需求與歸類

- **裝置優先級**：一般全裝置工具（行動裝置優先，支援 `390×844` 單手切換「換算結果／編輯食材」分頁；桌面 `1280×800` 雙欄並排）。
- **地區分類**：**(C) 可泛化工具**（不標記硬地區 `data-region`；內建 240 ml / 250 ml / 200 ml 量杯標準於「？」偏好設定切換）。
- **R053 分享歸類**：**帶參數／成果型工具**——主頁底部動作列提供「複製結果」與「分享」，輸出含倍數與單位模式之可讀換算摘要（不夾帶裸網址或私人資料）。
- **核心原則**：烤箱溫度與烤模尺寸不隨倍數誤乘；密度估算換算一律標示 `≈`；`localStorage` 僅用 `getItem`/`setItem`/`removeItem` 以相容歷史版本隔離（`history.mjs`），所有資料 100% 留存本機。
