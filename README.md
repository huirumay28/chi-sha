# 今天吃啥｜同事午餐選擇困難症治療所

辦公室午餐決策遊戲，專為 **大安捷運廣場（信義路四段6號）** 周邊的同事設計。目標不是探索更多餐廳，而是**停止選擇**。

## 📍 辦公室起點

**地址**：台北市大安區信義路四段6號 6F  
**建築**：大安捷運廣場（與 MRT 大安站共構）  
**出口**：捷運大安站 4 號出口  
**YouBike**：捷運大安站(4號出口) - 信義路4段6號(前)

所有步行時間與 Google Maps 導航皆從此地址出發。

## 🎮 開始遊玩

在 GitHub Pages 上體驗：**https://huirumay28.github.io/chi-sha/**

## 🎯 遊戲特色

- **5 個個性化滑桿**：胖度、財力、腳力、餓度、冒險度
- **AI 配對系統**：根據你的喜好智能推薦
- **每日限制 10 間**：一旦做出選擇，今天就不用再討論了
- **漸進式選項**：TOP 5 → LAST 5 CHANCES → 遊戲結束（麥當勞 / 7-ELEVEN）
- **不重複推薦**：同一天內不會推薦已顯示過的餐廳

## 🕹️ 遊戲流程

```
開始設定 → 調整 5 個滑桿 → 提交偏好
    ↓
AI 配對中（短暫載入動畫）
    ↓
TOP 5 推薦卡片（點擊任一張確認）
    ↓
拒絕全部？→ LAST 5 CHANCES（逐張滑動/按鈕選擇）
    ↓
還是全拒絕？→ 遊戲結束（只能選麥當勞或 7-ELEVEN）
    ↓
任一選擇 → 今日午餐任務完成 ✓
```

## 📅 每日配額規則

- 每個自然日（台北時區）最多顯示 **10 間不重複餐廳**
- 點擊「重新設定」回到滑桿頁面，**但不會重置已使用的配額**
- 如果已使用 7 間，重新提交只會推薦剩餘 3 間
- 隔天自動重置為 10 間
- 狀態保存在瀏覽器 localStorage

## 🗂️ 檔案結構

```
chi-sha/
├── index.html          # 主頁面
├── styles.css          # Habitz 風格設計系統
├── app.js              # 遊戲邏輯、配對算法、狀態管理
├── restaurants.json    # 30 間大安站周邊午餐餐廳資料
├── .nojekyll          # GitHub Pages 設定
└── README.md          # 本說明文件
```

## 🍱 餐廳資料

目前整合 **團隊的 Google Maps 儲存清單「中午吃什麼」**（信義路四段6號步行範圍）：

