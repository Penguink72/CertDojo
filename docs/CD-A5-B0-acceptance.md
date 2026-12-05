# A5/B0 candidate acceptance

遠端 675d6a1 的 exam.mjs、engine.mjs、officialCases.mjs 與兩個測試檔重新取回，在獨立 JS runtime 執行原測試內容（Node test/assert 以等價簡易 harness 替代；僅對 JSON 題庫以 JSON clone 替代該 runtime 缺少的 structuredClone）。初次 exam 4 項因 runtime 缺 structuredClone 未執行；補 clone 相容層後 37/37：A5 6/6、B0 31/31（15 A13 + 14 C01 + 2 新邊界）。非實際 npm/Node test runner、瀏覽器或 TypeScript 建置結果。Node 測試檔已納入 CI。

A5 支援原始題幹圖、選項圖，沿用舊 media 元件；考試不改熟練度，暫不持久化。B0 只在來源題幹、選項與答案索引匹配時呈現動態步驟；不把規範記憶誤當計算。

GitHub 容量原因為使用者回報，沒有獨立帳號額度讀取。未手動 dispatch CI 或合併 main。保留 coverage 本地產物與 CI summary，取消 30 天 coverage artifact 上傳；既有 push/PR trigger 不變。仍需 npm ci、lint、format:check、type-check、test:import、test:exam、test:reasoning、test、build 與手機實測。完整前端未驗證。