# recipe-scaler 素材與授權

起始程式、通用翻譯與工具來自本機 `webapp-kit`，保留既有 MIT 授權與聲明。產品圖示由本專案 `tools/icons.mjs` 以程式幾何繪製（量杯圖示），使用系統字型，無外部字型、圖片或 CDN 依賴。TaiOne 僅作個人筆名，商標已查核過，不再重複查核。

| 內容與來源 | 權利人與授權 | 修改與散布條件 | 聲明位置及查核日期 |
| --- | --- | --- | --- |
| 應用程式碼、解析與密度換算引擎（`index.html`, `style.css`, `ingredients.js`, `app.js`, `locales.js`） | TaiOne · MIT License | 保留原版權與授權聲明 | `LICENSE`、`offline.html`（2026-12-26） |
| 起始範本與建置／驗證工具（源自 `webapp-kit`） | TaiOne · MIT License | 保留原版權與授權聲明 | `LICENSE`（2026-12-26） |
| 量杯圖示（`icons/app-{180,192,512}.png`，由 `tools/icons.mjs` 產生） | TaiOne · MIT License | 自行繪製幾何 PNG，無外部素材 | `LICENSE`（2026-12-26） |
| 食材密度參考值（公開料理／烘焙常識估算，如麵粉約 120 g/240 ml、糖約 200 g/240 ml） | 一般公開事實數值（估算標示 `≈`） | 不複製第三方資料庫原文 | `ingredients.js`（2026-12-26） |
| 內建 SVG 圖示（複製與分享小圖示） | TaiOne · MIT License | 簡易幾何路徑自繪 | `index.html`（2026-12-26） |

## 歷史版本

每次封存核對原版 LICENSE、第三方素材與再散布條件，保留原始署名及完整授權。封存自乾淨的單檔，為隔離偏好、限制連線與下載加入必要程式，未新增外部服務。歷史檔不載入統計，排除重大風險版時也要撤下檔案。

## 瀏覽統計（2026-12-26）

正式站以 [GoatCounter 計數端點](https://www.goatcounter.com/help/pixel) 統計連線瀏覽，固定路徑 `/recipe-scaler/`。未散布第三方統計程式，排除網址參數、食譜輸入與操作。服務會處理 IP 與瀏覽器資訊以辨識工作階段，見[隱私說明](https://www.goatcounter.com/help/privacy)與[使用條款](https://www.goatcounter.com/help/terms)。本機預覽、離線啟動與下載檔不啟用。
