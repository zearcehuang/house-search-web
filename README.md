# 築尋台灣 (`house-search-web`)

整合台灣六大房仲／售屋平台（**591 售屋網、樂屋網、信義房屋、永慶房仲網、東森房屋、住商不動產**）與**免費官方圖資地圖**的現代化台灣待售房屋搜尋網站。完整支援：

- **六大平台統一地圖工作區**：左側即時去重列表與跨站比價、右側免費 NLSC 官方地圖同步連動。
- **隨地圖移動自動更新**：拖曳／縮放停止後自動反查座標對應縣市／行政區（700ms 防抖；拉近鎖定行政區、拉遠切換全縣市）並自動重掃，附一鍵「暫停隨地圖更新」開關。
- **預設含車位篩選**：預設啟用 `含車位` 條件（無車位需求可手動點擊移除，狀態同步至 URL `hasParking=false`），並採三態車位判定（`含車位`／`車位待確認`／`無車位`）避免誤刪上游已篩選或列表未標示之物件。
- **全台 19 縣市完整行政區涵蓋**：涵蓋北北基桃竹苗、中彰投、雲嘉南高屏宜花東，完整校對 591 真實 `regionid` / `section` 代碼與行政區中心座標，不依賴任何外部縣市 API。
- **Tier 0 ～ Tier 2 品牌建商與子公司篩選**＋**我的最愛條件（新莊市區生活圈、台中全區）**＋**最多 4 間並排比較表**。

## 技術架構

- **Frontend**: React 19, TypeScript (Strict), Vite, Tailwind CSS v4, TanStack Query, React Hook Form + Zod, Leaflet (`react-leaflet`) + 免費官方圖資（內政部國土測繪中心 NLSC 臺灣通用電子地圖／淡色版／正射衛星混合圖／都市計畫使用分區／段籍圖 ＋ OpenStreetMap 自動備援）
- **Backend BFF**: Node.js, Express 5, TypeScript (Strict), Zod, Helmet, Rate Limiter, In-Memory TTL Cache (10 分鐘), RFC 7807 `ProblemDetails`, `Result<T>` Pattern, 本地 JSON 新物件／降價追蹤（`server/data/portal-tracker.json`）
- **Testing**: Vitest, Supertest, React Testing Library

## 快速啟動

```powershell
# 1. 複製環境設定範本（可依需要修改）
Copy-Item .env.example server/.env

# 2. 安裝相依套件
npm.cmd install
npm.cmd --prefix server install
npm.cmd --prefix client install

# 3. 同時啟動後端 BFF (:4000) 與前端 (:5173)
npm.cmd run dev
```

## 測試與建置

```powershell
npm.cmd run test
npm.cmd run typecheck
npm.cmd run build
```

## 免責與合規說明

本專案僅供個人技術研究與架構學習用途。後端 BFF 透過 10 分鐘 TTL 快取與速率限制降低上游負載，**嚴格不實作任何 Cloudflare、CAPTCHA、Turnstile 或驗證權杖繞過機制**；對於即時模式中受保護或純前端渲染之平台（樂屋網、信義、永慶、東森），系統以透明狀態卡搭配一鍵預填條件直連官網，亦提供「離線範例資料（6站示範）」模式供體驗跨平台去重與降價追蹤。