- **清單來源**：[Google Maps 儲存清單](https://maps.app.goo.gl/QhRrDB5GQXvDWRKj9)
- **on-list restaurants**: ~70 間（團隊常去的餐廳，`on_list: true`）
- **off-list restaurants**: ~12 間（附近其他選項，`on_list: false`，用於冒險度）
- 包含多元料理類型（台式、日式、美式、港式、泰式、韓式、法式等）
- 價格範圍：NT$70–450
- 步行時間：3–20 分鐘（從信義路四段6號實測，基於 Haversine 距離）
- 每間餐廳標記：胖度、飽足感、冒險度、價格、距離、GPS 座標
- **Google Maps 步行導航**：所有餐廳的「出發 →」按鈕會開啟從辦公室出發的步行路線

### 🔄 如何更新餐廳清單

當團隊在 Google Maps 清單新增/移除餐廳時：

```bash
# 1. 執行更新腳本（自動抓取最新清單）
python3 scripts/refresh-maps-list.py

# 2. 檢查更新結果
#    - On-list (from Maps): XX 間
#    - Off-list (adventure): 12 間
#    - Total: XX 間
#    - ✓ JSON is valid

# 3. 提交更新
git add restaurants.json
git commit -m "Update restaurants from Maps list"
git push
```

**更新腳本做什麼：**
- 從 Google Maps 公開分享連結抓取清單
- 保留現有的 off-list 餐廳（冒險選項）
- 更新/新增 on-list 餐廳
- 自動推算：料理類型、價格區間、步行時間、屬性分數
- 產生正確的 Google Maps 步行導航連結

### 🎲 冒險度規則

滑桿「冒險度」決定餐廳來源：

- **安全牌（0-30）**：只推薦清單上的餐廳（`on_list: true`）
  - 去過越多次的餐廳，推薦機率越高
  - 訪問次數記錄在 localStorage，每次鎖定餐廳 +1
  
- **沒吃過的來（70-100）**：只推薦清單外的餐廳（`on_list: false`）
  - 附近其他午餐選項
  - 適合想換換口味的日子
  
- **都可以（30-70）**：混合兩者，依比例加權
  - 偏向安全牌：多推薦清單上的
  - 偏向冒險：多推薦清單外的

### 如何替換成你的團隊餐廳清單

1. 在 Google Maps 建立「已儲存」清單，加入你們的午餐餐廳
2. 點「分享」→「複製連結」
3. 編輯 `scripts/refresh-maps-list.py`：
   - 更新 `MAPS_LIST_URL`（你的分享連結）
   - 更新 `LIST_ID`（從分享連結 URL 取得）
   - 更新 `ORIGIN`（你的辦公室地址 + GPS 座標）
   - 更新 `OFF_LIST_RESTAURANTS`（附近的冒險選項）
4. 執行 `python3 scripts/refresh-maps-list.py`
5. 未來團隊清單更新時，重新執行腳本即可

## 🎨 設計理念

**Playful Minimalism + Soft Neo-Brutalism**

靈感來自 Habitz 習慣追蹤 app：

- 奶油白背景 + 黑色粗體字
- 粉嫩柔和配色（粉紅、奶油黃、薄荷綠、橘、薰衣草紫）
- 大圓角卡片（24–32px）
- 極簡幾何形狀裝飾
- 厚實滑桿（16–20px 軌道，30–36px 圓形滑塊）
- 浮動工具提示氣泡
- 輕快的彈跳動畫（150–400ms）

**不是：**
- ❌ 不是 Foodpanda 訂餐 app
- ❌ 不是 Google Maps 探索介面
- ❌ 不是儀表板
- ❌ 不是霓虹糖果爆炸風

## 🛠️ 技術棧

- **純靜態網站**：HTML + CSS + Vanilla JavaScript
- **無後端**：所有邏輯在瀏覽器端執行
- **無建置步驟**：直接開啟 `index.html` 即可運行
- **狀態管理**：瀏覽器 localStorage
- **部署**：GitHub Pages（根目錄）

## ♿ 無障礙設計

- 鍵盤操作支援（滑桿可用方向鍵調整）
- 焦點可見性指示
- `prefers-reduced-motion` 尊重
- 觸控目標夠大（至少 44×44px）
- 語義化 HTML

## 📱 響應式設計

- 桌面優先（辦公室午餐決策通常在電腦上）
- 平板、手機完整支援
- 手機版：LAST 5 CHANCES 支援左右滑動（swipe）
- 字級、間距自動縮放

## 🔮 未來擴充方向

- [ ] 整合 Google Maps API（即時餐廳資料、評分、營業時間）
- [ ] 團隊共享版（所有人看到同一推薦，避免分裂）
- [ ] 歷史記錄（追蹤上週/上月最常選的餐廳）
- [ ] 「不要推薦」黑名單
- [ ] PWA 支援（離線使用、桌面圖示）

## 📄 授權

MIT License

---

**Persona**: 一個已經吃飽、厭倦午餐辯論的同事。有點嘴、但不刻薄。
**Language**: 繁體中文（台灣），短句、帶點辦公室疲憊幽默感。

吃飯不要想太多。
