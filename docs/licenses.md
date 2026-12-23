# Asset & engine licenses (non-npm)

Nguồn gốc, tác giả và giấy phép của các tệp không đi qua `package.json`
(engine tĩnh, asset placeholder…). Giấy phép của production dependencies npm
nằm trong `THIRD_PARTY_NOTICES.md` (tự sinh bởi `tools/license-check.mjs`).

## Stockfish engine (WASM, ADR-002)

- **Tệp**: `apps/web/public/engine/stockfish-19-lite-single.js` + `.wasm`
- **Nguồn**: bản release chính thức `v19.0.1` của
  https://github.com/nmrugg/stockfish.js/tree/v19.0.1 (asset
  `stockfish-19-lite-single.js` / `.wasm`), tải trực tiếp từ GitHub Release,
  không qua gói npm `stockfish` (ADR-002: chặn cứng gói `stockfish` trong
  dependency tree của `apps/web`).
- **Tác giả**: Stockfish developers (xem AUTHORS của dự án Stockfish gốc
  https://github.com/official-stockfish/Stockfish), bản build Lite WASM bởi
  nmrugg/stockfish.js.
- **Giấy phép**: GNU GPL v3.0 — văn bản đầy đủ tại
  `apps/web/public/engine/LICENSE` (copy nguyên văn `Copying.txt` của repo
  gốc).
- **sha256**: xem `apps/web/public/engine/SHA256SUMS`.
- **Cách dùng**: chỉ phục vụ tĩnh ở `/engine/`, không import vào bundle JS,
  nạp qua `new Worker("/engine/stockfish-19-lite-single.js")`
  (`apps/web/src/engine/stockfishWorkerFactory.ts`). Vì là GPL riêng biệt,
  không nằm trong cây dependency của `apps/web` nên không vi phạm điều kiện
  "không thư viện GPL trong bundle client" của ADR-002.
