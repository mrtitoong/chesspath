# Backlog Pre-production — ChessPath

- Phiên bản: **v1.5.2** · Ngày: 2026-12-22 · Người soạn: Khoa (Technical Director)
- Đầu vào: requirements v0.3, ADR-003, **ADR-004 sửa đổi 1 (cổng First Playable T3 12/01/2027, Product Owner chốt 22/12/2026)**, docs/tdd.md v1.9, docs/tech/feasibility.md v0.2, **docs/gdd/first-playable.md**, **docs/qa/test-plan-first-playable.md**
- Người thực hiện dự kiến: Nam (Gameplay Programmer). **Minh giao việc**; file này chỉ là danh sách thẻ đã sẵn sàng và thứ tự đề xuất.
- v1.5.2 (22/12, trên main 7e2d7b3): **Product Owner chọn phương án A lúc 22/12/2026 11:09** (qua Minh): cổng First Playable **T3 12/01/2027**, **không dời thẻ nào** (giữ A6b, A8b, B2); build cho Product Owner chơi local xong cuối ngày **T2 04/01/2027**, chơi từ **T3 05/01/2027**. Ghi vào ADR-004 sửa đổi 1. Xếp lại lịch từ 22/12, giữ nguyên thứ tự thẻ và ước lượng; P1 còn 8,75 ngày, P2 còn 5,5 ngày [ƯT]. Thực tế đến 22/12: C3 đã merge (PR #13, main 648ff10); C2 đang review (PR #18, #19).
- v1.5.1 (12/12, trên main dff4b02): C4 bỏ "giả định" — Lan chốt nước bất hợp lệ **không** tính là lần sai; C11 thêm GWT-R009-07 (AI mức 1 luôn nhận hòa); C5 nhận thêm ContentSource cho trình duyệt (+0,25 ngày [ƯT], từ review PR #13); H1/A5b-2 sửa số ca theo số thật trên main (nhóm 9: 17, nhóm 10: 19; tổng 106). Không đổi thứ tự thẻ, không đổi lịch.
- v1.5 (11/12, sau khi PR #10 merge, main 85c38aa): **xếp lại lịch từ 14/12 theo độ trễ ≈ 4–5 ngày, giữ nguyên thứ tự thẻ** (Product Owner chốt 11/12). Product Owner chơi bản chạy **local** khoảng **26–29/12**, không qua URL preview; **A10 hoãn**. Đã xong trên main: A1, A2, A3, A4, A6a, A8a, A9, F1a, F4a; dữ liệu H1 đã có (106 ca, 6 nhóm đạt mục tiêu). P2 không còn vừa trước 29/12 → cần quyết ngày cổng (xem Mốc). Ghi chú mới cho A6b (self-test ca 4 của license-check) và A8b (3 mục không chặn của PR #11).
- v1.4.1 (10/12, sau review PR #7): A4 làm luôn `tsconfig.test.json` → bỏ khỏi F3 (còn 0,25 ngày); chốt cách hiểu AC `InvalidFen` của A4; A5b-1 thêm ghi chú lịch sử nước.
- v1.4: thêm **Nhóm F** (follow-up từ review PR #6, main 1831308): F1a, F1b, F2, F3, F4a, F4b. A5b-1 thêm 1 AC: chiếu hết thắng luật 50 nước ở `casual`. Mỗi thẻ F có giai đoạn đề xuất theo lịch trễ ≈ 4–5 ngày. Đính chính: lệch lượt đi ở Điều 6.9 là **12/19 ca**, không phải 4. 3 ca "pháo đài" là **lỗi dữ liệu**, không phải thế chết (xem F4a). Không đổi phạm vi.
- v1.3: Minh chọn **phương án 1** cho P2 (Hà soạn 98 ca fixture, Nam làm runner/`rules:count`/sửa lỗi); thêm thẻ **H1** (Hà); A5b-2 và A5c còn 0,5 ngày; A7 kiểm cả `data/content/**`; DoD đếm trần 400 dòng theo ADR-009; A3 thêm cảnh báo cỡ PR.
- v1.2: R-021 đủ 213 ca theo TDD §14.1.1 → thêm thẻ **A5c** (1 ngày), cập nhật A5a/A5b-1/A5b-2; C12 giao Lan (Minh chốt); xem phương án lịch P2 ở mục Mốc.
- v1.1: thêm thẻ cho màn Lộ trình, bài kiểm tra rút gọn, trận thực hành AI mức 1 (theo GDD First Playable); xếp lịch theo mốc **Product Owner chơi build ngày 22/12**; tách thẻ thành phần "trước 22/12" và "trước cổng 29/12"; bỏ C1 (gộp kiểm thư viện bàn cờ vào C2).

## Mốc và năng lực [ƯT]

| Giai đoạn                                   | Ngày làm việc                             | Số ngày | Khối lượng thẻ của Nam                                                                    | Dư                                                                                                                                    |
| ------------------------------------------- | ----------------------------------------- | ------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **P1 — Build chơi được cho Product Owner**  | T3 22/12 → T2 04/01/2027 (xếp lại v1.5.2) | 9       | **8,75 ngày** còn lại (C2 sửa review, C4, C5, C6, C9, C10, B1, A5b-1, B3a, C11, tích hợp) | **0,25** + 0,5 dự phòng trong ngày 04/01 (tích hợp, Hà smoke tay, tag `fp-preview-1`) → Product Owner chơi local từ **T3 05/01/2027** |
| **P2 — Hoàn thiện cho cổng First Playable** | T3 05/01 → T3 12/01/2027 [ƯT]             | 5,5     | **5,5 ngày** (phương án 1; gồm 1 ngày R1 phản hồi Product Owner)                          | **0** — cổng **T3 12/01/2027** (ADR-004 sửa đổi 1)                                                                                    |
| Sau cổng (đầu Production)                   | từ 13/01/2027                             | —       | A7, B3b, B4, B5, S2, S3, **F3, F2, F1b, F4b** (2 ngày, v1.4)                              | —                                                                                                                                     |

- **Cổng First Playable — ĐÃ CHỐT (v1.5.2): T3 12/01/2027.** Product Owner chọn **phương án A** lúc 22/12/2026 11:09 (Minh chuyển): không dời thẻ nào; ở cổng có đủ P2 (A5a, R1, A5b-2, A5c, A6b, A8b, C8, B2). Các phương án đã cân nhắc, giữ lại để tra cứu: dung hòa (dời A8b, cổng T2 11/01) và B (dời A6b, A8b, B2, cổng T6 08/01). Lịch P2 **không có dự phòng** cho thời gian duyệt PR (≈ 1,5 ngày [ƯT]); trễ thêm thì Minh báo Product Owner trước khi đổi cổng.
- Giả định: làm thứ 2–6, không nghỉ lễ trong khoảng này (25/12 tính là ngày làm việc; **01/01/2027 nghỉ**) [ƯT]; Nam làm toàn thời gian cho backlog này.
- **Điều kiện để P1 kịp**: nội dung JSON của 3 bài (thẻ C12) **không** nằm trên đường găng của Nam — đề xuất Lan soạn theo schema (Minh quyết người làm). Nếu Nam làm C12: P1 hết dư (0 ngày).
- **Phương án lịch P2 — ĐÃ CHỐT phương án 1 (Minh, 07/12).** Các phương án đã cân nhắc, giữ lại để tra cứu:
  1. **(Khuyến nghị)** Hà soạn dữ liệu fixture cho A5c và phần tự soạn của A5b-2 (nhóm 3, 7, 8, 9, 10, 12 — 98 ca; JSON, không code) từ 07/12, sau khi A5a có schema fixture thì chuyển sang định dạng; Nam chỉ làm runner, `rules:count`, sửa lỗi lộ ra → A5c của Nam còn 0,5 ngày, A5b-2 còn 0,5 ngày → P2 của Nam = 5,5 ngày (−0,5 như cũ, xử lý theo mặc định (6) đã duyệt). Hà cần ≈ 2 ngày [ƯT] trong tháng 12.
  2. Nam làm hết; A5c dời sang tuần đầu Production. Ở cổng 29/12 `rules:count` ≈ 155 (< 200) → R-021 báo "đạt một phần" ở cổng First Playable, đủ 200 trước cổng Production.
  3. Dùng ngày dư P1 (21/12) cho A5a → **không khuyến nghị**: mất ngày tích hợp trước buổi Product Owner chơi 22/12.
  - P1 không đổi.
- **S1 tách 2 phần**: S1a (trước cổng First Playable 12/01/2027): tiêu chí (a) tải engine, (b) thời gian trả nước, (e) không GPL trong bundle, (f) đăng nhập Google + bộ nhớ + dọn Worker. S1b (trước cổng Production 26/01/2027): (c) phân tích ván, (d) hiệu chỉnh ELO ±150. Lý do: GDD First Playable để hiệu chỉnh ELO và phân tích ván **ngoài phạm vi** First Playable.

## Definition of Ready (thẻ chỉ được nhận khi đủ)

1. Gắn ít nhất một R-xxx/GWT hoặc mục TDD.
2. Tiêu chí chấp nhận dạng Given/When/Then, đo được.
3. Ghi rõ cách test (lệnh hoặc bước).
4. Phụ thuộc đã xong hoặc ghi rõ.
5. Ước lượng ≤ 1 ngày; to hơn thì tách.
6. Có tên nhánh `feat/R-xxx-<tên>`.

## Definition of Done

CI xanh (lint, type-check, unit, perft, license, schema, smoke); PR ≤ 400 dòng code/config (cách đếm và ngoại lệ dữ liệu: ADR-009); có test; không hard-code text (i18n) hay số thiết kế (data/*.json); Khoa APPROVE; số đo ghi vào reports/ kèm cấu hình máy; HANDOFF đúng mẫu.

## Lịch đề xuất (một người làm, theo thứ tự)

| Ngày                          | Thẻ                                                                                                                                                                                                                                                      |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T4 02/12                      | A1 (0,5) · A2 (0,5)                                                                                                                                                                                                                                      |
| T5 03/12                      | A3 (0,5) · A9 (0,5)                                                                                                                                                                                                                                      |
| T6 04/12                      | A8a (0,5) · A10 (0,5) — **xong nền CI + smoke trước tính năng đầu tiên**                                                                                                                                                                                 |
| T2 07/12                      | A4 (1)                                                                                                                                                                                                                                                   |
| T3 08/12                      | A6a (0,5) · C3 (0,5)                                                                                                                                                                                                                                     |
| T4 09/12                      | C2 (1)                                                                                                                                                                                                                                                   |
| T5 10/12                      | C4 (1)                                                                                                                                                                                                                                                   |
| T6 11/12                      | C5 (1) · _(C12 nội dung JSON phải xong hôm nay — Lan/Nam theo Minh)_                                                                                                                                                                                     |
| 14/12 → 21/12 _(thực tế)_     | C3 merge (PR #13, main 648ff10) · C2 mở PR #18 + #19                                                                                                                                                                                                     |
| T3 22/12 _(v1.5.2)_           | C2 (0,5 sửa review) · C4 (0,5 đầu)                                                                                                                                                                                                                       |
| T4 23/12                      | C4 (0,5 cuối) · C5 (0,5 đầu)                                                                                                                                                                                                                             |
| T5 24/12                      | C5 (0,75 cuối) · C6 (0,25 đầu)                                                                                                                                                                                                                           |
| T6 25/12                      | C6 (0,75 cuối) · C9 (0,25 đầu)                                                                                                                                                                                                                           |
| T2 28/12                      | C9 (0,25 cuối) · C10 (0,5) · B1 (0,25 đầu)                                                                                                                                                                                                               |
| T3 29/12                      | B1 (0,75 cuối) · A5b-1 (0,25 đầu)                                                                                                                                                                                                                        |
| T4 30/12                      | A5b-1 (0,25 cuối) · B3a (0,5) · C11 (0,25 đầu)                                                                                                                                                                                                           |
| T5 31/12                      | C11 (0,75 cuối) · tích hợp, sửa lỗi (0,25)                                                                                                                                                                                                               |
| T6 01/01/2027                 | Nghỉ                                                                                                                                                                                                                                                     |
| T2 04/01/2027                 | Tích hợp, sửa lỗi (0,25) · dự phòng (0,75): tag `fp-preview-1`, Hà smoke tay, hướng dẫn chạy local → **build sẵn cuối ngày cho Product Owner chơi local từ T3 05/01** (A10 hoãn)                                                                         |
| T3 05/01 → T3 12/01/2027 [ƯT] | A5a (1) · R1 sửa phản hồi Product Owner (1, bắt đầu khi Minh chuyển danh sách, dự kiến 06–07/01) · A5b-2 (0,5) · A5c (0,5) · A6b (0,5) · A8b (0,5) · C8 (1) · B2 (0,5)                                                                                   |
| 07/12 → 18/12 (Hà, song song) | H1: **dữ liệu đã có trên main dff4b02** (106 ca: nhóm 3: 26, 7: 16, 8: 16, 9: 17 gồm 3 `KNOWN_GAP`, 10: 19, 12: 12 — vượt mục tiêu 98 ở nhóm 9/10; đúng định dạng `rule-case.schema.json`). Còn lại: Hà soạn/duyệt 57 ca nhóm 4–6 cùng A5a nếu Minh giao |
| Cổng First Playable           | **T3 12/01/2027** (ADR-004 sửa đổi 1, Product Owner chốt 22/12/2026) — báo cáo S1a (Khoa tổng hợp từ số đo B1, B2, A6, B6-lite)                                                                                                                          |

## Đồ thị phụ thuộc

```
A1 → A2 → A3 → A9, A8a, A10, A4, A6a, C3
A4 → A5b-1 → A5b-2 ; A4 → A5a → A5c ; A5a → A5b-2 (schema fixture) ; H1 → A5b-2, A5c
A9 + A3 → C2 → C5 ; C3 + A4 → C4 → C5 → C6 → C9, C10
A6a → B1 → B3a → C11 ; A5b-1 → C11 ; C6 → C11
C12 (nội dung) → C6
P2: C11 → C8 ; B1 → B2 ; A8a → A8b ; A6a → A6b
F (v1.4): F1a → F1b ; F3 → F2 ; F4a → F4b ; (tsconfig.test.json đã xong trong A4)
```

---

## Nhóm A — Monorepo + CI

### A1 · Khung monorepo — P1

- R-xxx: TDD §3 · Nhánh: `chore/TDD3-monorepo-skeleton` · Ước lượng: 0,5 ngày · Phụ thuộc: —
- Mô tả: pnpm workspace với apps/web, api, realtime, worker; packages/chess-core, lesson-engine, engine-adapter, rating, content-schema, protocol, tournament; thư mục data/, locales/, reports/, tests/. Node 24 LTS (TDD v1.6 §2), TypeScript strict, project references. Chép sẵn `data/schemas/` và `tools/check_schemas.py` từ bản TDD.
- AC:
  - Given repo mới clone, When `pnpm install && pnpm -r build`, Then exit 0 trên Windows và Linux.
  - Given apps/web, When `pnpm --filter web dev`, Then trang trống render được.
- Cách test: chạy hai lệnh trên; CI ở A3 chạy lại trên ubuntu-latest.

### A2 · Lint, format, type-check — P1

- R-xxx: TDD §13 bước 1–3, R-053 · Nhánh: `chore/TDD13-lint-typecheck` · Ước lượng: 0,5 ngày · Phụ thuộc: A1
- Mô tả: ESLint (flat config) + Prettier + `tsc -b`; luật `i18next/no-literal-string` cho apps/web/src; luật ranh giới module chặn packages import apps và apps/web import apps/api (TDD §3.2).
- AC:
  - Given JSX có `<p>Xin chào</p>`, When `pnpm lint`, Then lỗi no-literal-string.
  - Given packages/chess-core import từ apps/web, When `pnpm lint`, Then lỗi ranh giới.
  - Given code sạch, When `pnpm lint && pnpm typecheck`, Then exit 0.
- Cách test: 2 fixture vi phạm trong tests/lint-fixtures + script kiểm "phải lỗi".

### A3 · Vitest + GitHub Actions — P1

- R-xxx: TDD §13, §14 · Nhánh: `chore/TDD13-ci-pipeline` · Ước lượng: 0,5 ngày · Phụ thuộc: A2
- Mô tả: Vitest cho mọi package; `ci.yml` trên PR và main: install (cache pnpm) → lint → typecheck → unit → **schema (`pip install -r tools/requirements.txt` rồi `python -I tools/check_schemas.py .`, đã kiểm cả data/examples và data/content/**)** → `node tests/lint-fixtures/check-fixtures-fail.mjs` → build; bước in cỡ PR theo ADR-009 (cảnh báo > 400 dòng code/config). `actions/setup-node` với `node-version: 24` (đổi `engines` thành `">=24 <25"` và thêm `.nvmrc` trong cùng PR); Job tổng đặt **id và name đúng là `ci`** (một job, hoặc job `ci` `needs` mọi job con) để Minh bật required status check theo ADR-008; thêm bước quét bí mật (gitleaks) vì repo public. Bảo vệ `main` đã bật (ADR-008), không cần `main-guard.yml`.
- AC:
  - Given PR có test cố ý fail, When CI chạy, Then đỏ và chặn merge.
  - Given PR thêm file JSON sai schema, Then bước schema đỏ.
  - Given PR sạch, Then xanh trong ≤ 10 phút [ƯT]; check hiện trên PR với tên `ci`.
  - Given PR có file chứa chuỗi giống khóa bí mật, Then `ci` đỏ.
  - Given `ci` xanh lần đầu trên PR A3, Then Minh thêm required status check `ci` + `strict` vào bảo vệ `main` (ADR-008 mục 1) và đọc lại qua API; từ đó PR thiếu `ci` xanh không merge được.
  - Given log trong `reports/` của PR có đường dẫn tuyệt đối `Users\…`, Then CI cảnh báo (không chặn).
- Cách test: mở PR thử với test fail rồi sửa; ghi link run.

### A4 · chess-core + perft — P1

- R-xxx: R-021 · Nhánh: `feat/R-021-chess-core-perft` · Ước lượng: 1 ngày · Phụ thuộc: A3
- Mô tả: `packages/chess-core` bọc chess.js 1.4.0 sau interface riêng (`Game`, `legalMoves`, `applyUci`, `status`, `isSquareAttacked`); FEN thiếu vua bị từ chối có lỗi kiểu rõ ràng (chess.js không hỗ trợ — TDD §15.1). Perft 6 vị trí CPW (start tới độ sâu 5, các thế khác tới 4). Lệnh `pnpm perft` chạy trong CI.
- AC:
  - Given 6 thế chuẩn, When perft, Then số node khớp 100% giá trị công bố.
  - Given nước UCI không hợp lệ, When `applyUci`, Then trả lỗi có kiểu, trạng thái ván không đổi.
  - Given FEN thiếu vua, When tạo `Game`, Then lỗi `InvalidFen` (không crash). _(v1.4.1: đạt nếu trả `{ ok: false, error: InvalidFenError }` với `error.kind = "invalid-fen"`, không throw — Khoa chốt ở review PR #7.)_
- Cách test: `pnpm --filter chess-core test && pnpm perft`.

### A5a · Bộ luật phần 1: nhập thành, bắt tốt qua đường, phong cấp + công cụ đếm — P2

- R-xxx: R-021, TDD §14.1, §14.1.1 · Nhánh: `feat/R-021-special-rules-1` · Ước lượng: 1 ngày · Phụ thuộc: A4
- Mô tả: `tests/fixtures/rules/rule-case.schema.json` + runner đọc fixture; script `pnpm rules:count` (khử trùng theo 4 trường đầu FEN + chuỗi nước, đếm theo `group`, ngưỡng CI theo §14.1.1). Dữ liệu: nhập thành **25**, bắt tốt qua đường **16**, phong cấp **16** = **57 ca**.
- AC: Given bộ test, Then 100% đúng; `rules:count` in đúng số theo nhóm, nhóm 4–6 đạt mục tiêu; Given thêm 1 ca trùng FEN, Then tổng không tăng; Given fixture sai schema, Then CI đỏ.
- Cách test: `pnpm --filter chess-core test rules && pnpm rules:count`.

### A5b-1 · DrawPolicy (lõi) — P1

- R-xxx: R-021, ADR-003 D4, GWT-R009-05 · Nhánh: `feat/R-021-draw-policy` · Ước lượng: 0,5 ngày · Phụ thuộc: A4
- Mô tả: `DrawPolicy` chọn qua data (`casual` | `fide`): casual **tự động** hòa ở 3 lần lặp / 50 nước; fide **yêu cầu** hòa ở 3 lần / 50 nước, tự động ở 5 lần / 75 nước; thế chết; Điều 6.9. Kèm **6 kịch bản** nhóm 11 (casual) theo định dạng fixture tạm (chuyển sang schema fixture ở A5a).
- AC:
  - Given lặp 3 lần, When casual, Then ván kết thúc hòa ngay; When fide, Then ván tiếp tục và `canClaimDraw = true`.
  - Given lặp 5 lần hoặc 75 nước, When fide, Then tự động hòa.
  - Given Trắng hết giờ, Đen chỉ còn Vua + Mã, Then hòa (6.9).
  - _(v1.4)_ Given đồng hồ nửa nước = 99 và nước thứ 100 chiếu hết, When casual, Then ván kết thúc **thắng cho bên chiếu hết**, không hòa (chiếu hết kết thúc ván ngay theo Điều 5.1.1, cùng nguyên tắc 9.6.2). Viết hàm DrawPolicy nhận `(fen, moves)` hoặc `Game`, **không** nhận `RuleCase` (xem F3). _(v1.4.1)_ `applyUci` của A4 tạo `Chess` mới từ FEN nên **mất lịch sử nước** → A5b-1 phải cho `Game` mang lịch sử (danh sách UCI hoặc bộ đếm vị trí) để đếm lặp 3/5 lần; AC: Given lặp 3 lần qua `applyUci`, When casual, Then hòa.
- Cách test: `pnpm --filter chess-core test draw`.

### A5b-2 · Bộ luật phần 2: hòa, thế chết, Điều 6.9, perft ngoài — P2

- R-xxx: R-021, TDD §14.1.1, Q-TP4 · Nhánh: `feat/R-021-special-rules-2` · Ước lượng: **0,5 ngày** (phương án 1) · Phụ thuộc: A5a, A5b-1, H1
- Mô tả: perft bộ ngoài **40** vị trí (script nhập, ghi nguồn + giấy phép trong file); thế chết Điều 5.2.2 **14**; Điều 6.9 **14**; casual thêm **6** (tổng 12); hòa ván giải **12** = **86 ca**. Theo phương án 1: Hà (H1) soạn nhóm 9, 10, 12 (mục tiêu 40 ca; **thực tế đã có 48** trên main dff4b02: 17 + 19 + 12); Nam soạn perft ngoài 40 + casual 6, chạy suite, sửa lỗi lộ ra. `DrawPolicy` bổ sung `isDeadPosition` nếu chưa có.
- AC: Given toàn bộ suite, Then 100% đúng; `rules:count` ≥ 200 khi đã có A5c, nhóm 2, 9–12 đạt mục tiêu; CI đỏ nếu dưới ngưỡng.
- Cách test: `pnpm --filter chess-core test && pnpm rules:count`.

### A5c · Bộ luật phần 3: nước hợp lệ, hết nước, chiếu bí — P2

- R-xxx: R-021, R-003 (Bài 3), TDD §14.1.1 · Nhánh: `feat/R-021-special-rules-3` · Ước lượng: **0,5 ngày** (phương án 1) · Phụ thuộc: A5a, H1
- Mô tả: nhóm 3 nước hợp lệ/ghim/thoát chiếu/chiếu đôi/Vua không vào ô bị kiểm soát **26**; hết nước **16**; chiếu bí **16** = **58 ca** — dữ liệu do Hà soạn (H1); Nam chạy suite, sửa lỗi lộ ra. Với nhóm 3, `expect.legalMoves` liệt kê **đủ** tập nước hợp lệ (so khớp tập, không chỉ 1 nước).
- AC: Given bộ test, Then 100% đúng; nhóm 3, 7, 8 đạt mục tiêu; `rules:count` tổng ≥ 200 (khi A5a, A5b-2 đã merge).
- Cách test: `pnpm --filter chess-core test rules && pnpm rules:count`.

### H1 · Soạn 98 ca fixture luật cờ (người làm: Hà) — song song P1/P2

- R-xxx: R-021, TDD §14.1.1 · Nhánh: `test/R-021-rule-fixtures-hà` (có thể tách theo nhóm) · Ước lượng: ≈ 2 ngày [ƯT] · Hạn: nháp xong 18/12; định dạng chuẩn trong ngày A5a merge · Phụ thuộc: định dạng nháp ở TDD §14.1.1 (đủ để bắt đầu); `rule-case.schema.json` từ A5a
- Mô tả: dữ liệu JSON (không code) cho nhóm 3 nước hợp lệ (26), 7 hết nước (16), 8 chiếu bí (16), 9 thế chết (14), 10 Điều 6.9 (14), 12 hòa ván giải (12) = **98 ca mục tiêu** (mức sàn theo §14.1.1, được phép vượt). **Thực tế trên main dff4b02 (Khoa đếm 12/12): 106 ca** — nhóm 3: 26, 7: 16, 8: 16, 9: **17** (14 được đếm + 3 ca `KNOWN_GAP` tường Tốt chờ F4b), 10: **19**, 12: 12. Nhóm 9 và 10 vượt mục tiêu, không phải lỗi. Mỗi ca có `id`, `group`, `fen`, `moves[]?`, `flags`, `expect`, `source` (tự soạn hoặc nguồn + giấy phép). Nhóm 3: `expect.legalMoves` liệt kê **đủ** tập nước. Không chép thế cờ từ sách/tài liệu có bản quyền (RK-01).
- AC: Given toàn bộ file, When `pnpm rules:count`, Then không trùng FEN+chuỗi nước, mỗi nhóm đạt mục tiêu §14.1.1; Given chạy suite, ca sai do dữ liệu (không phải do code) → Hà sửa; ca nghi ngờ đánh dấu để Khoa phân xử.
- Review: Nam (chạy suite) + Khoa duyệt định dạng; đúng cờ do chính Hà chịu trách nhiệm, người không soạn kiểm 10% ngẫu nhiên.

### A6a · Kiểm giấy phép dependency — P1

- R-xxx: TDD §13.1, ADR-002 A · Nhánh: `chore/TDD13-license-check` · Ước lượng: 0,5 ngày · Phụ thuộc: A3
- Mô tả: `tools/license-check` duyệt cây dependency production từng app, so allowlist TDD §13.1; chặn cứng trong apps/web: GPL/AGPL/LGPL, `chessground`, `chessops`, `stockfish`, `glicko2.ts`; sinh `THIRD_PARTY_NOTICES`. **Phải xong trước B1** (trước khi engine GPL vào repo).
- AC:
  - Given thêm `chessground` vào apps/web, When CI, Then đỏ và nêu tên gói.
  - Given gói ngoài allowlist, Then đỏ. Given repo hiện tại, Then xanh.
- Cách test: PR thử thêm chessground → đỏ; gỡ → xanh.

### A6b · Quét bundle — P2

- R-xxx: TDD §13.1, S1(e) · Nhánh: `chore/TDD13-bundle-scan` · Ước lượng: 0,5 ngày · Phụ thuộc: A6a, B1
- Mô tả: sau build, quét `apps/web/dist` tìm chuỗi đặc trưng Stockfish/chessground/"GNU General Public License" ngoài thư mục `/engine/`.
- AC: Given bản build hiện tại, Then xanh; Given cố ý import file engine vào bundle chính, Then đỏ.
- Cách test: PR thử.
- Kèm theo (v1.5, review PR #10, ≤ 15 dòng): self-test ca 4 trong `tools/license-check.test.mjs` ("passes the current repo's real apps/web production tree") dùng danh sách 3 gói cũ → đổi tên thành "passes an all-MIT apps/web production tree" (dữ liệu giả, không cần khớp cây thật). Cây thật đã được bước `git diff --exit-code THIRD_PARTY_NOTICES.md` kiểm.

### A7 · Kiểm nội dung bằng TS + tham chiếu chéo — Sau cổng

- R-xxx: TDD §15, R-002, R-053, R-059 · Nhánh: `feat/TDD15-content-validate` · Ước lượng: 0,5 ngày · Phụ thuộc: A4
- Mô tả: port `tools/check_schemas.py` (v1.2: kiểm `data/examples` **và** `data/content/**`, thư mục cha chọn schema) sang Ajv 2020 trong `packages/content-schema`, giữ nguyên phạm vi kiểm cả hai thư mục; thêm tham chiếu chéo (id tồn tại, `boardMode: standard` → FEN hợp lệ qua chess-core, nước lời giải hợp lệ; chỉ cấp có `order` lớn nhất được `eloRange.max = null`; `max ≥ min`; `unlock.requiresLevelId: null` chỉ được ở `order = 0`; `id` trùng tên file). Trước khi có thẻ này, CI dùng bản Python (A3).
- AC: Given 27 ca sai và 3 ca nới lỏng của `check_schemas.py`, Then 27 bị chặn, 3 được chấp nhận; Given toàn bộ `data/content/**`, Then cùng kết quả với bản Python; Given lesson trỏ tới exercise không tồn tại, Then lỗi nêu file + id.
- Cách test: `pnpm validate-content`.

### A8a · Smoke test headless (cơ bản) — P1

- R-xxx: TDD §13 bước 9, playbook studio · Nhánh: `chore/TDD14-smoke` · Ước lượng: 0,5 ngày · Phụ thuộc: A3
- Mô tả: Playwright Chromium headless trên bản build: mở trang, chờ màn đầu, fail nếu có `console.error`/`pageerror`/request lỗi. Chạy mỗi PR.
- AC: Given bản build, When `pnpm smoke`, Then pass; Given cố ý `throw` trong component, Then đỏ, có trace.
- Cách test: `pnpm smoke` local và CI.

### A8b · Smoke bot input 60 s — P2

- R-xxx: TDD §13 bước 9 · Nhánh: `chore/TDD14-smoke-bot` · Ước lượng: 0,5 ngày · Phụ thuộc: A8a, C6
- Mô tả: mở rộng smoke: vào Cấp 0 Bài 1, bot chạm ô/đi nước ngẫu nhiên hợp lệ 60 s, 0 lỗi log.
- AC: Given bản build, When `pnpm smoke`, Then chạy đủ 60 s, 0 lỗi console.
- Cách test: CI.
- Kèm theo (v1.5, review PR #11): bật `build.sourcemap: "hidden"` để trace smoke đọc được; `tools/static-server.mjs` kiểm `filePath.startsWith(rootDir + path.sep)`; cache `~/.cache/ms-playwright` trong CI.

### A9 · Khung i18n — P1

- R-xxx: R-053, TDD §10 · Nhánh: `feat/R-053-i18n-skeleton` · Ước lượng: 0,5 ngày · Phụ thuộc: A2
- Mô tả: i18next + react-i18next; `locales/vi/*.json` (bắt buộc), `locales/en/*.json` (fallback vi); nạp sẵn **toàn bộ bảng key ở first-playable.md §6**; test so khóa. Chuỗi riêng của từng bài tập **không** vào locales (nằm trong JSON nội dung — TDD §10).
- AC:
  - Given khóa có trong en mà thiếu trong vi, When test, Then đỏ.
  - Given thiếu khóa en, Then hiện bản vi, không hiện tên khóa.
  - Given key `roadmap.level.progress_label` với `{current:3,total:12}`, Then hiện "3/12 bài (bản thử)".
- Cách test: `pnpm --filter web test i18n`.

### A10 · Bản preview cho Product Owner — **Hoãn** (Product Owner chốt 11/12: chơi bản chạy local)

- R-xxx: TDD §12 (môi trường) · Nhánh: `chore/TDD12-preview-deploy` · Ước lượng: 0,5 ngày · Phụ thuộc: A3
- Mô tả: CI deploy `apps/web/dist` (web tĩnh, chưa cần server) lên hosting tĩnh chuẩn (không khóa nhà cung cấp) cho mỗi lần merge main; URL preview cố định; header phục vụ thư mục `/engine/` có cache dài.
- AC: Given merge vào main, Then trong ≤ 10 phút URL preview hiện bản mới (hiện số commit ở chân trang).
- Cách test: merge thử; mở URL trên desktop và điện thoại.

---

## Nhóm B — Spike S1 "Engine trong trình duyệt"

Tiêu chí: feasibility v0.2 §5 (a)–(f); S1a/S1b như phần Mốc. Máy tham chiếu theo requirements v0.3; không có máy thật thì ghi máy dùng + giả lập (CPU throttle ×4, mạng 4G) và đánh [ƯT]. Code nằm trong `packages/engine-adapter`, dùng tiếp cho sản phẩm.

### B1 · Engine loader (S1a: a, f) — P1

- R-xxx: R-051, R-020, GWT-R009-01 · Nhánh: `feat/R-051-engine-loader` · Ước lượng: 1 ngày · Phụ thuộc: A6a
- Mô tả: `EngineAdapter` (TDD §8: init/setPosition/go/stop/dispose) chạy stockfish.js 19.0.1 `lite-single` trong Web Worker; file engine ở `/engine/` kèm LICENSE + link mã nguồn; tải trước (prefetch khi rảnh) lúc người học đang ở màn bài học để trận thực hành vào ngay; cache bằng Cache Storage; không bật COOP/COEP.
- AC:
  - Given 4G giả lập, cache trống, When gọi `init`, Then `readyok` ≤ 10 s; đã cache ≤ 1 s.
  - Given engine đã tải trước, When bấm "Trận thực hành", Then vào ván ≤ 1 s (GWT-R009-01).
  - Given `dispose()`, Then Worker bị terminate (không còn message).
- Cách test: Playwright đo 10 lần, ghi p50/p95 vào reports/s1/loader.json.

### B2 · Benchmark thời gian trả nước (S1a: b) — P2

- R-xxx: R-020, R-051, GWT-R009-02 · Nhánh: `feat/R-020-move-time-bench` · Ước lượng: 0,5 ngày (Nam: trang bench) · Phụ thuộc: B1, B3a
- Mô tả: trang `/dev/bench` (chỉ build dev/preview): 30 thế trung cuộc cố định (data/bench/positions.json), đo thời gian trả nước mức 1 và mức 10 theo `data/ai-levels.json`, xuất JSON. Đề xuất: Hà chạy trên máy tham chiếu (Minh quyết).
- AC: Given desktop và mobile tham chiếu, Then p95 mức 1 ≤ 2 s, mức 10 ≤ 5 s; JSON kết quả từng máy commit vào reports/s1/.
- Cách test: mở trang bench trên 2 máy.

### B3a · AI mức 1 — P1

- R-xxx: R-020, R-009 · Nhánh: `feat/R-020-ai-level-1` · Ước lượng: 0,5 ngày · Phụ thuộc: B1
- Mô tả: `data/ai-levels.json` (có schema) + bộ làm yếu cho mức 1: lấy MultiPV N nước, chọn theo softmax với nhiệt độ, xác suất bỏ sót quân treo, giới hạn độ sâu — mọi tham số trong JSON; RNG có seed. Chưa hiệu chỉnh ELO (B4, sau cổng).
- AC:
  - Given seed cố định, When chạy 2 lần cùng thế, Then cùng nước.
  - Given sửa tham số trong JSON, Then hành vi đổi mà không sửa code.
  - Given mức 1, Then mọi nước trả về hợp lệ (1.000 thế ngẫu nhiên).
- Cách test: unit test với engine mock trả MultiPV cố định + 1 integration test với engine thật.

### B3b · AI mức 2–4 — Sau cổng

- R-xxx: R-020 · Nhánh: `feat/R-020-ai-levels-2-4` · Ước lượng: 0,5 ngày · Phụ thuộc: B3a
- Mô tả/AC: như B3a cho mức 2–4; mức 5–10 dùng `UCI_LimitStrength` + `UCI_Elo` (≥ 1320).

### B4 · Harness hiệu chỉnh ELO (S1b: d) — Sau cổng

- R-xxx: R-020, R-009 · Nhánh: `feat/R-020-calibration-harness` · Ước lượng: 1 ngày · Phụ thuộc: B3b
- Mô tả: script Node đấu cặp headless: mức k vs mức neo (UCI_Elo 1320, 1500) và các mức liền kề; ≥ 200 ván/cặp, sách khai cuộc cố định, đổi màu; ELO ước lượng + khoảng tin cậy 95%; đo luôn ELO của `Skill Level 0`.
- AC: report có ELO ± CI cho mức 1–4; đạt khi lệch mục tiêu ≤ ±150; không đạt thì nêu tham số đề xuất — **không** tự đổi mục tiêu ELO (quyết định của Lan).
- Cách test: chạy qua đêm; kết quả + seed vào reports/s1/calibration.json.

### B5 · Benchmark phân tích ván (S1b: c) — Sau cổng

- R-xxx: R-022 · Nhánh: `feat/R-022-analysis-bench` · Ước lượng: 0,5 ngày · Phụ thuộc: B1
- AC: 5 ván mẫu 40 nước, độ sâu 12: ≤ 30 s/ván desktop, ≤ 60 s mobile; 0 long task > 200 ms trên main thread.

### B6-lite · Kiểm tích hợp S1a — gộp vào C11 và C8

- Đăng nhập Google chưa có ở First Playable → tiêu chí (f) phần đăng nhập dời sang khi có auth (ghi rõ trong báo cáo S1a). Bộ nhớ tab mobile ≤ 300 MB [ƯT] và "20 lần vào/ra trận thực hành, 0 Worker sống" là AC của C11. Báo cáo `reports/spike-s1.md` do Khoa tổng hợp.

---

## Nhóm C — Bàn cờ + màn bài tập + vòng Học → Luyện → Chơi

### C2 · BoardView + chốt thư viện — P1

- R-xxx: R-003, R-051, R-054 · Nhánh: `feat/R-003-boardview` · Ước lượng: 1 ngày · Phụ thuộc: A3, A9
- Mô tả: component `BoardView` bọc cm-chessboard 8.15.8 (mặc định): props `fen`, `orientation`, `annotations` (theo `common.schema.json`), `interactive`, `inputMode` (`tap` mặc định trên mobile, `drag`), `onSquareTap(square)`, `onMoveAttempt(uci)`; khay quân ngoài bàn cho bài đặt quân (`placePiece`); không chứa luật cờ. Đầu thẻ: đo nhanh FPS khi kéo (CPU throttle ×4) — nếu < 30 FPS hoặc chạm không ổn, chuyển react-chessboard 5.12.4. Khoa ghi ADR-005 từ số đo.
- AC:
  - Given FEN + annotations mẫu, Then render đúng (snapshot).
  - Given viewport 360 px, When chạm 20 lần vào các ô khác nhau, Then 20/20 ghi nhận đúng ô (TC-R054-02).
  - Given kéo tốt lên hàng 8, Then hiện chọn quân và `onMoveAttempt("e7e8q")`.
  - Given mount/unmount 100 lần, Then không tăng listener/DOM node.
  - FPS khi kéo ≥ 60 desktop, ≥ 30 mobile giả lập (trace đính kèm PR).
- Cách test: Vitest + Testing Library; Playwright cho chạm/kéo.

### C3 · Bộ nạp nội dung — P1

- R-xxx: R-002, TDD §4.1, §15 · Nhánh: `feat/R-002-content-loader` · Ước lượng: 0,5 ngày · Phụ thuộc: A3
- Mô tả: `packages/lesson-engine/content` nạp level/lesson/exercise từ data/ (lúc build gom thành chunk JSON theo cấp), trả lỗi có kiểu khi thiếu id.
- AC: Given dữ liệu mẫu, When `loadLesson("l0-king-03")`, Then đủ 6 bài tập đã resolve; Given id không tồn tại, Then lỗi `ContentNotFound`, UI hiện thông báo từ locales.
- Cách test: unit test với data/examples.

### C4 · Logic chấm bài tập (3 loại) — P1

- R-xxx: R-003 · Nhánh: `feat/R-003-exercise-logic` · Ước lượng: 1 ngày · Phụ thuộc: A4, C3
- Mô tả: máy trạng thái thuần logic (`awaitingAnswer → correct | wrong → (reply) → done`) cho `click_square` (ô thuộc `correct.squares`), `move` (nước thuộc `steps[i].accepted`, máy đi `reply`; hoặc đặt quân `placePiece` vào ô thuộc `correct.squares`), `true_false` (`correct.answer`). Gợi ý bật sau `hintAfterWrongAttempts` lần sai (mặc định 2, đọc từ data); chế độ `hintsAllowed = false` cho bài kiểm tra.
- AC:
  - Given bài `move` "e4f5", When đi e4f5, Then `correct`; When đi e4e6, Then nước bất hợp lệ bị bàn cờ từ chối và **không** tính là lần sai (Lan chốt 12/12).
  - Given sai 2 lần, Then `hintAvailable = true`; Given `hintsAllowed = false`, Then không bao giờ bật.
  - Given Bài 2 câu 6 (`squares = a2…h2`), When chạm d2, Then đúng.
  - Logic chấm ≤ 5 ms/lần [ƯT] (phần UI ≤ 300 ms đo ở C5).
- Cách test: unit test dạng bảng, dữ liệu từ data/examples.

### C5 · Màn bài tập (desktop + 360 px) — P1

- R-xxx: R-003, R-054, first-playable §5.2 · Nhánh: `feat/R-003-exercise-screen` · Ước lượng: 1 ngày **+ 0,25 [ƯT]** · Phụ thuộc: C2, C4, A9
- Mô tả: theo wireframe 5.2: đề bài, BoardView, ô phản hồi ngay dưới bàn, nút "Gợi ý" (ẩn tới khi đủ lần sai), nút "Tiếp" (chỉ sáng khi đúng; sticky trên mobile), tiến độ 1..6; 2 nút cho `true_false`.
- **Thêm (v1.5.1, từ review PR #13):** `ContentSource` cho trình duyệt trong `apps/web` (hoặc lối vào không phụ thuộc Node của `lesson-engine`): dùng `import.meta.glob` của Vite trên `data/content/**`, **tải lười theo thư mục `level-*`** (mỗi cấp một chunk) — đây là phần "tải lười theo cấp" của TDD §4.1 chưa làm ở C3. Không import `node:*` vào bundle web. Ước lượng thêm **+0,25 ngày [ƯT]**, lấy từ dự phòng 24–25/12.
- AC:
  - Given viewport 360 px, Then không cuộn ngang (TC-R054-01), vùng chạm ≥ 44 px.
  - Given trả lời, Then phản hồi hiển thị ≤ 300 ms (Playwright, CPU throttle ×4).
  - Given sai 2 lần, Then nút "Gợi ý" hiện và hiện `hint`.
  - Given `pnpm --filter web build`, Then mỗi `level-*` là một chunk riêng; mở bài Cấp 0 không tải JSON của cấp khác (kiểm tab Network trong Playwright).
  - Given id bài không tồn tại, Then UI hiện chuỗi từ `content.error.*_not_found` (key đã có từ C3), không màn trắng.
- Cách test: Playwright 360×640 và 1280×800; ảnh chụp đính kèm PR.

### C6 · Luồng bài học + tiến độ khách — P1

- R-xxx: R-002, R-003, TDD §5 · Nhánh: `feat/R-002-lesson-flow` · Ước lượng: 1 ngày · Phụ thuộc: C5, C12
- Mô tả: giải thích (text + bàn minh họa) → 6 bài tập → kiểm tra cuối bài 3 câu (**không chặn tiến độ**, không gợi ý; câu sai ghi sự kiện để ôn tập sau). Tiến độ khách: sự kiện append-only trong localStorage (`progress_events`, có `schemaVersion`); dữ liệu hỏng → bỏ sự kiện lỗi, log, không crash.
- AC:
  - Given làm xong 3/6 bài tập rồi tải lại trang, Then tiếp tục ở bài tập 4.
  - Given localStorage chứa JSON hỏng, Then app chạy, tiến độ hợp lệ còn giữ.
  - Given sai cả 3 câu kiểm tra cuối bài, Then vẫn sang được bài kế tiếp.
- Cách test: unit (reducer sự kiện) + Playwright reload.

### C9 · Màn Lộ trình — P1

- R-xxx: R-001, R-004, GWT-FP-01, GWT-FP-02 · Nhánh: `feat/R-001-roadmap` · Ước lượng: 0,5 ngày · Phụ thuộc: C6
- Mô tả: 10 thẻ cấp từ data/levels (`contentStatus`, `eloRange`, `plannedLessonCount`); Cấp 0 mở, Cấp 1–9 khóa + tooltip; % hoàn thành từ tiến độ; 5×2 desktop, 1 cột mobile.
- AC:
  - GWT-FP-01: Given mở Lộ trình, Then 10 thẻ, Cấp 0 mở, 1–9 khóa, mỗi thẻ có ELO và số bài ("3/12 bài (bản thử)").
  - GWT-FP-02: Given bấm Cấp 1, Then không chuyển màn, tooltip hiện ≤ 300 ms.
- Cách test: Playwright 2 viewport.

### C10 · Bài kiểm tra rút gọn + mở khóa — P1

- R-xxx: R-004, R-002, GWT-FP-03, GWT-FP-04 · Nhánh: `feat/R-004-checkpoint` · Ước lượng: 0,5 ngày · Phụ thuộc: C6
- Mô tả: dùng lại màn bài tập với `level.checkpoints[]`: 10 câu, không gợi ý, chấm từng câu, kết quả "x/10" + danh sách câu sai; qua khi ≥ `passPercent` (từ data); `onPass: show-message` → màn chúc mừng + nút "Trận thực hành" (không mở Cấp 1). Làm lại không giới hạn.
- AC:
  - GWT-FP-03: 7/10 → không chúc mừng, làm lại ngay; 8/10 → chúc mừng ≤ 1 s, dẫn sang trận thực hành.
  - GWT-FP-04: chưa xong cả 3 bài → không vào được, hiện bài còn thiếu.
  - Given đổi `passPercent` trong JSON thành 100, Then 8/10 không qua (không hard-code 80).
- Cách test: unit + Playwright.

### C11 · Trận thực hành AI mức 1 + màn tổng kết — P1

- R-xxx: R-009, R-020, R-021, R-052, GWT-R009-01…05, GWT-R009-07 · Nhánh: `feat/R-009-practice-game` · Ước lượng: 1 ngày · Phụ thuộc: B3a, A5b-1, C6
- Mô tả: ván mới với AI mức 1 (`level.practice.aiLevelId`), không đồng hồ, `drawPolicy: casual`; nút "Đề nghị hòa" / "Xin thua"; kết thúc → màn tổng kết (Thắng/Thua/Hòa, đúng 2 nút "Chơi lại", "Về Lộ trình"); không lưu lịch sử, không rating, không đổi trạng thái mở khóa. Dọn Worker khi rời màn.
- AC:
  - GWT-R009-02: AI trả nước ≤ 2 s (log thời gian mỗi nước ra console dev để B2 dùng).
  - GWT-R009-03: tổng kết hiện ≤ 1 s, đúng 2 nút, trạng thái mở khóa không đổi.
  - GWT-R009-04: thoát giữa ván → không có trong lịch sử.
  - GWT-R009-05: lặp 3 lần / 50 nước → tự động báo hòa.
  - GWT-R009-07 (Lan, GDD §4): Given ván với AI mức 1, When người chơi bấm "Đề nghị hòa", Then AI **luôn nhận**, không điều kiện (không xét thế cờ, số nước hay lượt), trong ≤ 1 s, và hiện màn tổng kết "Ván cờ hòa.". Giá trị "luôn nhận" đọc từ cấu hình mức AI trong `data/` (không hard-code trong UI).
  - Given 20 lần vào/ra trận, Then 0 Worker còn sống; bộ nhớ tab sau 10 phút chơi trên mobile ≤ 300 MB [ƯT] (đo tay, ghi report).
- Cách test: Playwright (kịch bản lặp nước dùng FEN dựng sẵn + seed AI), đo bộ nhớ thủ công.

### C12 · Nội dung JSON 3 bài Cấp 0 — P1 (người làm: Minh quyết; đề xuất Lan)

- R-xxx: R-002, R-003, first-playable §2–3 · Nhánh: `content/R-002-level0-lessons-1-3` · Ước lượng: 1 ngày · Hạn: **11/12** · Phụ thuộc: schema v1.1 (đã có)
- Mô tả: `data/content/level-0/`: level-0 + 9 cấp `coming-soon`, 3 lesson, 18 bài tập, 9 câu kiểm tra cuối bài, 10 câu bài kiểm tra rút gọn, theo ánh xạ TDD §15.1. Bài cần kiểm nước (`move` không phải đặt quân) phải dùng FEN đủ 2 vua.
- AC: Given `python -I tools/check_schemas.py .` (và sau này `pnpm validate-content`), Then 0 lỗi; Hà kiểm tính đúng cờ vua trước khi merge.
- Cách test: CI bước schema + Hà review.

### C8 · E2E First Playable — P2

- R-xxx: R-001–R-004, R-009, TDD §14 · Nhánh: `feat/FP-e2e` · Ước lượng: 1 ngày · Phụ thuộc: C11, A8a
- Mô tả: Playwright: khách mở app → Lộ trình → Bài 1–3 (1 lần sai có gợi ý) → kiểm tra rút gọn đạt → trận thực hành (đến khi xin thua) → tổng kết → về Lộ trình; desktop + 360 px; chạy nightly + trước tag.
- AC: Given bản build, Then pass 10/10 lần liên tiếp, 0 lỗi console, cả hai viewport.
- Cách test: `pnpm e2e`; video artifact.

### R1 · Sửa phản hồi Product Owner — P2 (dự phòng 1 ngày)

- Sau buổi Product Owner chơi bản local (từ 05/01/2027, v1.5.2): Minh chuyển danh sách; Khoa tách thành thẻ ≤ 0,5 ngày, ưu tiên lỗi S1/S2 theo thang của Hà. Thay đổi cơ chế/thiết kế → qua Lan, không tự sửa.

---

## Nhóm F — Follow-up từ review PR #6 (v1.4)

Nguồn: comment APPROVE PR #6 (fc56f9d, issuecomment-7575740375), các lần CHANGES_REQUESTED b16c375 và 5d0818b. Mã nguồn tham chiếu: main **1831308**, `packages/chess-core/src/rules.ts`, `src/__tests__/rule-fixtures.ts`, `tests/fixtures/rules/*.json`. Các nhóm F không đổi cơ chế game và không thêm phạm vi. Chúng sửa độ đúng luật của mã đã merge.

### Đề xuất giai đoạn (lịch đang trễ ≈ 4–5 ngày so với bảng "Lịch đề xuất" [ƯT])

| Thẻ                                                                     | Người làm       | Ước lượng             | Giai đoạn đề xuất                                               | Ảnh hưởng cổng 12/01                                                                                                            |
| ----------------------------------------------------------------------- | --------------- | --------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| F1a · Sửa lượt đi 12 ca Điều 6.9                                        | Hà              | 0,25 ngày             | **Xong** (PR #9, main 5aaf0b1)                                  | Không                                                                                                                           |
| F4a · Sửa 3 ca "pháo đài" sai + soạn ca thế chết thật                   | Hà (Nam review) | 0,5 ngày              | **Xong** (PR #9, main 5aaf0b1)                                  | Không. Nhóm 9 vẫn ≥ 8 ca được đếm                                                                                               |
| AC mới của A5b-1 (chiếu hết thắng luật 50 nước)                         | Nam             | ≈ 0 (nằm trong A5b-1) | **P1**, cùng A5b-1                                              | **Có liên quan**: sửa độ đúng của trận thực hành C11 mà Product Owner sẽ chơi. Không đổi phạm vi, không cần Product Owner quyết |
| F3 · Chữ ký `evaluateTournamentDraw(fen, moves)` + `RuleCase` sang test | Nam             | 0,25 ngày             | **Sau cổng**, tuần đầu Production                               | Không. Chỉ đổi API nội bộ                                                                                                       |
| F2 · Chiếu hết ưu tiên trước luật 75 nước (9.6.2)                       | Nam + Hà (1 ca) | 0,25 ngày             | **Sau cổng**, ngay sau F3                                       | Không. Thể thức `fide` không dùng trong First Playable, vì C11 dùng `casual`                                                    |
| F1b · Suy ra bên hết giờ từ lượt đi                                     | Nam             | 0,25 ngày             | **Sau cổng**, trước thẻ đồng hồ server đầu tiên (R-031, TDD §7) | Không. First Playable không có đồng hồ (C11 "không đồng hồ")                                                                    |
| F4b · Phát hiện thế chết do tường Tốt khóa                              | Nam             | 1 ngày                | **Sau cổng**, trước cổng Production 26/01/2027                  | Không                                                                                                                           |

Tổng phần của Nam trước cổng: **≈ 0 ngày** cộng thời gian review F1a và F4a (≈ 0,25 ngày [ƯT]). Không thẻ F nào cần Product Owner quyết.

### F1a · Sửa trường lượt đi trong 12 ca Điều 6.9 (người làm: Hà) — Trước cổng

- R-xxx: R-021, TDD §14.1.1 nhóm 10, FIDE Điều 6.9 · Nhánh: `test/R-021-a69-side-to-move` · Ước lượng: 0,25 ngày · Phụ thuộc: không (main 1831308 đã có file)
- Mô tả: ngoài thực tế chỉ đồng hồ của bên tới lượt chạy, nên bên hết giờ luôn là bên tới lượt. Ở 12/19 ca trong `tests/fixtures/rules/article-6-9.json`, trường thứ 2 của FEN khác `flags.timeout`. Danh sách: `a69-timeout-b-opponent-rook`, `-b-opponent-bishop-only`, `-b-opponent-two-bishops-same-color`, `-w-opponent-two-bishops-opposite-color`, `-b-opponent-rook-and-pawn`, `-b-opponent-bishop-and-knight`, `-b-opponent-lone-pawn-promotable`, `-b-opponent-blocked-pawn-still-sufficient`, `-w-selfblock-pawn-vs-knight`, `-w-selfblock-pawn-vs-bishop`, `-b-selfblock-bishop-vs-bishop-opposite-color`, `a69-counter-no-selfblock-bishop-vs-bishop-same-color`. Sửa: đặt trường lượt đi bằng `flags.timeout`, trường bắt tốt qua đường thành `-`, giữ nguyên `expect`. Khoa đã kiểm sẵn bằng chess.js 1.4.0 trên main 1831308: cả 12 FEN sau khi đổi đều hợp lệ và không bên nào đang bị chiếu.
- AC:
  - Given 19 ca trong `article-6-9.json`, When so trường 2 của FEN với `flags.timeout`, Then khớp **19/19**.
  - Given suite trên nhánh, When `pnpm test`, Then **112 passed, 3 expected fail, 0 skip**, giữ nguyên như main. Nếu F4a merge trước thì theo số của F4a.
  - Given `pnpm exec prettier --check tests/fixtures`, Then sạch.
- Cách test: `pnpm test` và đoạn kiểm 19/19 ghi trong mô tả PR. Từ F1b, đoạn kiểm này thành test tự động.
- Review: Nam (chạy suite) + Khoa.

### F1b · Suy ra bên hết giờ từ lượt đi (người làm: Nam) — Sau cổng

- R-xxx: R-021, R-031, TDD §7 bước 5, FIDE Điều 6.9 · Nhánh: `feat/R-021-timeout-side-from-turn` · Ước lượng: 0,25 ngày · Phụ thuộc: F1a
- Mô tả: đổi `evaluateTimeoutResult(chess, timeoutColor)` thành `evaluateTimeoutResult(chess)`, lấy bên hết giờ bằng `chess.turn()`. Runner chuyển `flags.timeout` thành phép kiểm nhất quán: fixture có `flags.timeout` khác lượt đi thì test đỏ, nêu id. Giữ `hasMatingMaterial(chess, attacker, flagged)` như hiện tại. Thẻ phải merge **trước** mọi mã đồng hồ server, để đồng hồ không thể truyền nhầm bên.
- AC:
  - Given 19 ca nhóm 10, When `pnpm test`, Then **19/19** pass với chữ ký mới.
  - Given thêm tạm 1 ca có `flags.timeout` khác lượt đi, Then test đỏ và thông báo nêu id ca. Ghi bằng chứng vào PR rồi bỏ ca tạm.
  - Given `rg "evaluateTimeoutResult\(" packages`, Then không còn lời gọi 2 tham số.
- Cách test: `pnpm --filter chess-core test && pnpm typecheck`.

### F2 · Chiếu hết ưu tiên trước luật 75 nước — FIDE 9.6.2 (người làm: Nam; dữ liệu: Hà) — Sau cổng

- R-xxx: R-021, ADR-003 D4, TDD §14.1.1 nhóm 12 · Nhánh: `feat/R-021-75move-checkmate-precedence` · Ước lượng: 0,25 ngày (Hà 0,1 ngày [ƯT] cho ca dữ liệu) · Phụ thuộc: F3
- Mô tả: hiện `evaluateTournamentDraw` trả `automaticDraw = true` khi đồng hồ nửa nước ≥ 150, kể cả khi nước cuối chiếu hết. Theo FIDE 9.6.2, nếu nước cuối chiếu hết thì chiếu hết được ưu tiên. Sửa: khi thế cuối là chiếu hết thì `automaticDraw = false` và `canClaimDraw = false`, vì ván đã kết thúc theo Điều 5.1.1. Hà soạn lại ca `dt-75move-checkmate-takes-precedence`, ca này chưa có trong repo. Cách soạn: FEN xuất phát có trường đồng hồ nửa nước = 149 (hoặc chuỗi nước tới 149), rồi 1 nước chiếu hết không ăn quân, không đẩy Tốt. Kỳ vọng: `result` là bên chiếu hết thắng.
- AC:
  - Given `dt-75move-checkmate-takes-precedence`, đồng hồ nửa nước sau nước cuối = 150 và thế cuối chiếu hết, When chạy, Then `automaticDraw = false`, `canClaimDraw = false` và kết quả `1-0` hoặc `0-1` theo bên chiếu hết.
  - Given `dt-75move-automatic` (150 nửa nước, không chiếu hết), Then vẫn `1/2-1/2`.
  - Given `pnpm rules:count` (hoặc test coverage hiện có), Then nhóm `draw-tournament` = **13**, tổng số ca được đếm tăng đúng 1.
- Cách test: `pnpm --filter chess-core test`.

### F3 · Đổi chữ ký `evaluateTournamentDraw(fen, moves)`; `RuleCase` sang `src/__tests__` (người làm: Nam) — Sau cổng

- R-xxx: R-021, TDD §4 (chess-core không phụ thuộc định dạng test), ADR-009 · Nhánh: `feat/R-021-tournament-draw-signature` · Ước lượng: 0,25 ngày (v1.4.1, bỏ phần tsconfig) · Phụ thuộc: không. Nên làm trước F2.
- Mô tả:
  1. `evaluateTournamentDraw(fen: string, moves: readonly string[])` thay cho `(ruleCase: RuleCase)`.
  2. Chuyển `RuleCase`, `RuleGroup` và `buildChess` (hàm chỉ test dùng) sang `src/__tests__/rule-fixtures.ts`. `rules.ts` không còn import hay export kiểu của fixture.
  3. ~~`tsconfig.test.json`~~ — **đã làm trong A4** (PR #7, commit dd0e6eb; Khoa kiểm: lỗi kiểu cố ý trong `src/__tests__` làm `pnpm typecheck` đỏ). Bỏ khỏi F3.
- AC:
  - Given `rg "RuleCase" packages/chess-core/src --glob '!__tests__/**'`, Then **0** kết quả.
  - Given suite, When `pnpm test`, Then số pass/expected fail **không đổi** so với main tại thời điểm rẽ nhánh.
  - Given `dist/rules.d.ts` sau build, Then không còn `RuleCase`.
- Cách test: `pnpm -r build && pnpm typecheck && pnpm test`.

### F4a · Sửa 3 ca "pháo đài" sai và soạn ca thế chết thật (người làm: Hà; Nam review phần test) — Trước cổng

- R-xxx: R-021, TDD §14.1.1 nhóm 9, FIDE Điều 5.2.2 · Nhánh: `test/R-021-dead-position-fortress-fix` · Ước lượng: 0,5 ngày · Phụ thuộc: không
- Mô tả (Khoa phát hiện khi soạn v1.4): 3 ca trong `KNOWN_GAP_IDS` **không phải thế chết**, vì vẫn có chuỗi nước hợp lệ dẫn tới chiếu hết, nên engine trả "chưa kết thúc" là **đúng**:
  - `dp-fortress-blocked-pawns-bishop` (`7k/8/8/p7/P7/8/8/2B4K b`): Tượng c1 ô tối đi d2 rồi bắt a5, Tốt a4 phong cấp.
  - `dp-fortress-blocked-pawns-knight` (`k7/8/8/7p/7P/8/8/K4N2 b`): Mã f1 đi g3 rồi bắt h5, Tốt h4 phong cấp.
  - `dp-fortress-all-pawns-locked` (`4k3/8/8/ppp5/PPP5/8/8/4K3 b`): Tốt Đen ở hàng 5 không bảo vệ nhau, nên Vua Trắng đi tới c6 rồi bắt b5.

  Việc cần làm:
  1. Đổi 3 ca này thành **ca đối chứng** "pháo đài thực tế nhưng không phải thế chết", với `expect.status: "normal"`. Hà giữ hoặc đổi id theo quy ước nhóm 9.
  2. Soạn **≥ 3 ca thế chết thật** do tường Tốt khóa: chỉ có Vua và Tốt, mọi Tốt bị chặn, không Tốt nào bắt được quân, và Vua không bên nào qua được tường hay tới được Tốt địch. Ví dụ dạng: Tốt xen kẽ a4/a5, c4/c5, e4/e5, g4/g5, mỗi Vua một phía. Hà tự soạn, không chép từ sách (RK-01).
  3. Trong `rule-fixtures.ts`: bỏ 3 id cũ khỏi `KNOWN_GAP_IDS` và thêm id của các ca mới (engine chưa phát hiện được, chờ F4b), kèm comment ghi thẻ `F4b`.

- AC:
  - Given 3 ca cũ đã đổi kỳ vọng, When `pnpm test`, Then cả 3 **pass như ca thường**.
  - Given ≥ 3 ca mới, Then chạy bằng `it.fails` có ghi F4b, **0 skip**. Số "expected fail" = số ca mới.
  - Given nhóm `dead-position`, Then số ca được đếm (không tính KNOWN_GAP) **≥ 8** theo ngưỡng TDD §14.1.1. Hiện tại là 14 − 3 = 11; sau F4a là 14 ca được đếm.
  - Người không soạn (Nam hoặc Khoa) kiểm tay từng ca mới theo 3 điều: không Tốt nào bắt được quân, không nước Tốt nào đi được, Vua không tới được ô nào kề Tốt địch hay qua tường. Ghi kết quả vào PR.
- Cách test: `pnpm test`, kèm kiểm tay ghi trong PR.
- Đính chính: Khoa đã chấp nhận 3 ca này là "known gap" ở review b16c375 và fc56f9d. Nhận định đó sai, F4a sửa lại. Không ảnh hưởng mã đã merge.

### F4b · Phát hiện thế chết do tường Tốt khóa — R-021-FOLLOWUP-fortress-detection (người làm: Nam) — Sau cổng

- R-xxx: R-021, FIDE Điều 5.2.2, TDD §14.1.1 nhóm 9 · Nhánh: `feat/R-021-fortress-detection` · Ước lượng: 1 ngày · Phụ thuộc: F4a
- Mô tả: thêm `isDeadPosition` cho đúng **một lớp hẹp**: chỉ có Vua và Tốt, mọi Tốt không đi được (bị chặn thẳng), không Tốt nào bắt chéo được, và tập ô Vua mỗi bên đi tới được không chạm ô nào cho phép bắt Tốt địch hay mở tường. Tập ô đó tính bằng BFS trên bàn 8×8 với Tốt cố định, coi ô bị Tốt địch kiểm soát là cấm. Có bất kỳ quân nào khác ngoài Vua và Tốt thì trả `false`. **Nguyên tắc an toàn**: chỉ được trả `true` khi chắc chắn. Kết luận sai "thế chết" sẽ kết thúc ván sai, nặng hơn bỏ sót. Không dùng thư viện GPL (TDD §13.1). Muốn dùng công cụ ngoài thì Khoa duyệt giấy phép trước. Gọi từ `computeStatus` sau `isInsufficientMaterial`. Chi phí: BFS ≤ 64 ô × 2 bên, chỉ chạy khi bàn chỉ có Vua và Tốt.
- AC:
  - Given các ca thế chết thật từ F4a, When `pnpm test`, Then pass. `KNOWN_GAP_IDS` **rỗng**, 0 expected fail.
  - Given 3 ca đối chứng của F4a và toàn bộ nhóm 8 chiếu bí, 7 hết nước, 10 Điều 6.9, Then **không ca nào** bị kết luận thế chết sai.
  - Given perft CPW, Then số node không đổi và thời gian `pnpm perft` tăng ≤ 5 % (so với main, cùng máy, ghi vào `reports/`).
- Cách test: `pnpm --filter chess-core test && pnpm perft`.

---

## Câu hỏi mở (qua Minh — không chặn bắt đầu P1)

1. C12: ai nhập nội dung JSON (đề xuất Lan, hạn 11/12)? Nội dung 9 câu kiểm tra cuối bài và 10 câu bài kiểm tra rút gọn cần được soạn cụ thể.
2. ~~C4: nước đi bất hợp lệ có tính là một lần sai không?~~ **Đã chốt (Lan, 12/12): không** — bàn cờ từ chối, không trừ lượt.
3. Phát hiện ở nội dung (TDD §15.1): Bài 3 thiếu Vua Đen trong FEN; Bài 3 câu 4 Vua Trắng đang bị chiếu — cần Lan/Hà xem.
4. Hà chạy B2 trên máy tham chiếu được không (để Nam chỉ làm trang bench)?
5. Hà có đủ ≈ 2 ngày cho H1 song song với việc test hiện tại không? Nếu không: phần thiếu của nhóm 3/7/8 quay về Nam, A5c dời sang Production (phương án 2).
