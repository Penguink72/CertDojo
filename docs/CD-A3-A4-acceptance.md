# CD-A3/A4 驗收

- 來源與候選題庫各 1,018 唯一 ID；618+400；逐題原題文字、選項、1-based → 0-based 答案索引、轉換器輸出相符。
- 69 圖題、141 個唯一圖片路徑；已核對固定上游 commit 的 Git tree 中存在全部路徑。不是全部 PNG 下載測試。先前 3 題的 9 張 PNG 已實際查看，確定不是整頁答案，恢復納入。
- 949 道純文字題無圖題遺漏或圖題混入，獨立科目 ID。
- 550 歷史分級，68 未分級；19 道代表題解說；所有標籤 ID 與原題答案索引核對。歷史三階段 160/85/373，非官方權重。
- 從 1b1caba 的實際遠端檔案重新執行 JavaScript converter 及資料檢核、抽出跨章節篩選函數驗證：16/16 通過。非 npm/Vitest 全套或前端建置。
- CI 查無任何 runs，workflow 查詢 404；本機 Node 22.16.0 存在，但 github.com 無法解析且 npm cache 為空，無法取得依賴或執行完整建置。新增 workflow_dispatch 與 npm run test:import 步驟；需 repository Actions 可執行或本機網路正常後跑。
- 不合併 main，不標記已發布。需完整 npm ci、lint、format:check、type-check、test:import、test、build，實機檢查安裝 1,018 題及離線刷圖題。
