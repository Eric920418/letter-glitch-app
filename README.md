# Letter Glitch App

全屏字母 Glitch 視覺效果網頁應用。

## 技術棧

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4

## 快速開始

```bash
# 安裝依賴
pnpm install

# 啟動開發伺服器
pnpm dev

# 建置生產版本
pnpm build

# 啟動生產伺服器
pnpm start
```

## LetterGlitch 組件參數

| 參數 | 類型 | 預設值 | 說明 |
|------|------|--------|------|
| `glitchColors` | `string[]` | `['#2b4539', '#61dca3', '#61b3dc']` | Glitch 效果的顏色陣列 |
| `glitchSpeed` | `number` | `50` | 字母更新速度（毫秒） |
| `centerVignette` | `boolean` | `false` | 是否顯示中心暗角效果 |
| `outerVignette` | `boolean` | `true` | 是否顯示外圍暗角效果 |
| `smooth` | `boolean` | `true` | 是否啟用顏色平滑過渡 |
| `characters` | `string` | 字母+符號+數字 | 用於顯示的字元集 |
| `scrollSpeed` | `number` | `50` | 代碼往上滾動的速度（0-100，數值越小越快） |
| `heroImage` | `string` | `undefined` | 主視覺圖片路徑 |
| `scrollDuration` | `number` | `3000` | 滾動階段持續時間（毫秒） |
| `zoomDuration` | `number` | `2000` | 放大階段持續時間（毫秒） |
| `maxZoom` | `number` | `1.5` | 最大放大倍數 |

## 當前設定

- 顏色：白色系 (`#FFFFFF`, `#E0E0E0`, `#C0C0C0`)
- 持續滾動：代碼不斷往上滾動
- 動畫流程：滾動 3 秒 → 放大 + 主視覺漸顯 2 秒 → 完成

## 專案結構

```
src/
├── app/
│   ├── globals.css    # 全域樣式
│   ├── layout.tsx     # 根佈局
│   └── page.tsx       # 首頁
└── components/
    └── LetterGlitch.tsx  # Glitch 效果組件
```
# letter-glitch-app
