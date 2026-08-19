# 今天吃啥 🍜

**同事午餐選擇困難症治療所**

一個可愛、有趣的靜態網站，幫助 Alien Team 的同事們決定午餐要吃什麼！

---

## 🌐 網站連結

GitHub Pages: https://huirumay28.github.io/chi-sha/

（需要在 GitHub repo 設定中啟用 Pages，選擇 `main` 分支 / root 目錄）

---

## ✨ 功能特色

### 兩種選擇模式

1. **幫我選** - 回答 5 個問題，智慧推薦最適合的餐廳
   - 內用還是外帶？
   - 有多餓？
   - 想吃什麼料理？
   - 預算多少？
   - 有多少時間？

2. **隨便啦** - 直接進入命運轉盤，讓老天決定

### 智慧配對系統
- 根據你的答案，從餐廳資料庫中找出最符合的選項
- 提供最多 3 個建議
- 如果 3 個都不喜歡…會被罵然後強制轉盤 😤

### 彩色轉盤
- 炫麗的旋轉動畫
- 隨機選出命中註定的餐廳

---

## 📋 餐廳資料

餐廳資料存放在 `restaurants.json`

### 目前狀態
⚠️ **現在使用的是示範餐廳資料**

網站目前包含 14 間台北知名餐廳作為示範，每間餐廳都標記了 `"demo": true`。

### 資料結構

```json
{
  "id": "restaurant-slug",
  "name": "餐廳名稱",
  "cuisines": ["台式", "麵"],
  "dineIn": true,
  "takeout": true,
  "budget": "low",
  "hunger": ["light", "normal", "starving"],
  "time": ["quick", "normal", "slow"],
  "mapsUrl": "https://www.google.com/maps/search/?api=1&query=餐廳名稱+台北",
  "note": "簡短有趣的餐廳描述",
  "demo": true
}
```

### 欄位說明

- **id**: 唯一識別碼（英數字、小寫、連字號）
- **name**: 餐廳名稱
- **cuisines**: 料理類型陣列（台式、日式、韓式、義式、美式、東南亞、港式、麵、飯、鍋、輕食）
- **dineIn**: 是否提供內用（true/false）
- **takeout**: 是否提供外帶（true/false）
- **budget**: 預算等級
  - `"low"` - 省一點 <$150
  - `"mid"` - 普通 $150–250
  - `"high"` - 可以吃好一點 $250+
- **hunger**: 適合的飢餓程度陣列（"light", "normal", "starving"）
- **time**: 用餐時間陣列（"quick", "normal", "slow"）
- **mapsUrl**: Google Maps 連結
- **note**: 簡短有趣的餐廳描述（選填）
- **demo**: 是否為示範資料（true/false）

---

## 🔄 如何更換成真實餐廳名單

### 從 Google Maps 匯入（未來功能）

Google Maps 的「已儲存」清單沒有官方 API，所以：

1. **目前做法**: 手動編輯 `restaurants.json`
2. **分享 Maps 清單**: 把團隊的 Google Maps「已儲存」清單分享連結給管理員
3. **手動匯入**: 管理員將餐廳資訊轉換成 JSON 格式
4. **更新網站**: 把新的 JSON 檔案推送到 repo

### 手動編輯步驟

1. 打開 `restaurants.json`
2. 複製一個現有餐廳的 JSON 物件作為範本
3. 修改所有欄位：
   - 確保 `id` 是唯一的
   - 填寫餐廳資訊
   - 把 `demo` 改成 `false`
4. 儲存檔案並推送到 GitHub
5. GitHub Pages 會自動更新（可能需要 1-2 分鐘）

### 產生 Google Maps 連結

```
https://www.google.com/maps/search/?api=1&query=餐廳名稱+台北
```

把 `餐廳名稱` 換成實際名稱即可。

---

## 🎨 設計風格

- **色調**: 糖果色系（熱情粉、橘子橙、檸檬黃、薄荷綠、天空藍）
- **字型**: 
  - 標題用 Zen Maru Gothic（圓潤可愛）
  - 內文用 Noto Sans TC（思源黑體）
- **風格**: 年輕、活潑、像夜市攤位那樣繽紛
- **動畫**: 按鈕互動、頁面切換、轉盤旋轉

---

## 🚀 技術架構

### 純靜態網站
- **HTML**: `index.html` - 所有頁面結構
- **CSS**: `styles.css` - 所有樣式
- **JavaScript**: `app.js` - 所有互動邏輯
- **資料**: `restaurants.json` - 餐廳資料庫

### 無需建置
- 不需要 npm、webpack、或任何編譯步驟
- 不需要後端伺服器
- 不需要 API 金鑰
- 直接打開 `index.html` 就能運作

### GitHub Pages 部署
1. 把檔案推送到 `main` 分支
2. 到 repo 設定 > Pages
3. 選擇 `main` 分支 / root 目錄
4. 儲存後等待幾分鐘
5. 網站就上線了！

---

## 📱 瀏覽器支援

- ✅ 手機優先設計（最佳體驗在 iPhone/Android）
- ✅ 桌面瀏覽器也能用（會顯示成手機寬度的中央欄位）
- ✅ 現代瀏覽器（Chrome, Safari, Firefox, Edge）

---

## 🛠️ 本地開發

### 方法 1: 直接打開
直接用瀏覽器打開 `index.html` 即可

### 方法 2: 本地伺服器
如果想用本地伺服器（處理 JSON 載入）：

```bash
# Python 3
python3 -m http.server 8000

# Node.js (如果有裝 npx)
npx serve

# VS Code
# 安裝 Live Server 擴充套件，右鍵點 index.html > Open with Live Server
```

然後打開 `http://localhost:8000`

---

## 📝 授權

內部專案，供 Alien Team 使用。

---

## 💡 未來改進想法

- [ ] 新增「我不吃某某」的排除選項
- [ ] 記住使用者的偏好設定
- [ ] 加入「最近去過」的篩選（避免重複）
- [ ] 整合真實的 Google Maps API（如果以後有的話）
- [ ] 多人投票模式（團體午餐）
- [ ] 每日推薦功能

---

**做出來了嗎？吃飯皇帝大，趕快去用吧！** 🍱✨
