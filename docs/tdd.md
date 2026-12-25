# Technical Design Document — ChessPath

- Phiên bản: **v1.10** · Ngày: 2026-12-25 · Tác giả: Khoa (Technical Director) · Trạng thái: **Chờ duyệt cho cổng First Playable** (29/12/2026, ADR-004)
- v1.10 (khớp code trên main a7adf2d, sau PR #34/#35/#39/#40/#42/#43): §3.1 thêm phụ thuộc `engine-adapter → chess-core` (PR #39) và quy tắc package→package không vòng; §4.1 chốt nguồn nội dung đồng bộ/bất đồng bộ (`ContentSource`/`AsyncContentSource`, PR #35) và hàm thuần chấm checkpoint (PR #42); §5 ghi rõ yêu cầu lưu tiến độ khách (PR #40/#41); §8 sửa câu chữ fallback (dùng `multipv 1`/`bestmove`, không phải "bestmove tốt nhất có"), chốt đơn vị `temperature` = pawn và `moveSeed(gameSeed, ply)` (PR #34), xử lý lỗi engine trong `PracticeSession` (PR #39), và quy tắc tên file `/engine/*` khi dùng `immutable`.
- v1.9: §14.1.1 sửa đường dẫn fixture luật cờ thành file phẳng `tests/fixtures/rules/<group>.json` (một file mỗi nhóm, mảng ca), khớp repo; schema `rule-case.schema.json` và runner đã có trên main từ PR #6, A5a còn thêm `rules:count` (Hà phát hiện khi review PR #12).
- v1.8: §10 đường dẫn `locales/<lang>/translation.json` và hướng kiểm key (`en` ⊆ `vi`); §13.1 chặn theo tên ở `apps/web` áp cho **mọi** dependency (cả devDependencies, vì Vite đóng gói mọi thứ được import), allowlist ghi rõ dạng SPDX, `THIRD_PARTY_NOTICES.md` commit vào repo và CI kiểm không lệch (review PR #10/A6a).
- v1.7: §15.1.1 sửa dòng Bài 2 câu 1: dùng `move` + `placePiece` ở `teaching`, không dùng nước kiểm luật `h1e1` (nước không hợp lệ). Cho tới khi A7 kiểm tự động, người review PR nội dung phải tự kiểm mọi `accepted` ở `standard` là nước hợp lệ (quy tắc đã có ở §15.0).
- v1.6: đổi số ADR trần 400 dòng thành **ADR-009** (ADR-007 là PO approvals 01/12); chốt Node **24 LTS** (§2); luật ranh giới import dùng `no-restricted-imports` (§3.2), không thêm `eslint-plugin-boundaries`.
- v1.5: §15.0 chốt cách ghi Cấp 0 "luôn mở" (giữ `unlock.requiresLevelId: null` hoặc bỏ `unlock` đều hợp lệ, loader coi như nhau; `null` chỉ được ở `order = 0`, A7 kiểm); §13 ghi trạng thái bảo vệ `main` theo ADR-008 (đã chấp nhận: repo public, GitHub chặn push thẳng; duyệt bằng comment; check bắt buộc `ci` chờ A3).
- v1.4: schema nội dung v1.2 (§15.0): `boardMode` cho bàn minh họa trong bài, `eloRange.max` được null ở cấp cao nhất, `unlock` không bắt buộc ở Cấp 0; `check_schemas.py` kiểm cả `data/content/**`; cách đếm trần 400 dòng của PR (ADR-009).
- v1.3: §14.1.1 bảng phân bổ 213 trường hợp R-021 theo nhóm, gắn thẻ A4/A5a/A5b-1/A5b-2/A5c; tách nhóm "thế chết" (Điều 5.2.2) khỏi "hết nước"; thêm nhóm nước hợp lệ/ghim/chiếu.
- v1.2: chốt hiển thị "Vua phụ" (§15.1.1) — không thêm cờ ẩn vào schema; Bài 1 dùng `boardMode: teaching` với bàn trống.
- v1.1: schema khớp docs/gdd/first-playable.md §2; thêm schema hệ số phụ (§15.2) theo docs/gdd/tournament-tiebreaks.md; chốt cách đếm R-021 (§14.1, Q-TP4); đánh số lại ADR dự kiến (ADR-004 đã dùng cho lịch).
- Đầu vào: docs/requirements.md v0.3, ADR-001, ADR-002 (phương án A — đã chấp nhận), ADR-003, ADR-004 (lịch), docs/tech/feasibility.md v0.2, docs/gdd/first-playable.md, docs/gdd/tournament-tiebreaks.md, docs/qa/test-plan-first-playable.md
- Quy ước: **[ƯT]** = ước tính chưa đo; mọi số [ƯT] phải được thay bằng số đo từ spike/CI trước cổng Alpha. Mọi thay đổi lớn ghi ADR mới trong docs/decisions/.

---

## 1. Phạm vi và nguyên tắc

- ChessPath là **web app** (SPA) học + chơi cờ, desktop và mobile browser ≥ 360 px (R-054). Không phải game canvas → không dùng Phaser/Godot.
- Nguyên tắc kiến trúc bắt buộc:
  1. **Logic cờ/bài tập nằm trong package thuần TypeScript**, không phụ thuộc DOM/React; UI chỉ hiển thị và chuyển input.
  2. **Dữ liệu thiết kế tách khỏi code**: cấp độ, bài học, bài tập, puzzle, mức AI, thể thức thời gian nằm trong `data/*.json`, được kiểm schema trong CI (§13).
  3. **Mọi chuỗi UI qua i18n** từ commit đầu (R-053). Lint chặn chuỗi cứng.
  4. **Server có thẩm quyền** với mọi thứ ảnh hưởng rating, tiến độ trả phí, kết quả giải.
  5. Giao tiếp giữa module qua interface/event có kiểu; **không singleton tùy tiện** (chỉ cho phép: logger, config, i18n instance — khởi tạo ở composition root).
  6. **Không thư viện GPL trong bundle client** (ADR-002); Stockfish chỉ là file tĩnh riêng chạy trong Web Worker.
  7. **Chuyển được hạ tầng** (D3): chỉ dùng thành phần chuẩn mở (PostgreSQL, Redis, S3-compatible, container OCI).

## 2. Công nghệ và phiên bản (ghim trong lockfile)

| Thành phần                | Lựa chọn                                                                                                             | Phiên bản ghim (2026-12-01)                                                                                                                                  | Giấy phép (đã xác minh, xem feasibility §0)                                |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| Ngôn ngữ                  | TypeScript `strict`                                                                                                  | 5.x mới nhất ổn định                                                                                                                                         | Apache-2.0                                                                 |
| Runtime (dev, CI, server) | Node.js                                                                                                              | **24 LTS** (`engines: ">=24 <25"`, `.nvmrc` = `24`, CI `node-version: 24`). Lý do: 22 hết hỗ trợ 30/04/2027, trước khi phát hành; 24 được hỗ trợ tới 04/2028 | MIT                                                                        |
| Quản lý gói               | pnpm workspaces                                                                                                      | 9.x/10.x                                                                                                                                                     | MIT                                                                        |
| Build client              | Vite                                                                                                                 | mới nhất ổn định                                                                                                                                             | MIT                                                                        |
| UI                        | React                                                                                                                | 19.x                                                                                                                                                         | MIT                                                                        |
| Luật cờ                   | chess.js                                                                                                             | **1.4.0**                                                                                                                                                    | BSD-2-Clause                                                               |
| Bàn cờ                    | cm-chessboard **8.15.8** (mặc định) hoặc react-chessboard **5.12.4** — kiểm FPS/chạm trong thẻ C2, chốt bằng ADR-005 | —                                                                                                                                                            | MIT / MIT                                                                  |
| Engine                    | Stockfish.js **19.0.1**, bản `lite-single` (~1,7 MB js+wasm, không cần COOP/COEP)                                    | 19.0.1                                                                                                                                                       | GPL-3.0 (riêng, theo ADR-002)                                              |
| Mạng NNUE                 | đi kèm build lite; mạng chính thức Stockfish                                                                         | —                                                                                                                                                            | CC0-1.0                                                                    |
| i18n                      | i18next + react-i18next                                                                                              | i18next 27.x                                                                                                                                                 | MIT                                                                        |
| Rating                    | glicko2 (npm) **1.2.4** hoặc tự viết                                                                                 | 1.2.4                                                                                                                                                        | MIT (tránh `glicko2.ts`: GPL-3.0)                                          |
| Realtime                  | uWebSockets.js (dự phòng `ws`)                                                                                       | mới nhất                                                                                                                                                     | Apache-2.0 / MIT                                                           |
| API                       | Fastify                                                                                                              | 5.x                                                                                                                                                          | MIT                                                                        |
| DB                        | PostgreSQL                                                                                                           | 16+                                                                                                                                                          | PostgreSQL License                                                         |
| Cache/pub-sub/queue       | Redis 7 (hoặc Valkey) + BullMQ                                                                                       | —                                                                                                                                                            | (Redis: kiểm điều khoản bản dùng; Valkey BSD-3)                            |
| Bốc thăm                  | bbpPairings (tiến trình phụ)                                                                                         | bản phát hành mới nhất, luật Dutch 2026                                                                                                                      | Apache-2.0                                                                 |
| Test                      | Vitest, Playwright, k6                                                                                               | mới nhất                                                                                                                                                     | MIT / Apache-2.0 / AGPL-3.0 (k6 chỉ là công cụ chạy test, không phân phối) |
| Lint/format               | ESLint (flat config), Prettier, eslint-plugin-i18next                                                                | —                                                                                                                                                            | MIT                                                                        |

## 3. Kiến trúc tổng thể

```
               ┌────────────────────────── Trình duyệt ──────────────────────────┐
               │  apps/web (React)                                                │
               │   ├─ screens/ (Lộ trình, Bài học, Bài tập, Chơi AI, Ván online…) │
               │   ├─ board/BoardView  ← chỉ hiển thị + input                     │
               │   ├─ state/ (store theo feature, event bus có kiểu)              │
               │   ├─ packages/chess-core      (luật, chính sách hòa)             │
               │   ├─ packages/lesson-engine   (chấm bài, mở khóa, ôn tập)        │
               │   ├─ packages/engine-adapter ──postMessage(UCI)──► Web Worker    │
               │   │                                           stockfish-19-lite  │
               │   └─ i18n (locales/*.json)                                       │
               └──────────────┬──────────────────────────────┬────────────────────┘
                      HTTPS (REST)                     WebSocket (wss)
               ┌──────────────▼──────────────┐  ┌────────────▼────────────────────┐
               │ apps/api (Fastify)           │  │ apps/realtime (uWS)              │
               │ auth, tiến độ, hồ sơ, nội    │  │ ghép cặp, ván, đồng hồ, giải     │
               │ dung, giải, entitlement      │  │ online, chat                     │
               └──────┬───────────────┬───────┘  └──────┬─────────────────┬────────┘
                      │               │                 │                 │
                 PostgreSQL         Redis (pub/sub, hàng chờ, trạng thái ván)
                      │               │
               ┌──────▼───────────────▼──────────────────────────────────┐
               │ apps/worker: anticheat (Stockfish native), pairing       │
               │ (bbpPairings CLI + TRF), xuất TRF/PGN, job định kỳ        │
               └─────────────────────────────────────────────────────────┘
   CDN: bundle tĩnh, /engine/*, data nội dung (JSON có hash), puzzle theo lô
```

### 3.1 Cấu trúc monorepo

```
/apps/web            SPA
/apps/api            REST
/apps/realtime       WebSocket
/apps/worker         job nền
/packages/chess-core     bọc chess.js: FEN/PGN, nước hợp lệ, chính sách hòa (ván thường/ván giải), thế chết, Điều 6.9
/packages/lesson-engine  chấm bài tập, bài kiểm tra, mở khóa ≥ 80%, lịch ôn tập 1/3/7 ngày
/packages/engine-adapter UCI client cho Worker (web) và tiến trình (Node), bộ làm yếu mức 1–4
/packages/rating         Glicko-2, khoảng ghép cặp
/packages/content-schema JSON Schema + validator + type sinh tự động
/packages/protocol       kiểu thông điệp WebSocket + version
/packages/tournament     Berger, hệ số phụ C.07 (2026), sinh/đọc TRF-2026, máy trạng thái giải
/data                nội dung (levels, lessons, exercises, puzzles, ai-levels, time-controls) + /data/schemas
/locales             vi.json, en.json (chuỗi UI)
/docs  /tests  /tools  /reports  /assets (asset có LICENSE ghi kèm)
```

Quy tắc phụ thuộc (kiểm bằng luật lõi ESLint `no-restricted-imports`, theo từng nhóm file trong `eslint.config.js`; đã có trong A2, có fixture "phải lỗi". Chỉ chuyển sang `eslint-plugin-boundaries` hoặc dependency-cruiser, bằng ADR mới, khi số mẫu cấm vượt khoảng 15 hoặc cần bắt import vòng): `apps/* → packages/*`; `packages/*` không import `apps/*`; `chess-core`, `lesson-engine`, `rating`, `tournament` không import React/DOM/Node API.

_v1.10:_ package được phụ thuộc package khác khi khai trong `package.json` (`workspace:*`) và **không tạo vòng**. Các cạnh package→package hiện có:

| Từ               | Tới          | Lý do                                                                                                                                                                                                                       | Từ khi |
| ---------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| `engine-adapter` | `chess-core` | `PracticeSession` kiểm nước AI hợp lệ, áp nước (`applyUci`), phát hiện kết thúc ván; luật hòa ván thường (tự hòa ở ngưỡng 3 lần lặp/50 nước) viết riêng trong `engine-adapter` vì khác chính sách ván giải của `chess-core` | PR #39 |

Cấm chiều ngược lại (`chess-core` không import `engine-adapter`): `chess-core` phải dùng được ở server (`apps/realtime`) mà không kéo theo UCI/Worker. Thêm cạnh mới → ghi vào bảng này trong cùng PR; khi có từ khoảng 4 cạnh trở lên hoặc nghi có vòng, thêm kiểm import vòng (dependency-cruiser, ADR mới).

### 3.2 Giao tiếp

- Trong client: store theo feature (Zustand hoặc tương đương) + event bus có kiểu (`LessonCompleted`, `ExerciseAnswered`, `GameEnded`…). Màn hình không gọi trực tiếp module khác ngoài qua store/service được inject.
- Client ↔ server: REST cho dữ liệu, WebSocket cho ván/ghép cặp; schema thông điệp trong `packages/protocol`, có trường `v` (version giao thức).
- Server ↔ worker: hàng đợi BullMQ (job `analyzeGame`, `pairRound`, `exportTrf`).

## 4. Luồng dữ liệu chính

**4.1 Học bài (R-002–R-007):** CDN → `content/manifest.json` (danh sách file nội dung kèm hash) → tải lười theo cấp → validate (dev/CI) → `lesson-engine` chấm ở client (≤ 300 ms, R-003) → sự kiện `ExerciseAnswered` → hàng đợi đồng bộ → `POST /progress/batch` (idempotent, có `clientEventId`). Server ghi nhận và **tự tính lại** điểm bài kiểm tra cấp từ các câu trả lời trước khi mở khóa cấp/nội dung trả phí (R-004, R-057).

**4.1.1 Nguồn nội dung đồng bộ và bất đồng bộ (chốt v1.10, PR #35):**

- `lesson-engine` có hai giao diện nguồn, cùng ba getter `getLevel/getLesson/getExercise(id)` trả `undefined` khi không có:
  - `ContentSource` (đồng bộ) + `createContentLoader(source)` → dùng ở Node: test, `tools/`, script kiểm nội dung (`createRepoContentLoader()` đọc `data/content/**`).
  - `AsyncContentSource` (trả `Promise`) + `createAsyncContentLoader(source)` → dùng ở web.
- Logic resolve (bài → danh sách bài tập, `lesson.test` → câu kiểm tra) và lỗi `ContentNotFoundError` chỉ viết **một lần** trong `lesson-engine`, cho cả hai loader; app **không** tự resolve lại. Hai loader phải cho cùng kết quả trên cùng dữ liệu; PR sửa logic resolve phải có test cho cả hai.
- `apps/web` chỉ cung cấp nguồn: `createGlobContentSource()` dùng `import.meta.glob` **lười** (mỗi file một chunk, tách riêng levels/lessons/exercises, ánh xạ id → loader qua `Map`), rồi bọc bằng `createAsyncContentLoader` trong `createWebContentLoader()`. Đây là cách hiện thực "tải lười theo cấp" cho First Playable; `content/manifest.json` qua CDN thay nguồn này sau mà không phải đổi `lesson-engine`.
- Không chuyển `ContentSource` đồng bộ sang async: Node đọc file đồng bộ thì đơn giản và nhanh cho test/CI. Lý do có hai giao diện thay vì một giao diện async chung: test hiện có không phải sửa và không có `await` thừa ở tool.
- Kiểu `ResolvedLesson`/`ResolvedLessonTest` khai field tường minh, không dùng `Omit<>` trên kiểu có index signature (`Omit` làm mất kiểu của field có tên, thành `unknown`); có test `expectTypeOf` (PR #43). `Checkpoint` hiện chưa bị dùng với `Omit/Pick`; nếu cần thì làm theo cùng cách.
- Lỗi tải (mạng, chunk hỏng, `ContentNotFoundError`): UI hiện `lesson.load_failed` + nút Thử lại, không rethrow (PR #41).

**4.1.2 Checkpoint (R-004, PR #42):** `lesson-engine` có hai hàm thuần `gradeCheckpoint(checkpoint, answers)` → `{correct, total, wrongIds, passed}` (câu chưa trả lời tính sai, ngưỡng đọc từ `passPercent`, không hard-code) và `checkCheckpointEligibility(checkpoint, completedLessonIds)` → `{allowed, missingLessonIds}`. Hai hàm không đọc/ghi tiến độ; bên gọi tự lấy danh sách bài đã xong từ nguồn tiến độ (§5). So sánh ngưỡng nên dùng số nguyên `correct·100 ≥ passPercent·total` (tránh sai số dấu phẩy động khi đúng bằng ngưỡng, ví dụ 29/50 với 58%); việc nhỏ, làm ở PR sau.

**4.2 Chơi AI (R-020, R-022):** trang chơi → tải lười `/engine/stockfish-19-lite-single.{js,wasm}` → `EngineAdapter` (UCI) → mức lấy từ `data/ai-levels.json`. Ván AI không tính rating, chỉ lưu PGN nếu đăng nhập.

**4.3 Ván online (R-030–R-034):** `queue.join` → realtime đẩy vào hàng chờ Redis theo thể thức → vòng ghép mỗi 1 s, khoảng = `min(100 + 50·⌊t/10⌋, 400)` → tạo ván, lưu trạng thái ở Redis → nước đi: client gửi `move{gameId, ply, uci, clientTs}` → server kiểm hợp lệ bằng `chess-core`, cập nhật đồng hồ (§7), phát cho 2 bên + người xem → kết thúc ván: ghi PostgreSQL (PGN, kết quả), cập nhật Glicko-2 (R-033), đẩy job `analyzeGame` (R-035, ≤ 24 h).

**4.4 Giải (R-040–R-044):** máy trạng thái trong `packages/tournament`; vòng Thụy Sĩ: sinh TRF-2026 → `bbpPairings --dutch` (worker) → đọc cặp → lưu trong giao dịch. Vòng tròn: thuật toán Berger trong code. Xuất TRF-2026 + PGN.

## 5. Lưu trữ / save–load

- **Khách (R-050 cấp 0 không tài khoản):** tiến độ ở `localStorage` dạng `{schemaVersion, events[]}`; khi đăng ký, đẩy toàn bộ sự kiện lên server rồi xóa bản cục bộ.
  - _Yêu cầu chốt v1.10 (hiện thực ở `apps/web/src/progress/progressEvents.ts`, PR #40/#41):_
    1. Key `progress_events`, `schemaVersion = 1`. Sự kiện hiện có: `exercise_completed`, `lesson_test_answered` (ghi **cả** đúng lẫn sai, có `correct`), `lesson_test_completed`; mỗi sự kiện có `lessonId` và `ts`.
    2. **Append-only**: chỉ thêm sự kiện, không sửa/xóa; trạng thái (bài đã xong, chỗ học tiếp) luôn được **tính lại** từ danh sách sự kiện.
    3. **Học tiếp** = bài tập đầu tiên trong danh sách bài tập hiện tại có id **chưa** có trong tập đã xong (không dùng số lượng đã xong). Sự kiện của id không còn trong bài bị bỏ qua (đổi nội dung không làm hỏng tiến độ). Màn giải thích chỉ hiện khi bài chưa có sự kiện nào.
    4. **Không bao giờ crash vì dữ liệu lưu**: JSON hỏng, sai cấu trúc hoặc `localStorage` lỗi/không dùng được → log lỗi, coi như tiến độ rỗng; sự kiện sai cấu trúc bị bỏ riêng từng cái. Kiểm bằng `pnpm lesson-reload-check` (AC1 học tiếp sau tải lại, AC2 dữ liệu hỏng, AC3 sai 3/3 câu kiểm tra vẫn tới màn hoàn thành).
    5. Việc còn mở (không chặn First Playable): sao lưu bản hỏng sang `progress_events.corrupt` trước khi đặt lại; chặn ghi đè khi gặp `schemaVersion` lớn hơn bản app biết (bản app cũ mở dữ liệu của bản mới); chuyển kiểu sự kiện sang `packages/protocol` khi làm `POST /progress/batch`.
- **Có tài khoản (R-006):** nguồn sự thật là PostgreSQL. Bảng chính: `users`, `auth_identities`, `progress_events` (append-only), `lesson_progress` (bảng tổng hợp), `review_queue` (R-007), `ratings` (theo `category`: blitz/rapid/classical/puzzle), `games`, `game_moves`, `tournaments`, `tournament_players`, `tournament_rounds`, `pairings`, `reports`, `moderation_actions`, `entitlements`.
- Xung đột giữa thiết bị: tiến độ là hợp các sự kiện (không ghi đè) → "đã xong" không bao giờ bị lùi.
- Nội dung có `id` ổn định + `contentVersion`; đổi nội dung bài không làm mất tiến độ (tiến độ gắn `id`).
- Migration DB bằng công cụ migration có version trong repo; mọi migration chạy trong CI trên DB rỗng và DB có dữ liệu mẫu.
- Sao lưu: snapshot hằng ngày + WAL/PITR (managed DB); thử khôi phục mỗi quý [ƯT].

## 6. Giao thức realtime

- Kết nối `wss` có token phiên ngắn hạn. Ping 2 s từ server; client trả `pong` ngay → server đo RTT.
- Thông điệp có `seq` tăng dần mỗi ván; client lưu `lastSeq`. **Kết nối lại (R-032):** trong 60 s client gửi `resume{gameId, lastSeq}` → server gửi phần thiếu hoặc snapshot đầy đủ (FEN, danh sách nước, đồng hồ). Đồng hồ người rớt mạng **vẫn chạy** (theo luật thời gian); quá 60 s → xử lý theo luật ván do Lan chốt trong GDD (TDD không tự đặt luật).
- Sticky session theo `gameId`; nếu node chết, node khác nạp trạng thái từ Redis (ghi mỗi nước, TTL 2 h sau kết thúc).
- Idempotent: nước gửi trùng `ply` bị bỏ qua.

## 7. Đồng hồ và chính sách bù trễ (R-031, R-032)

**Server là nguồn sự thật.** Đồng hồ đo bằng thời gian đơn điệu của server (`process.hrtime.bigint()`), không dùng giờ client.

1. Khi server phát nước của A tới B tại `t_send`, đồng hồ B bắt đầu chạy từ `t_send`.
2. Khi nhận nước của B tại `t_recv`: `elapsed_raw = t_recv − t_send`.
3. **Bù trễ:** `comp = min(lagEstimate_B, 150 ms, quota_B)`; `elapsed = max(elapsed_raw − comp, 0)`; `quota_B −= comp`.
   - `lagEstimate_B` = trung vị RTT/2 của 5 lần ping gần nhất.
   - `quota_B` khởi đầu 1.000 ms mỗi ván, cộng 100 ms mỗi nước, trần 2.000 ms [ƯT — chỉnh sau test tải] → hạn chế lợi dụng giả lag.
4. `remaining_B = remaining_B − elapsed + increment` (Fischer, từ `data/time-controls.json`).
5. **Hết giờ:** đặt timer tại hạn dự kiến + `min(lagEstimate_B,150 ms)`; khi timer nổ, kiểm lại bằng hrtime trước khi xử thua. Hết giờ mà đối phương không thể chiếu bí bằng bất kỳ chuỗi nước hợp lệ nào → hòa (Điều 6.9, `chess-core`).
6. Mỗi thông điệp `move` gửi kèm `remainingMs` của cả hai bên; client hiển thị nội suy, **không tự xử thua**.
7. **Đo R-031:** test tích hợp phát lại 1.000 nước với độ trễ giả lập; tiêu chí `|remaining_server − remaining_kỳ_vọng| ≤ 100 ms` mỗi nước (không tính trễ mạng). Ghi log `clockDriftMs` mỗi nước để giám sát production.

- Chính sách hủy ván khi không đi nước đầu, xin hòa, xin thua: thuộc thiết kế (Lan, GDD); TDD chỉ cung cấp hook.

## 8. Engine trong trình duyệt (R-020, R-022, R-009) — theo ADR-002 phương án A

- File `/engine/stockfish-19-lite-single.js` + `.wasm` phục vụ tĩnh, MIME đúng (`text/javascript`, `application/wasm`), `Cache-Control: public, max-age=31536000, immutable`. **Không** import vào bundle. Không gửi COOP/COEP (giữ popup đăng nhập Google, R-050).
  - _Sửa v1.10 (tên file):_ bản v1.9 ghi "tên có hash", nhưng repo đang dùng tên cố định `/engine/stockfish-19-lite-single.{js,wasm}` (đường dẫn trong `apps/web/src/engine/stockfishWorkerFactory.ts`, mã băm trong `apps/web/public/engine/SHA256SUMS`). Với `immutable` + 1 năm, đổi byte mà giữ tên thì trình duyệt cũ dùng bản cũ tới 1 năm. **Quy tắc:** mọi thay đổi byte của file engine phải đổi tên file (đổi phiên bản trong tên, ví dụ `stockfish-19.1-lite-single.*`, hoặc thêm hậu tố hash) và cập nhật hằng số đường dẫn + `SHA256SUMS` trong cùng PR. Việc nhỏ đề xuất cho backlog: CI so `SHA256SUMS` với `main`, fail nếu hash đổi mà tên không đổi.
  - Header do host/CDN đặt, không phải code ứng dụng; Vite dev server và `tools/static-server.mjs` (smoke) không đặt header này, nên không đo được hiệu quả cache ở CI. Hàm làm nóng cache (`stockfishWorkerFactory.ts`) dựa vào HTTP cache, không dùng Cache Storage (thiếu Service Worker thì `new Worker(path)` không đọc từ Cache Storage); Service Worker là thẻ C8. Kiểm header thật khi có môi trường deploy (S1/Hà, TC-B1-02).
- `EngineAdapter` (interface chung web/Node): `init()`, `setPosition(fen, moves)`, `go({movetime|depth, multipv})`, `stop()`, `dispose()`. Hàng đợi lệnh, timeout cứng (mức 1: 2 s, mức 10: 5 s) → nếu quá hạn gửi `stop` và chờ `bestmove`.
  - _Sửa câu chữ v1.10 (fallback):_ nếu sau `stop` Worker vẫn im (treo/crash) thì `go()` trả nước của dòng **`multipv 1`** mới nhất đã nhận (cùng danh sách ứng viên đã có); chưa có dòng `info … pv` nào → ném `EngineTimeoutError`. "Bestmove tốt nhất có" ở bản cũ nghĩa là đúng dòng `multipv 1` này, không phải so điểm giữa các độ sâu.
  - Ở `PracticeSession`: có ứng viên MultiPV → bộ làm yếu chọn; không có ứng viên nhưng có `bestmove` → đi `bestmove`; `bestmove (none)` và không có ứng viên → lỗi `practice.engine.noMove`. Lỗi tìm nước → `practice.engine.searchFailed`; engine trả nước không hợp lệ → đặt lại vị trí (`setPosition`) rồi `practice.engine.illegalMove`. Mọi lỗi này UI bắt và cho `retryAiMove()` (không softlock). `playLearnerMove()` và `retryAiMove()` trả `{ok:false}` với `ai-thinking` (AI đang tìm nước) hoặc `not-your-turn`; xin thua/hòa trong lúc AI đang tìm thì kết quả ván không bị nước AI ghi đè. Key i18n `practice.engine.*` thêm khi làm UI C11.
- Mức độ mạnh trong `data/ai-levels.json` (10 mức): mức 5–10 dùng `UCI_LimitStrength` + `UCI_Elo` (Stockfish 19: 1320–3190, đã xác minh mã nguồn); mức 1–4 dùng **bộ làm yếu** trong `engine-adapter`: `depth` 1–3, `MultiPV` 4–8, chọn nước theo phân phối có trọng số với tham số `blunderProbability` (bản cũ ghi `blunderRate`; tên trong schema là `blunderProbability`), `temperature` lấy từ data. Bản lite yếu hơn bản full; mức 10 (~2400) vẫn dư sức [ƯT — S1 xác nhận].
  - _Chốt v1.10 (PR #34):_ `selectWeakenedMove(candidates, config, seed)` là hàm thuần. Với xác suất `blunderProbability` → chọn ứng viên xếp hạng cuối; còn lại → softmax theo điểm, trọng số `exp((v − max) / 100 / temperature)`, tức **`temperature` tính bằng pawn** (điểm cp chia 100 trước khi chia temperature). Ví dụ với `temperature = 0.3`: ứng viên kém 15 cp có trọng số `exp(−0.5) ≈ 0.61`, kém 100 cp còn `≈ 0.036`. Điểm chiếu hết quy về ±100 000 (chiếu hết nhanh tốt hơn). Giá trị mức 1 hiện tại `temperature 0.3`, `blunderProbability 0.3`, `depth 1`, `MultiPV 4` [ƯT — Lan duyệt cảm giác chơi].
  - **Seed:** mỗi ván có một `gameSeed` (mặc định `rngSeed XOR Date.now()`, khác nhau mỗi ván; test truyền cố định để phát lại); mỗi nước AI dùng `moveSeed(gameSeed, ply)` (trộn kiểu murmur3, `ply` = số nước AI đã đi). Không dùng một seed cố định cho cả ván (mọi nước sẽ cùng quyết định blunder) và không dùng `rngSeed` trong data làm seed ván (mọi ván sẽ giống hệt). Cùng `(gameSeed, ply, ứng viên)` → cùng nước.
- Vòng đời: một Worker cho mỗi tab; `dispose()` gọi `quit` + `terminate()` khi rời trang chơi/phân tích → không rò rỉ Worker (kiểm trong E2E bằng đếm Worker).
- Phân tích (R-022): duyệt nước từ cuối về đầu ở độ sâu 12, phát kết quả dần qua event; phân loại nước sai theo ngưỡng chênh lệch đánh giá trong `data/analysis-thresholds.json`.
- Tuân thủ GPL: trang "Giấy phép mã nguồn mở" (tự sinh từ báo cáo giấy phép ở CI) + bản GPLv3 + link tới mã nguồn đúng tag và bản sao lưu trên hạ tầng của ta.

## 9. Ngân sách hiệu năng (theo định nghĩa trong requirements v0.3)

Máy tham chiếu: **desktop** CPU 4 nhân đời 2020, 8 GB RAM, Chrome mới nhất; **mobile** Android tầm trung đời 2022, 4 GB RAM, Chrome mới nhất. **4G** = 10 Mbps, RTT 100 ms. **Mạng ổn định** = RTT ≤ 150 ms, mất gói < 1%.

| Chỉ số                                             | Ngân sách                                                                             | R-xxx        | Cách đo                                                                |
| -------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------- |
| Trang bất kỳ tương tác được (TTI/INP sẵn sàng), 4G | ≤ 3 s                                                                                 | R-051        | Lighthouse CI + Playwright throttling 10 Mbps/100 ms, mobile emulation |
| JS khởi tạo (gzip)                                 | ≤ 200 KB; mỗi route lười ≤ 100 KB [ƯT]                                                | R-051        | `size-limit` trong CI, chặn PR vượt                                    |
| Engine sẵn sàng lần đầu / đã cache                 | ≤ 10 s / ≤ 1 s (dự kiến ~2–3 s lần đầu: 1,7 MB ≈ 1,4 s tải + khởi tạo [ƯT])           | R-051        | Thẻ S1-1                                                               |
| FPS khi kéo quân                                   | ≥ 60 FPS (≤ 16,7 ms/khung, không long task > 50 ms) trên cả 2 máy tham chiếu          | R-051        | Thẻ C1, Chrome tracing                                                 |
| Phản hồi chấm bài tập                              | ≤ 300 ms                                                                              | R-003        | Unit + E2E đo thời gian                                                |
| Mở khóa cấp                                        | ≤ 1 s                                                                                 | R-004        | E2E                                                                    |
| AI trả nước mức 1 / mức 10                         | ≤ 2 s / ≤ 5 s (desktop và mobile)                                                     | R-020        | S1-2                                                                   |
| Phân tích ván ≤ 40 nước, độ sâu ≥ 12               | ≤ 30 s desktop; mobile hiện dần, ≤ 60 s                                               | R-022        | S1-5                                                                   |
| Nước đi tới đối thủ                                | p95 ≤ 500 ms (mạng ổn định)                                                           | R-032, R-058 | k6 + đo trong client                                                   |
| Sai số đồng hồ server                              | ≤ 100 ms mỗi nước                                                                     | R-031        | §7                                                                     |
| Tải hệ thống                                       | 5.000 phiên, 2.500 ván, lỗi < 0,1%                                                    | R-058        | k6, cơ cấu 50/50; Blitz 50/Rapid 40/Classical 10                       |
| Bộ nhớ tab mobile                                  | ≤ 300 MB [ƯT]                                                                         | R-054        | S1-6, Chrome memory                                                    |
| Ổn định                                            | 0 crash/0 lỗi console trong 30 phút chơi liên tục                                     | studio       | Bot playthrough nightly                                                |
| Vòng update                                        | Không cấp phát trong handler kéo quân/khung hình; không tạo Worker/timer mới mỗi nước | studio       | Review + profiling                                                     |

## 10. i18n (R-053)

- Chuỗi UI: `locales/vi/translation.json` (bắt buộc, đầy đủ), `locales/en/translation.json` (tập con, `fallbackLng: "vi"`); key dạng `screen.element.purpose`. `eslint-plugin-i18next` chặn literal trong JSX; CI kiểm mọi key trong `en` có trong `vi` (`vi` là nguồn đầy đủ; `en` thiếu key thì hiện bản `vi`).
- Chuỗi nội dung (bài học): trường `LocalizedText = { "vi": string, "en"?: string }` ngay trong JSON nội dung (dễ soạn cho Lan; đổi ngôn ngữ không sửa code). Ký hiệu nước đi dùng SAN chuẩn, tên quân hiển thị qua i18n.
- **Quyết định v1.1 (hai nguồn chuỗi, ranh giới rõ):** chuỗi **giao diện** dùng chung (bảng ở first-playable.md §6: `roadmap.*`, `lesson.header.*`, `quiz.*`, `practice.*`, `result.*`, `exercise.hint_button`, `exercise.feedback.generic_wrong`…) nằm trong `locales/`. Chuỗi **riêng của từng bài tập** (`prompt`, `hint`, `feedback_correct/wrong`) nằm trong JSON nội dung dạng `LocalizedText`, **không** tách thành key `lesson{n}.exercise{m}.*` trong `locales/`. Lý do: một nguồn sự thật cho mỗi bài tập (thêm/xóa bài không phải sửa hai nơi), validate được bằng schema, bản dịch en đi cùng nội dung. Bài tập thiếu `feedback.wrong` → UI dùng `exercise.feedback.generic_wrong`.
- Định dạng số/ngày qua `Intl`.

## 11. Bảo mật, chống gian lận, dữ liệu cá nhân

- Auth: email (mật khẩu băm Argon2id hoặc magic link) + Google OIDC; cookie HttpOnly/SameSite=Lax; CSRF token cho REST thay đổi dữ liệu; rate limit.
- Không tin client: nước đi, đồng hồ, kết quả bài kiểm tra cấp, entitlement đều kiểm ở server.
- Chống gian lận (R-035): worker phân tích nông mọi ván có điểm (≤ 24 h), sâu cho ván nghi vấn; tín hiệu: tỉ lệ trùng top-1/top-3, ACPL trên nước không hiển nhiên, độ đều thời gian, mất focus; điểm vượt ngưỡng (trong `data/anticheat-thresholds.json`, không gửi về client) → hàng đợi duyệt; khóa tài khoản chỉ qua hành động của người duyệt, có nhật ký.
- Dữ liệu cá nhân (R-055): tách bảng PII; mã hóa khi lưu ở mức đĩa/DB; tuổi < 13 → cờ `requiresParentalConsent`, tắt chat mặc định (R-036). Căn cứ pháp lý: Luật BVDLCN 91/2025/QH15 (hiệu lực 01/01/2026) — chờ tư vấn pháp lý (D3).

## 12. Hạ tầng và khả năng chuyển vùng (D3)

- Mọi dịch vụ chạy container OCI; cấu hình qua biến môi trường (12-factor); không dùng dịch vụ độc quyền của một nhà cung cấp (chỉ PostgreSQL, Redis/Valkey, S3-compatible, CDN chuẩn).
- Hạ tầng mô tả bằng IaC (Terraform/OpenTofu hoặc docker compose cho môi trường nhỏ) trong `infra/`.
- Vùng tạm: Singapore. Chuyển vùng (vd. sang VN) = dựng lại theo IaC + khôi phục backup DB + đổi DNS; runbook `docs/runbooks/region-move.md` viết ở Alpha, diễn tập 1 lần trước Beta.
- Môi trường: `dev` (local compose), `staging`, `prod`. `main` luôn deploy được lên staging.

## 13. CI/CD (dựng trước tính năng đầu tiên)

Mỗi PR (GitHub Actions), song song khi được:

1. `pnpm install --frozen-lockfile`
2. **Lint + format check** (ESLint, Prettier, i18next no-literal, quy tắc ranh giới module)
3. **Type-check** (`tsc -b`)
4. **Unit** (Vitest) cho mọi package; ngưỡng coverage `chess-core`, `lesson-engine`, `rating`, `tournament` ≥ 90% dòng [ƯT, chốt sau 2 tuần]
5. **Perft + bộ luật đặc biệt** (≥ 200 trường hợp riêng biệt theo cách đếm §14.1, R-021) — chặn merge nếu 1 trường hợp sai
6. **Kiểm schema nội dung**: mọi file trong `data/` hợp lệ với `data/schemas/*.schema.json`, ID duy nhất, tham chiếu chéo tồn tại, FEN hợp lệ, lời giải là nước hợp lệ
7. **Kiểm giấy phép dependency** (§13.1)
8. **Build + size-limit**
9. **Smoke test headless** (Playwright Chromium): mở app → vào cấp 0 bài 1 → làm 1 bài tập → bot input ngẫu nhiên hợp lệ 60 s → không lỗi console, không exception
10. Nightly: E2E đầy đủ (viewport 360 px + desktop), bot playthrough 30 phút, Lighthouse CI, (từ khi có realtime) k6 rút gọn.

Nhánh: `feat/R-xxx-<tên>` (hoặc `chore/T-xx-<tên>` cho hạ tầng); PR ≤ 400 dòng **code/config viết tay** (lockfile, `reports/`, file sinh tự động không tính; dữ liệu `data/`, `locales/`, fixture JSON được vượt trần nếu đủ điều kiện ở ADR-009); cần 1 người review khác người làm; Khoa giữ quyền merge; `main` được bảo vệ, yêu cầu CI xanh. **Trạng thái 07/12 (ADR-008):** repo `mrtitoong/chesspath` đã public; `main` được GitHub bảo vệ: bắt buộc PR, áp cả admin, cấm force-push và xóa nhánh, lịch sử tuyến tính, phải giải quyết hết hội thoại, bỏ approve cũ khi có commit mới. Số approve bắt buộc = 0 vì cả đội dùng chung tài khoản; duyệt bằng comment `APPROVE — <tên> — <sha>`. Required status check **`ci`** (job trong `.github/workflows/ci.yml`, thẻ A3) và `strict` sẽ bật khi A3 xong. Merge bằng Squash.

### 13.1 Kiểm tra giấy phép dependency

- Công cụ: `license-checker-rseidelsohn` (hoặc tương đương) chạy trên cây dependency **production** của từng app.
- Danh sách cho phép: `MIT, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, 0BSD, CC0-1.0, Unlicense, Python-2.0, BlueOak-1.0.0`. Ngoài danh sách → CI đỏ, cần ADR ngoại lệ.
- So khớp theo chuỗi SPDX đúng như gói khai báo. Biểu thức kép (vd. `(MIT OR Apache-2.0)`) chưa được tự hiểu → đỏ (an toàn mặc định); khi gặp thì thêm đúng chuỗi đó vào allowlist kèm ghi chú trong PR, không cần ADR nếu mọi nhánh của biểu thức đều nằm trong allowlist.
- **Chặn cứng trong `apps/web`**: mọi giấy phép GPL/AGPL/LGPL; tên gói `chessground`, `chessops`, `stockfish`, `glicko2.ts`. Chặn theo tên áp cho **toàn bộ** cây dependency của `apps/web` (dependencies **và** devDependencies), vì Vite đóng gói mọi gói được import bất kể nằm ở mục nào. Engine Stockfish chỉ vào qua file tĩnh ở `/engine/` (ADR-002 A), không qua gói npm của `apps/web`.
- **Quét bundle**: sau build, tìm chuỗi đặc trưng của Stockfish/chessground trong `dist/assets/*.js` (trừ thư mục `/engine/`) → có thì đỏ.
- Sinh `THIRD_PARTY_NOTICES.md` (commit vào repo) + dữ liệu cho trang "Giấy phép mã nguồn mở"; CI sinh lại và **đỏ nếu file trong repo lệch** (`git diff --exit-code THIRD_PARTY_NOTICES.md`).
- Asset (quân cờ, âm thanh, font): mỗi file có mục trong `assets/LICENSES.md`; CI kiểm file asset mới có mục tương ứng.

## 14. Chiến lược test

| Tầng               | Nội dung                                                                                                                                                                                              | Khi chạy                         |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Unit               | chess-core (perft, luật hòa ván thường vs ván giải — D4, Điều 6.9), lesson-engine (chấm, gợi ý sau 2 lần sai, 80%), rating (ví dụ số Glickman), tournament (Berger vs bảng C.05, hệ số phụ C.07 2026) | Mỗi PR                           |
| Schema/nội dung    | Validate data/, nước lời giải hợp lệ                                                                                                                                                                  | Mỗi PR                           |
| Integration        | API + DB (testcontainers), realtime + Redis, đồng hồ §7, bbpPairings qua TRF                                                                                                                          | Mỗi PR (rút gọn), nightly đầy đủ |
| Đối chiếu bốc thăm | ≥ 20 giải RTG + ≥ 5 giải thực (R-040; xem vấn đề JaVaFo ở feasibility §3)                                                                                                                             | Nightly                          |
| E2E                | Playwright desktop + 360 px, chạm, luồng bài học                                                                                                                                                      | Nightly + trước release          |
| Smoke              | §13 bước 9                                                                                                                                                                                            | Mỗi PR/build                     |
| Bot playthrough    | Bot đi hết bài học cấp 0–1, chơi AI 30 phút, phát hiện kẹt/softlock                                                                                                                                   | Nightly                          |
| Hiệu năng          | Lighthouse, size-limit, k6                                                                                                                                                                            | PR (size) / nightly              |
| Thủ công           | QA (Hà) theo test case R-xxx; TRF mở bằng Vega (D2)                                                                                                                                                   | Mỗi bản phát hành                |
| Playtest           | Người học thật (trẻ 7+ và người lớn)                                                                                                                                                                  | Theo kế hoạch Minh               |

### 14.1 Cách đếm "≥ 200 thế cờ" của R-021 (chốt Q-TP4 của Hà)

- **Đơn vị đếm = 1 trường hợp riêng biệt**: một thế tĩnh (FEN) cùng kết quả mong đợi, **hoặc** một kịch bản (FEN xuất phát + chuỗi nước) cho luật cần lịch sử ván (lặp 3/5 lần, 50/75 nước, Điều 6.9 khi hết giờ).
- **Riêng biệt** = khác nhau ở 4 trường đầu của FEN (bố trí quân, bên đi, quyền nhập thành, ô bắt tốt qua đường) hoặc khác chuỗi nước. Hai test cùng thế nhưng kiểm hai điều khác nhau vẫn tính **1**.
- **Perft: mỗi vị trí = 1 trường hợp, bất kể chạy bao nhiêu độ sâu.** Các độ sâu là nhiều phép kiểm (assertion) trong cùng một trường hợp, **không** cộng thành nhiều thế. 6 vị trí CPW = 6 trường hợp.
- Vị trí từ bộ perft ngoài (vd. perftsuite.epd) được tính từng vị trí, **tối đa 50** trong tổng 200, để phần luật đặc biệt soạn riêng vẫn ≥ 150. Dữ liệu test nằm trong `tests/fixtures/`, không vào bundle; ghi nguồn trong file.
- Tối thiểu theo nhóm: dùng bảng ở test-plan-first-playable.md §2 (nhập thành ≥ 15, bắt tốt qua đường ≥ 10, phong cấp ≥ 10, hết nước ≥ 10, Điều 6.9 ≥ 8, hòa ván thường D4 ≥ 6) **cộng** hòa ván giải (yêu cầu ở 3 lần/50 nước, tự động ở 5 lần/75 nước) ≥ 6 và thế chết ≥ 8. Phần còn lại tới 200 phân bổ tự do.
- Cách kiểm số lượng: script `pnpm rules:count` in tổng số trường hợp riêng biệt và số theo nhóm (đếm theo quy tắc trên, loại trùng); CI đỏ nếu < 200 hoặc một nhóm dưới tối thiểu. QA báo đạt/không đạt theo số này.

#### 14.1.1 Phân bổ số trường hợp R-021 (chốt v1.3)

Kế hoạch test-plan §2 hiện có tối thiểu 79 ca tự soạn + tối đa 50 perft ngoài = 129. Chốt mục tiêu **213** (dư 13 ca so với 200 để bù ca bị loại khi `rules:count` khử trùng):

| #   | Nhóm                                                                                      | Tối thiểu (test-plan / §14.1)            | **Mục tiêu**                                         | Thẻ                   | Ghi chú                                                                            |
| --- | ----------------------------------------------------------------------------------------- | ---------------------------------------- | ---------------------------------------------------- | --------------------- | ---------------------------------------------------------------------------------- |
| 1   | Perft CPW (6 vị trí)                                                                      | 6                                        | **6**                                                | A4 (P1, đã có)        | mỗi vị trí = 1, nhiều độ sâu                                                       |
| 2   | Perft bộ ngoài (perftsuite.epd hoặc tương đương, ghi nguồn + giấy phép)                   | 0 (trần 50)                              | **40**                                               | A5b-2                 | nhập bằng script, chọn 40 vị trí khác 6 vị trí CPW                                 |
| 3   | Nước hợp lệ cơ bản: quân bị ghim, thoát chiếu, chiếu đôi, Vua không đi vào ô bị kiểm soát | — (nhóm mới)                             | **26**                                               | A5c                   | nền cho Bài 3 (ô bị kiểm soát)                                                     |
| 4   | Nhập thành                                                                                | 15                                       | **25**                                               | A5a                   | thêm: ô đi qua bị kiểm soát từng ô, xe bị ăn mất quyền, Chess960 **không** áp dụng |
| 5   | Bắt tốt qua đường                                                                         | 10                                       | **16**                                               | A5a                   | thêm: ghim ngang (lộ vua theo hàng), ô EP trong FEN nhưng không bắt được           |
| 6   | Phong cấp                                                                                 | 10                                       | **16**                                               | A5a                   | thêm: phong cấp bị ghim, phong cấp thoát chiếu, UCI thiếu ký tự quân → từ chối     |
| 7   | Hết nước (stalemate)                                                                      | 10                                       | **16**                                               | A5c                   |                                                                                    |
| 8   | Chiếu bí                                                                                  | 8                                        | **16**                                               | A5c                   |                                                                                    |
| 9   | Thế chết — Điều 5.2.2 (không bên nào chiếu bí được bằng bất kỳ chuỗi nước hợp lệ nào)     | 8 (§14.1; **thiếu trong test-plan**)     | **14**                                               | A5b-2                 | khác "hết nước"; gồm K–K, K+N–K, K+B–K, tượng cùng màu ô                           |
| 10  | Điều 6.9 (hết giờ, đối phương không đủ lực)                                               | 8                                        | **14**                                               | A5b-2                 | kịch bản có cờ "hết giờ"                                                           |
| 11  | Hòa ván thường `casual` (tự động 3 lần / 50 nước)                                         | 6                                        | **12**                                               | A5b-1 (6) + A5b-2 (6) | 6 ca đầu cần cho C11 (GWT-R009-05)                                                 |
| 12  | Hòa ván giải `fide` (yêu cầu ở 3/50, tự động ở 5/75)                                      | 6                                        | **12**                                               | A5b-2                 |                                                                                    |
|     | **Tổng**                                                                                  | 81 tự soạn (+ ≥ 15 nhóm 3) + 6 perft CPW | **213** (tự soạn 167 ≥ 150 ✓; perft ngoài 40 ≤ 50 ✓) |                       |                                                                                    |

Quy tắc gán nhóm: mỗi ca thuộc **đúng một** nhóm chính (trường `group` trong fixture); một thế kiểm nhiều điều vẫn chỉ tính 1. Định dạng fixture: **một file phẳng mỗi nhóm** `tests/fixtures/rules/<group>.json` (mảng ca; tên file kebab-case, vd. `legal-moves.json`, `article-6-9.json`, `dead-position.json`; không dùng thư mục con) theo `tests/fixtures/rules/rule-case.schema.json` (`id`, `group`, `fen`, `moves[]?`, `flags{timeout?}`, `expect{legalMoves? | status | canClaimDraw? | result?}`, `source`) — schema và runner đã có trên main (PR #6); A5a thêm `rules:count` và 3 file nhóm 4–6. Ngưỡng CI của `pnpm rules:count`: tổng ≥ 200 và mỗi nhóm ≥ cột "Tối thiểu" (nhóm 3: ≥ 15). Mục tiêu 213 là kế hoạch, không phải ngưỡng CI.

## 15. Schema dữ liệu nội dung

Schema JSON (draft 2020-12) nằm ở `data/schemas/`. Tóm tắt:

| File                          | Thực thể                                              | Trường chính                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `common.schema.json`          | kiểu dùng chung                                       | `Id` (`^[a-z0-9]+(-[a-z0-9]+)*$`), `LocalizedText` ({vi bắt buộc, en tùy chọn}), `Fen`, `UciMove` (`^[a-h][1-8][a-h][1-8][qrbn]?$`), `BoardAnnotation` (mũi tên, ô tô sáng)                                                                                                                                                                                                                                                                                                                                                                                        |
| `level.schema.json`           | Cấp (R-001, R-004, R-057, R-009)                      | `id`, `order` 0–9, `title`, `eloRange{min,max}`, `tier` free/premium, `audience` (kids7plus/all), `contentStatus` (available / coming-soon — cấp 1–9 ở First Playable), `plannedLessonCount` (nhãn "3/12"), `lessonIds[0..15]` (≥ 1 khi available), `checkpoints[]` (bài kiểm tra rút gọn: `afterLessonIds`, `exerciseIds`, `passPercent`, `hintsAllowed` mặc định false, `onPass` = `unlock-next-level` \| `show-message`), `practice{aiLevelId, drawPolicy casual, timeControl none}`, `unlock{requiresLevelId, passPercent}`, `levelTestExerciseIds` (tùy chọn) |
| `lesson.schema.json`          | Bài (R-002, R-059)                                    | `id`, `levelId`, `order`, `title`, `estimatedMinutes`, `explanation[]` (khối `text` / `board`), `exerciseIds[≥5]`, `test{exerciseIds, blocking (mặc định false), passPercent (bắt buộc khi blocking), hintsAllowed}`, `review{status, reviewer, reviewedAt}`, `references[]`                                                                                                                                                                                                                                                                                       |
| `exercise.schema.json`        | Bài tập (R-003) — **khớp khung first-playable.md §2** | xem bảng ánh xạ §15.1                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `tiebreak-config.schema.json` | Hệ số phụ một giải (R-042, R-044)                     | xem §15.2                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `puzzle.schema.json`          | Puzzle (R-008, R-059)                                 | khớp định dạng CSV Lichess: `id`, `fen`, `moves[]` (nước đầu là của đối phương), `rating`, `ratingDeviation`, `popularity`, `nbPlays`, `themes[]`, `openingTags[]`, `source{dataset:"lichess", license:"CC0-1.0", gameUrl}`                                                                                                                                                                                                                                                                                                                                        |

Quy tắc ngoài schema (kiểm bằng script `tools/validate-content`): ID duy nhất toàn cục; mọi `*Id` tham chiếu tồn tại; với `boardMode: standard`, FEN hợp lệ theo chess.js (đủ 2 vua) và mỗi `accepted`/`reply` là nước hợp lệ tại thế đó; cấp 4–9 phải có `review.status = "approved"` trước khi phát hành (R-059); `lessonIds` 8–15 chỉ bắt buộc ở build release (First Playable cho phép ít hơn qua cờ `--allow-partial`). Bản mẫu đã chạy: `tools/check_schemas.py` (8 mẫu hợp lệ + 3 ca nới lỏng v1.2 được chấp nhận, 27 ca sai đều bị chặn) và **kiểm cả `data/content/**`** (thư mục cha `levels/`, `lessons/`, `exercises/`, `puzzles/` chọn schema). CI (A3) chạy bản này cho tới khi A7 thay bằng Ajv + tham chiếu chéo.

### 15.0 Thay đổi schema v1.2 (07/12, sau lần kiểm C12 40/40 lỗi)

Rà toàn bộ 52 lỗi của 40 file C12: 3 lỗi do schema thiếu thật, phần còn lại do nội dung soạn trước khi có schema. `schemaVersion` vẫn là `1` vì các thay đổi chỉ nới lỏng, file hợp lệ cũ vẫn hợp lệ.

| Lỗi                                                                                                                         | Nguyên nhân                                                                                       | Xử lý                                                                                                                                                                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Bàn minh họa Bài 1 (`explanation[].type = board`) có `boardMode: teaching` bị chặn                                          | Schema thiếu: §15.1.1 quyết bàn trống `teaching` nhưng khối `board` của lesson chưa có trường này | Thêm `$defs/BoardMode` vào common; dùng cho exercise và khối `board` của lesson; khối có `moves` bắt buộc `standard`                                                                                                                                         |
| Cấp 9 `eloRange.max = null` ("2000+")                                                                                       | Schema thiếu: cấp cao nhất không có mốc trên                                                      | `max` nhận `integer` hoặc `null`; A7 kiểm chéo: chỉ cấp có `order` lớn nhất được null, và `max ≥ min`                                                                                                                                                        |
| Cấp 0 không có `unlock`                                                                                                     | Schema quá chặt: Cấp 0 luôn mở                                                                    | `unlock` chỉ bắt buộc khi `order ≥ 1` ; Cấp 0 ghi `unlock: { requiresLevelId: null, … }` hoặc bỏ hẳn `unlock` đều hợp lệ, loader coi cả hai là "luôn mở" (C12 của Lan dùng `null`, giữ nguyên). A7 kiểm chéo: `requiresLevelId: null` chỉ được ở `order = 0` |
| `schemaVersion` thiếu (40 file), `contentVersion` thiếu (3 lesson), `review.status = "pending"`, `review.reviewedAt = null` | Nội dung                                                                                          | Lan sửa: thêm `"schemaVersion": 1`, `"contentVersion": 1`; `status` dùng `draft`/`in-review`; bỏ `reviewedAt` khi chưa duyệt                                                                                                                                 |
| `tier`, `audience`                                                                                                          | Không lỗi: schema đã có (`free`/`premium`, `kids7plus`/`all`), file của Lan dùng đúng             | Không đổi                                                                                                                                                                                                                                                    |

### 15.1 Ánh xạ khung bài tập của GDD → `exercise.schema.json`

| Khung GDD (first-playable.md §2)                             | Schema                                                                                | Ghi chú                                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                                                         | `id`                                                                                  | kebab-case, vd. `l0-king-03-ex1`                                                                                                                                                                                                                                                      |
| `fen`                                                        | `fen` + `boardMode`                                                                   | `standard` (mặc định): FEN phải hợp lệ, **đủ 2 vua** — chess.js 1.4.0 từ chối FEN thiếu vua (đã kiểm mã nguồn: "Invalid FEN: missing … king"). `teaching`: cho phép bàn trống/thiếu vua, **chỉ** dùng cho `click_square`, `true_false` và bài đặt quân, vì không cần kiểm nước hợp lệ |
| `prompt` (string)                                            | `prompt` (`LocalizedText`)                                                            | `{ "vi": "..." }`                                                                                                                                                                                                                                                                     |
| `type: click_square`                                         | `type: click_square` + `correct.squares[]`                                            | bất kỳ ô nào trong danh sách là đúng; "hàng 2" = `a2…h2`                                                                                                                                                                                                                              |
| `type: move`, `correct: "e4f5"`                              | `type: move` + `correct.steps[{accepted[], reply?}]`                                  | nhiều nước đúng thì liệt kê hết; `reply` = nước máy tự đi (cho bài nhiều bước sau này)                                                                                                                                                                                                |
| `type: move`, đặt quân từ ngoài bàn (Bài 2), `correct: "e1"` | `type: move` + `placePiece: "K"` + `correct.squares[]`                                | UI: quân nằm ở khay ngoài bàn; chạm quân rồi chạm ô (kéo-thả là tùy chọn). Không đổi cơ chế, chỉ cách lưu                                                                                                                                                                             |
| `type: true_false`, `correct: "Sáng"` / `"Sai"`              | `type: true_false` + `options{true, false}` (nhãn 2 nút) + `correct.answer` (boolean) | vd. Bài 1 câu 6: `options = {true:"Sáng", false:"Tối"}`, `answer: true`                                                                                                                                                                                                               |
| `hint_after_2_wrong`                                         | `hint` + `hintAfterWrongAttempts` (mặc định 2)                                        | số lần sai lấy từ data, không hard-code                                                                                                                                                                                                                                               |
| `feedback_correct` / `feedback_wrong`                        | `feedback.correct` / `feedback.wrong`                                                 | tùy chọn; thiếu → chuỗi chung trong `locales/`                                                                                                                                                                                                                                        |

Phát hiện khi đối chiếu nội dung (chuyển Lan/Hà qua Minh, **không tự sửa**): (1) Bài 3 câu 1–6 dùng FEN chỉ có Vua Trắng → cần thêm Vua Đen ở ô không ảnh hưởng (vd. a8) để dùng `standard`, vì cần kiểm nước Vua hợp lệ và ô bị kiểm soát. (2) Bài 3 câu 4 (`8/8/8/8/4K2r/8/8/8 w`): Vua Trắng e4 **đang bị Xe h4 chiếu** (f4, g4 trống), không chỉ "f4 bị kiểm soát"; lời đề nên nói rõ hoặc đổi thế. (3) Bài kiểm tra cuối bài và 10 câu bài kiểm tra rút gọn chưa có nội dung cụ thể (chỉ có mô tả) → cần soạn trước khi nhập dữ liệu.

#### 15.1.1 Quyết định: "Vua phụ" (câu hỏi mở first-playable.md §2/§7)

**Chốt: không ẩn quân bằng cờ hiển thị; thay vào đó chỉ đặt Vua phụ khi thật sự cần kiểm luật.** Schema **không đổi** (đã có `boardMode`).

| Bài                                                     | Loại bài tập                                  | `boardMode`           | FEN                                      | Vua phụ                                                                                                                                                                                 |
| ------------------------------------------------------- | --------------------------------------------- | --------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bài 1 (ô, màu ô — cả 6 bài tập + 3 câu kiểm tra)        | `click_square`, `true_false`                  | `teaching`            | `8/8/8/8/8/8/8/8 w - - 0 1` (bàn trống)  | **Không có** — không cần kiểm nước nên không cần FEN hợp lệ                                                                                                                             |
| Bài 2 câu 2–6 và kiểm tra (đặt quân từ khay, chạm hàng) | `move` + `placePiece`, `click_square`         | `teaching`            | chỉ các quân đã đặt (bàn tích lũy)       | **Không cần**; giữ cũng được vì bài này dạy đủ hàng quân                                                                                                                                |
| Bài 2 câu 1 (Vua Trắng về đúng ô e1)                    | `move` + `placePiece: "K"`, `squares: ["e1"]` | `teaching`            | bàn không có Vua Trắng (Vua lấy từ khay) | **Không cần**. _Sửa v1.7:_ bản cũ ghi `move` có kiểm nước h1→e1 ở `standard` là **sai**: Vua chỉ đi 1 ô nên chess-core từ chối `h1e1`, bài không giải được (phát hiện khi review PR #5) |
| Bài 3 (Vua đi, ô bị kiểm soát)                          | `move` có kiểm nước                           | `standard` (bắt buộc) | đủ 2 Vua                                 | **Có, hiển thị bình thường** ở a8                                                                                                                                                       |

Lý do:

1. Bài 1 không có nước đi nào cần chess-core kiểm → không cần FEN hợp lệ → bàn trống là đúng ý GDD ("bàn cờ trống để nhìn lưới ô") và hết rối cho trẻ 7+, không tốn công thêm.
2. Ẩn một quân vẫn tham gia luật gây lỗi khó hiểu: quân ẩn vẫn chặn nước (Vua không được đi kề Vua đối phương), trẻ bị từ chối nước mà không thấy lý do. Muốn ẩn an toàn phải thêm cờ schema + luật kiểm chéo + nhánh render ở BoardView → thêm khoảng 0,5–1 ngày [ƯT] mà không có lợi ích nào ở First Playable.
3. Ở Bài 2 câu 1 và Bài 3, trẻ đã học về Vua; Vua Đen ở góc là quân thật, nhìn thấy được, có thể giải thích ("đây là Vua của bạn bè, đứng xa").

Ràng buộc cho người nhập nội dung (A7 kiểm tự động sau cổng, Hà kiểm tay trước đó): Vua phụ không trùng ô mục tiêu, không kề ô đích của nước đúng, không bị chiếu, không chiếu đối phương. Nếu playtest cho thấy Vua phụ ở Bài 3 vẫn gây rối, phương án dự phòng là **làm mờ** (không ẩn) bằng một kiểu mới trong `annotations` (vd. `dimSquares[]`, hiện `common.schema.json` chỉ có mũi tên/tô ô) — cần ADR mới và Lan duyệt.

### 15.2 Schema hệ số phụ — `tiebreak-config.schema.json` (R-042, R-044)

Căn cứ đã xác minh 2026-12-01: FIDE C.07 bản **duyệt 02/02/2026, áp dụng 01/03/2026** (handbook.fide.com/chapter/TieBreakRegulations032026); TRF-2026 (tec.fide.com/trf-2026, file TRF-2026.pdf và MandatoryTieBreaks-TRF26.pdf); TRF16 (fide.com C04Annex2_TRF16.pdf).

- Trường: `regulation{code: FIDE-C07, appliedFrom: 2026-03-01}` (khóa phiên bản luật; đổi phiên bản = sửa schema + ADR), `tournamentType` (swiss-dutch / round-robin), `scoring{win, draw, loss}`, `tieBreaks[1..5]` theo **thứ tự ưu tiên ban tổ chức chọn**, mỗi mục `{code, cut}`.
- Mã: `BH` (8.1) + `cut: 1` = BH-C1 (14.1.1), `SB` (9.1), `DE` (6), `WIN` (7.1), `BPG` (7.3). `cut` chỉ cho BH/SB. Ghi vào TRF bản ghi **202** theo ký hiệu TRF-2026: `BH/C1,SB,DE,WIN,BPG`.
- Schema chặn `BH` khi `round-robin` (ghi chú dưới Điều 8 của C.07: "These tie-breaks must not be used in round-robins") → GWT-TB-03.
- **Điều 16 (ván không đấu, chỉ áp dụng giải Thụy Sĩ)**: phân loại 16.2.1 bye do bốc thăm hoặc bye toàn điểm · 16.2.2 thắng do xử thua · 16.2.3 bye tự xin, sau đó còn ít nhất 1 vòng không phải VUR · 16.2.4 thua do xử thua · 16.2.5 bye tự xin chỉ theo sau bởi VUR hoặc ở vòng cuối. VUR = bye tự xin hoặc thua do xử thua; mọi vòng sau khi rút lui là bye 0 điểm. 16.3: khi tính cho đối thủ, 16.2.1–16.2.4 lấy theo điểm được cấp, 16.2.5 tính như hòa. 16.4: ván không đấu của chính mình tính như đấu với "đối thủ giả" có điểm = điểm của chính mình, trần: xử thắng/xử thua → điểm đã điều chỉnh của đối thủ dự kiến; loại khác → điểm hòa × số vòng. 16.5: khi cắt (Cut-1), cắt đóng góp VUR thấp nhất trước nếu nó không thấp hơn giá trị nhỏ nhất. 16.6: điều lệ giải được quy định khác. **Mô tả của Lan ở tournament-tiebreaks.md §3 khớp nội dung trên.**
- Giải vòng tròn: dùng Điều 15 (bản 2026): ván xử thua thường tính như ván đã đấu, **trừ** hệ số dựa rating (Điều 10) và thua do xử thua ở hệ số loại B (Điều 7) → với WIN/BPG trong giải Berger, thua do xử thua vẫn là vòng không đấu.
- **Mã kết quả TRF** (bản ghi 001, cột 99 cho vòng 1, +10 mỗi vòng; TRF-2026 giữ nguyên bộ mã của TRF16): `1` / `=` / `0` ván thường; `+` thắng do xử thua; `-` thua do xử thua; `W`/`D`/`L` ván chưa tới 1 nước (không tính rating); `H` bye nửa điểm; `F` bye toàn điểm; `U` bye do bốc thăm (tối đa 1/vòng); `Z` bye 0 điểm (vắng có báo; để trống = Z). Bye: mã đối thủ `0000`, màu `-`. Ánh xạ sang Điều 16: `U`,`F` → 16.2.1; `+` → 16.2.2; `H`,`Z` → 16.2.3 hoặc 16.2.5 (xác định theo các vòng sau); `-` → 16.2.4. Ghi trong `$defs.RoundResultCode` của schema.
- Sai lệch so với GDD cần Lan xác nhận (không tự sửa): (a) GDD mô tả WIN là "không gồm thắng do xử thua". Theo C.07 7.1, **WIN tính cả vòng không đấu** ("with or without playing"); mã chỉ tính ván đấu thật là **WON** (7.2). Schema tạm cho phép cả `WON` chờ Lan chọn. (b) GDD ghi Điều 16 là "mới hoàn toàn"; thực tế bản 2024 đã có Điều 16, bản 2026 đổi chủ yếu 16.4 (thêm trần điểm đối thủ giả) và 15.2 — không ảnh hưởng thiết kế. (c) Cách xử lý ván `W/D/L` (chưa tới 1 nước) trong hệ số phụ chưa thấy quy định riêng trong C.07 → mặc định tính như ván đã đấu theo kết quả [CXĐ], kiểm lại ở S2.
- Test (khi làm module giải đấu, không thuộc First Playable): bộ dữ liệu vàng tính tay ≥ 5 giải theo GWT-TB-01…05; kiểm lại phiên bản C.07 ngay trước khi code module (đề xuất của Lan, đồng ý).

## 16. Rủi ro kỹ thuật và spike

Xem feasibility §5. Pre-production thực hiện **S1 "Engine trong trình duyệt"** (backlog nhóm B) trước cổng First Playable; S2 (bbpPairings + TRF-2026 + vấn đề JaVaFo) và S3 (test tải) xếp sau.

## 17. ADR liên quan

- ADR-001 phạm vi · ADR-002 giấy phép engine (A, đã duyệt) · ADR-003 quyết định Greenlight · ADR-004 lịch & ngân sách (tạm, First Playable 29/12/2026)
- ADR-009 cách đếm trần 400 dòng của PR (đã chấp nhận 07/12)
- ADR-008 bảo vệ `main` và quy ước duyệt/merge (đã chấp nhận 07/12, repo public)
- Sẽ viết: **ADR-005** chọn thư viện bàn cờ (sau thẻ C2) · **ADR-006** chính sách bù trễ đồng hồ (sau test tải, nếu đổi tham số §7). Bản v1 ghi nhầm số ADR-004/005 cho hai ADR này — đã đánh số lại vì ADR-004 đã dùng cho lịch.
