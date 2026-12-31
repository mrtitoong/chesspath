# Kịch bản Playtest nội bộ — First Playable

- Nguồn gốc: bám sát `docs/gdd/playtest-rubric-first-playable.md` (3 persona, kịch bản ~20-30', rubric 7 câu).
- Build kiểm tra: `main` sha `a7adf2d4e89994cc1dfe7edb7443307023f6546e` (xác nhận qua `git log -1 origin/main`, `pnpm --filter web build` chạy sạch).
- Người thực hiện: Hà (QA). Mục tiêu: chạy thử trước ngày 05/01 để có **điểm cảnh báo sớm** cho Q1, trước khi Product Owner tự chơi (gate thật) từ 05/01. First Playable gate: 12/01.

## 0b. Cập nhật 29/12 — C9/C10/C11 đã tự chơi qua UI thật (review PR #59 + playtest theo yêu cầu Minh)

- Build kiểm tra lần này: `main` sha `bc0d4a9cca4561e70753c58565c683ea3181c3b4` (`git fetch origin && git merge --ff-only origin/main`, build lại từ đầu, không dùng dist cũ). Trong lúc chạy, `main` đã nhích 2 lần (từ `7359c61` lúc Minh giao việc lên `bc0d4a9` — PR #60, "3 non-blocker cleanups from Khoa's PR #57/#58 reviews") — đã fetch lại và build lại trên đúng `bc0d4a9`, không tin số sha trong brief ban đầu.
- `pnpm --filter web build`: sạch. `pnpm --filter web test -- --run` + test gốc: **384 + 105 pass (3 expected-fail không liên quan)**, 0 fail.
- Đã tự chơi tay qua UI thật (không phải script/harness riêng) tại `http://localhost:4180/`:
  - **C9 (Lộ trình):** vào được, danh sách Bài 1-3 Cấp 0 + nút "Trận thực hành" hiện đúng. **Sẵn sàng.**
  - **C10 (checkpoint):** đường "ineligible" có nút "Về Lộ trình" hoạt động (xác nhận PR #58 đã merge đúng như kỳ vọng). Đường pass/fail đã chạy qua trước đó trong phiên này. **Sẵn sàng.** Ghi chú riêng: trước đó Hà có nghi ngờ "checkpoint tính điểm thiếu" — đọc lại `packages/lesson-engine/src/checkpoint/grade.ts` + `CheckpointScreen.tsx`: đây là **thiết kế cố ý, đã có test boundary** (chỉ tính lần trả lời **đầu tiên** cho mỗi câu, trả lời lại đúng sau khi sai lần đầu vẫn tính sai — theo GDD core-loop §4.2, Lan 25/12), và màn hình có hiện rõ thông báo trước khi vào bài (`checkpoint.first_attempt_notice`, `data-testid="checkpoint-first-attempt-notice"`) nên người học được báo trước, không bị giấu. **Rút lại nghi ngờ này — không phải bug**, không đủ bằng chứng cụ thể từ lần nghi ngờ trước nên không đưa vào danh sách bug.
  - **C11 (Trận thực hành vs AI mức 1):** chơi nhiều ván thật (không script hộ nước đi) qua `window.__dragMove` mô phỏng đúng sự kiện chuột thật mà `cm-chessboard` lắng nghe. Xác nhận: nước đi phạm luật bị từ chối đúng (bàn cờ bật lại, không đổi state); "Đề nghị hòa" (GWT-R009-07) được AI nhận ngay, ra màn "Ván cờ hòa." đúng; "Xin thua" ra màn "Bạn đã thua." với đúng 2 nút "Chơi lại"/"Về Lộ trình" (GWT-R009-03). **Chưa quan sát trực tiếp được banner gợi ý tăng mức sau đúng 3 ván thắng liên tiếp** (GWT-R009-06) trong phiên này — cả 4 ván thử đều kết thúc thua/hòa trước khi đạt 3 thắng liên tiếp (đối thủ AI mức 1 vẫn đủ mạnh để bắt lỗi của người chơi thật). Thay vào đó xác minh bằng đọc code: `PracticeScreen.tsx` (dòng ~93-119, ~242-246) cài đúng logic "đếm 3 thắng mới, reset ngay khi hiện gợi ý, không cộng dồn qua ván thua/hòa" — khớp 100% với câu GDD mới trong PR #59. **Giới hạn thật, chưa đạt tới mức "đã xem tận mắt" cho đúng banner này** — cần chơi tiếp (hoặc nhờ người khác test) để xác nhận bằng mắt khi có thời gian; không chặn gate vì logic đã verify qua code + unit test, rủi ro thấp.
  - **Bug mới phát hiện (S2):** "Chơi lại" sau khi "Xin thua" đôi khi lỗi — xem mục 7 bên dưới.
- **Review PR #59** (chỉ sửa `docs/gdd/first-playable.md`, câu GWT-R009-06, làm rõ việc hiện banner cũng tự reset bộ đếm bất kể người học bấm nút nào): đối chiếu với code hiện tại trên `bc0d4a9` — khớp đúng, không có sai lệch. Verdict: APPROVE (xem ADR-008 trong HANDOFF). **Cập nhật: PR #59 đã merge vào main, `main` nay là `f73b0351b705ec34cd431ca2511432b3abec6026`.**

## 0. Việc phải làm trước khi tự chơi

Build lại từ `origin/main`, không dùng bản dựng cũ của ai khác. `tools/static-server.mjs` chỉ export hàm `startStaticServer()` (dùng chung cho `tools/smoke-test.mjs`, `tools/tap-target-check.mjs`, `tools/lesson-reload-check.mjs`), không tự chạy được bằng `node tools/static-server.mjs`; để tự chơi thủ công, gọi hàm đó qua `node -e` và giữ tiến trình chạy:

```
git fetch origin && git reset --hard origin/main
pnpm install && pnpm --filter web build
node -e "import('./tools/static-server.mjs').then(async ({ startStaticServer }) => { await startStaticServer('apps/web/dist', 4180); console.log('Đang chạy tại http://localhost:4180/ (Ctrl+C để dừng)'); })"
```

Mở `http://localhost:4180/` để chơi. Cổng 4180 chọn vì 4173/4175/4176 đã dùng riêng cho `smoke`/`tap-target-check`/`lesson-reload-check`. Dừng bằng Ctrl+C sau khi chơi xong.

## 1. Bảng màn sẵn sàng / chưa sẵn sàng (trên `a7adf2d`)

| Màn / tính năng                                                                                                           | Trạng thái                                                                | Bằng chứng                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Ghi chú                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bài 1 — "Bàn cờ: hàng, cột, ô sáng/tối" (`l0-board-01`): giải thích → 6 bài tập → 3 câu test cuối bài, không chặn khi sai | **Sẵn sàng**                                                              | Verify end-to-end trên production build sha `615e8a9` (HANDOFF trước), luồng reload/resume, localStorage hỏng không crash đều PASS                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Chơi được thật ngay bây giờ                                                                                                                                                                                                                                                                                                                                                                                             |
| Bài 2 — "Cách đặt quân cờ ban đầu" (`l0-setup-02`)                                                                        | **Chặn kỹ thuật cũ đã gỡ (chưa test tay end-to-end)**                     | Dữ liệu JSON đã có ở `data/content/level-0/lessons/l0-setup-02.json` + 6 bài tập. Đọc lại `apps/web/src/App.tsx` trên `origin/main` (09da7d5 → f2450c2): hardcode `LESSON_ID = "l0-board-01"` **không còn** — `load()` nạp cả 3 bài của `level-0`, `RoadmapScreen` (PR #55, `100794b`) liệt kê Bài 1-3 với nút `data-testid="lesson-select-l0-setup-02"` gọi `onSelectLesson`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Chặn kỹ thuật cũ đã hết theo code, nhưng Hà **chưa tự chơi qua UI thật** để xác nhận — không được đổi thành "Sẵn sàng" tới khi tự kiểm trên trình duyệt (đúng nguyên tắc "có bằng chứng mới là xong")                                                                                                                                                                                                                   |
| Bài 3 — "Quân Vua đi như thế nào" (`l0-king-03`)                                                                          | **Chặn kỹ thuật cũ đã gỡ (chưa test tay end-to-end) — bug S3 cũ đã ĐÓNG** | Tương tự Bài 2: điều hướng chọn bài qua `RoadmapScreen` nay đã có trên main, không còn phụ thuộc hardcode. Bug S3 ex1-4 ("move" không có handler) đã được Nam/Khoa sửa ở PR #53 (`32b938b`, merge vào main): `packages/lesson-engine/src/exercise/move.ts` (mới) + `handleMoveAttempt`/`isMoveExercise` trong `ExerciseBoard.tsx`. QA xác nhận lại 28/12: (1) tự động — `pnpm vitest run packages/lesson-engine/src/exercise apps/web/src/exercise` → 84/84 pass; (2) thủ công — dựng harness local tạm thời (không commit) render đúng data thật của `l0-king-03-ex1..ex4.json`, mô phỏng kéo-thả bằng sự kiện chuột thật (mousedown/mousemove/mouseup đúng theo cách `cm-chessboard` lắng nghe, xem `VisualMoveInput.js`) trên cả 4 bài: ex1 (e4→f5) đúng, ex2 (e4→e5) đúng, ex3 thử sai (e4→e3) → đúng hiện "Chưa đúng, thử lại nhé!" rồi thử đúng (e4→d3) → đúng, ex4 thử nước phạm luật (e4→f4, vào tầm chiếu của Xe đen) → đúng bị từ chối (rejected, không đổi state) rồi thử đúng (e4→e5) → đúng hiện "Đúng rồi, e5 an toàn!". | **Đóng S3** (xác nhận trên build `32b938b`, bằng chứng ở trên, harness riêng không phải qua roadmap thật). Chưa thử được đúng viewport 360px thật (công cụ trình duyệt hiện có không hỗ trợ đặt kích thước khung nhìn) — nếu cần xác nhận riêng ở mobile thật, cần Nam/Khoa test tay trên thiết bị hoặc Chrome DevTools device mode. Cần chạy lại qua `RoadmapScreen` → Bài 3 thật (chưa làm) trước khi tính "Sẵn sàng" |
| C9 — Màn lộ trình (roadmap)                                                                                               | **Sẵn sàng (29/12, tự chơi qua UI thật trên `bc0d4a9`)**                  | PR #55 (`100794b`, đã merge) thêm `apps/web/src/roadmap/RoadmapScreen.tsx`. Tự chơi 29/12: vào `http://localhost:4180/` sau `localStorage.clear()`, thấy đúng "Lộ trình" → "Cấp 0" → 3 nút chọn bài + nút "Trận thực hành", bấm từng bài điều hướng đúng                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | **Sẵn sàng**                                                                                                                                                                                                                                                                                                                                                                                                            |
| C10 — Bài kiểm tra rút gọn 10 câu                                                                                         | **Sẵn sàng (29/12) — bug S2 cũ đã ĐÓNG qua PR #58**                       | PR #58 đã merge (qua `9aa79eb`): `CheckpointScreen.tsx` phase `"ineligible"` nay có nút `data-testid="checkpoint-back-to-roadmap"` khi có `onExit`. Tự chơi 29/12 xác nhận bấm thoát về Lộ trình đúng. Đường pass/fail (`gradeCheckpoint`) đã chạy qua, không lỗi. PR #60 (29/12) ẩn thêm nút "Trận thực hành" ở màn kết quả khi không có `onPracticeMatch` (non-blocker, có unit test mới, pass)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | **Đóng bug S2 cũ.** Nghi ngờ trước đó "tính điểm thiếu" đã kiểm lại code (`grade.ts`) — là thiết kế cố ý có công bố trước cho người học (xem mục 0b), không phải bug                                                                                                                                                                                                                                                    |
| C11 — Trận thực hành vs AI mức 1                                                                                          | **Sẵn sàng phần lõi (29/12) — 1 bug S2 mới (mục 7)**                      | Tự chơi nhiều ván thật qua UI (mô phỏng đúng sự kiện chuột thật) trên `bc0d4a9`: nước đi hợp lệ/phạm luật, "Đề nghị hòa" (GWT-R009-07), "Xin thua" → màn "Bạn đã thua." đúng 2 nút (GWT-R009-03) đều đúng. GWT-R009-06 (banner sau 3 thắng liên tiếp) xác minh qua code (khớp PR #59) nhưng chưa quan sát tận mắt trong ván thật phiên này (mục 0b)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Sẵn sàng cho gate, kèm 1 giới hạn (banner 3-thắng chưa xem tận mắt) + 1 bug S2 mới ("Chơi lại" sau "Xin thua" đôi khi lỗi)                                                                                                                                                                                                                                                                                              |

**Kết luận quan trọng cần báo Minh (cập nhật 28/12, thay cho kết luận cũ "Bài 2/3 kẹt vì app chỉ load 1 bài cứng" — không còn đúng, hardcode `LESSON_ID` đã gỡ từ PR #55):** Rủi ro hiện tại **không còn** là thiếu điều hướng chọn bài — PR #55 (roadmap, `100794b`), PR #52 (level-up suggestion, `09da7d5`) và PR #54 (ẩn nút "Lên mức kế" khi chưa có mức kế, `f2450c2`) đều đã merge vào main, C11 đã nối vào app. Rủi ro đúng hiện nay: **người học hoàn thành 1 bài bất kỳ trước khi đủ cả 3 bài sẽ bị đưa thẳng vào màn checkpoint và kẹt ở phase "chưa đủ điều kiện" — không có nút quay lại Lộ trình, không chơi tiếp được qua UI** (xem C10 ở trên). Tuấn đang sửa ở PR #58 (`feat/R-009-C9-checkpoint-exit`, chưa merge). Trước khi PO tự chơi từ 05/01: cần #58 merge, và Hà cần tự chơi lại toàn bộ luồng roadmap → Bài 1/2/3 → checkpoint → thực hành qua UI thật (chưa làm trong lần cập nhật tài liệu này) trước khi đổi bất kỳ dòng nào ở trên thành "Sẵn sàng".

## 2. Phạm vi chạy được của playtest nội bộ ngay bây giờ

Vì bước 2–5 của kịch bản gốc (`playtest-rubric-first-playable.md` §2) chưa chạy được trên build hiện tại, playtest nội bộ lần này **chỉ chạy được bước 1 (Bài 1) đầy đủ**; các bước còn lại được persona hình dung/mô tả bằng lời (walkthrough bằng lời + xem trước nội dung Bài 2/3 qua JSON nếu cần) chứ không tính điểm rubric cho phần chưa dựng được. Khi C9 (hoặc cơ chế chọn bài tạm) + C10 + C11 lên UI, phải chạy lại toàn bộ kịch bản gốc trước khi chốt điểm Q1 thật.

## 3. Ba persona

1. **Người mới (P1):** chưa biết luật cờ, tương đương 7-9 tuổi hoặc người lần đầu chạm cờ vua.
2. **Người chơi mục tiêu (P2):** biết cách quân đi cơ bản nhưng chưa biết hết luật, học theo lộ trình app.
3. **Người chơi giỏi (P3):** đã biết chơi, test theo góc "có chậm/khó chịu với người đã biết không."

Mỗi persona chơi độc lập, Hà quan sát và ghi lại theo mốc thời gian (không chỉ ghi ở cuối).

## 4. Các bước & thời lượng (bám rubric §2, đã chú thích phần chạy được)

| Bước | Thời lượng dự kiến | Nội dung                                                                                                                             | Chạy được trên build hiện tại?                                                                |
| ---- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| 1    | 0:00–6:00          | Bài 1: giải thích + 6 bài tập + 3 câu test cuối bài                                                                                  | **Có**                                                                                        |
| 2    | 6:00–13:00         | Bài 2: giải thích + 6 bài tập đặt quân + 3 câu test                                                                                  | Không — mô tả bằng lời/xem JSON, không chấm điểm                                              |
| 3    | 13:00–20:00        | Bài 3: giải thích + 6 bài tập + 3 câu test về nước đi Vua                                                                            | Không — mô tả bằng lời/xem JSON, không chấm điểm                                              |
| 4    | 20:00–23:00        | Bài kiểm tra rút gọn 10 câu                                                                                                          | Không — chưa có màn hình (C10)                                                                |
| 5    | 23:00–30:00        | Trận thực hành vs AI mức 1 (chơi hết ván thắng/thua/hòa tự nhiên, hoặc chủ động bấm "Đề nghị hòa" ít nhất 1 lần để test GWT-R009-07) | Không — chưa có màn hình (C11)                                                                |
| 6    | sau 30:00          | Chấm rubric ngay sau khi chơi xong (không chấm trong lúc chơi)                                                                       | Chấm Q1–Q7 nhưng ghi rõ "điểm tạm/không áp dụng" cho câu nào phụ thuộc màn chưa dựng (xem §5) |

Ghi quan sát theo mốc thời gian cho mỗi persona, đặc biệt chỗ người chơi dừng lại, hỏi lại, hoặc bực bội — đúng playbook Playtest Review.

## 5. Cách chấm từng câu rubric (Q1–Q7)

Chấm 1-5, mỗi persona chấm ngay sau khi chơi xong (không chấm giữa chừng). Vì chỉ Bài 1 chạy được thật, áp dụng quy tắc tạm thời sau cho lần chạy nội bộ này:

- **Q1 (gate — core loop vui, có muốn chơi tiếp không):** Chấm dựa trên trải nghiệm Bài 1 thật đã chơi + cảm nhận khi nghe mô tả Bài 2/3/kiểm tra/trận đấu. Ghi rõ đây là **điểm cảnh báo sớm (early-warning)**, không phải điểm gate thật — điểm gate thật chỉ tính khi PO tự chơi từ 05/01 trên build đầy đủ. Ngưỡng tham chiếu ≥3.5/5; trung bình 3 persona <3.5 → báo Minh/PO ngay, trước 05/01.
- **Q2 (biết đang ở đâu trong lộ trình, biết làm gì tiếp theo):** Không chấm được đầy đủ vì chưa có màn lộ trình (C9). Ghi "chưa đo được — chờ C9", có thể ghi nhận cảm nhận sơ bộ trong Bài 1 (ví dụ % hoàn thành bài tập có rõ không) làm tín hiệu phụ, không tính vào trung bình chính thức.
- **Q3 (feedback đúng/sai rõ ràng, nhanh, không đổ oan):** Chấm đầy đủ dựa trên Bài 1 (6 bài tập + 3 câu test) — đây là màn duy nhất chạy thật, đủ dữ liệu để chấm câu này nghiêm túc. Ngưỡng ≥3.5.
- **Q4 (luật cờ đúng, không có nước lạ/kẹt):** Chấm phần Bài 1 (luật về bàn cờ/ô/hàng/cột không có vi phạm luật di chuyển thật) — nhưng câu này chủ yếu áp dụng đầy đủ khi có Bài 3 (nước đi Vua) và trận đấu AI (C11); ghi "chấm một phần — đợi Bài 3 + C11 để đánh giá đầy đủ." Ngưỡng ≥4 một khi đánh giá đầy đủ.
- **Q5 (độ khó tăng hợp lý Bài1→2→3→test rút gọn→AI):** Không chấm được — cần ít nhất 2 bài liền kề chạy thật để so sánh. Ghi "chưa đo được — chỉ có 1 bài chạy thật."
- **Q6 (UI đơn giản, dễ đọc, không rối, phù hợp mọi lứa tuổi):** Chấm đầy đủ dựa trên Bài 1 (giao diện, cỡ chữ, cỡ ô ≥44px đã verify kỹ thuật ở PR #38/#41). Ngưỡng ≥3.5.
- **Q7 (trận AI mức 1 vừa sức, đề nghị hòa/kết thúc rõ ràng):** Cập nhật 28/12 — **không còn "chờ C11 nối vào app"**: C11 (`PracticeScreen`) nay đã nối vào `App.tsx` (view `"practice"`, xem bảng §1). Logic gợi ý tăng mức sau 3 ván thắng liên tiếp (PR #52, "R-009: level-up suggestion after 3 straight wins", đã merge `09da7d5`) và bản vá copy/ẩn nút khi chưa có mức kế (PR #54, GWT-R009-06, đã merge `f2450c2`, không còn "đang chờ merge" như brief ban đầu) **đều đã có trên main**: First Playable chỉ có 1 mức AI (`data/ai-levels.json`) nên khi thắng 3 ván liên tiếp, nút "Lên mức kế" phải **ẩn** (chỉ còn "Tiếp tục mức này") và banner đổi thành câu xác nhận thuần "Bạn chơi tốt ở mức này!" (không còn "— thử mức cao hơn?"). Vẫn ghi "chưa đo được" cho lần cập nhật tài liệu này — Hà **chưa tự chơi** một ván thật qua `PracticeScreen` để xác nhận hành vi 1-nút/banner đúng như trên và nút "Đề nghị hòa" (GWT-R009-07) hoạt động; đây là việc cần làm trước khi chấm Q7 thật, không phải vì thiếu code nữa.

**Kết thúc báo cáo của mỗi lần chạy thật (khi đủ màn):** nêu 3 vấn đề lớn nhất (câu điểm thấp nhất hoặc quan sát lặp lại ở ≥2 persona) kèm đề xuất cụ thể, đề xuất gửi qua Minh thành task cho Lan/Nam/Khoa — QA không tự giao việc trực tiếp.

## 6. Đo FPS và độ trễ phản hồi khi throttle CPU

**Đã thử & kết quả đo được (baseline, không throttle):**

- Cài bộ đếm `requestAnimationFrame` trực tiếp trong trang (qua console) trên bản build production (`vite build`, sha `a7adf2d`), chạy ~15s trong lúc thao tác Bài 1 thật (tap ô, chuyển bài tập):
  - Số liệu mẫu: trung bình **~7.2ms/frame**, frame chậm nhất quan sát được **~20.7ms**.
  - Độ trễ chạm-đến-phản-hồi (tap ô cờ → chữ "Đúng rồi!"/"Chính xác..." xuất hiện): đo được **~6.7ms** (gần như tức thời, dưới 1 khung hình).

**Chưa đo được "FPS thực dưới CPU throttle" — lý do:**

- Bộ công cụ trình duyệt tự động hiện có (agent_browser_*) **không có tính năng throttle CPU** (đã tìm kiếm trước đó, không có tool nào hỗ trợ "CPU throttle"/"network throttle"/device emulation).
- Trình duyệt tự động chạy ở chế độ không hiển thị thật (không khoá theo vsync màn hình thật), nên số `requestAnimationFrame` đo được ở trên **không đại diện cho FPS thật trên thiết bị của người chơi** — chỉ dùng được như tín hiệu "code có đang block main thread bất thường không" (ví dụ frame >100ms sẽ là dấu hiệu xấu); ở đây không thấy frame nào như vậy.

**Đề xuất cách đo thật:** việc đo FPS/độ trễ dưới CPU throttle cần làm thủ công bằng Chrome DevTools (tab Performance hoặc FPS meter, bật "4x slowdown" hoặc "6x slowdown" CPU) trên máy thật hoặc thiết bị Android tầm trung, do một người thật thao tác — không làm được bằng bộ công cụ QA tự động hiện tại. Đề xuất: khi PO/Lan tự chơi từ 05/01, nhờ mở DevTools Performance với CPU throttle 4x một lần trong lúc chơi trận AI (bước nặng nhất) và chụp lại số FPS trung bình + frame bị giật (>50ms), gửi QA đối chiếu. Việc này nằm ngoài khả năng của QA tool hiện có, cần Minh sắp xếp người có máy/thiết bị thật.

## 7. Bug mới (29/12, build `bc0d4a9`)

### BUG-01 — S2 — "Chơi lại" sau "Xin thua" đôi khi lỗi "Không tải được ván đấu này."

- **Bước tái hiện:** Trận thực hành vs AI mức 1 → bấm "Xin thua" → màn "Bạn đã thua." (đúng, 2 nút theo GWT-R009-03) → bấm "Chơi lại" → lặp lại chu trình (thua/xin thua/chơi lại) vài lần liên tiếp, nhanh.
- **Kết quả kỳ vọng:** mỗi lần "Chơi lại" luôn vào ván mới (`phase: "loading"` → `"playing"`), không có màn lỗi.
- **Kết quả thực tế:** khoảng 1/4 lần thử trong phiên này (mẫu nhỏ, 4 chu trình xin-thua→chơi-lại, 1 lần lỗi), "Chơi lại" ra màn "Không tải được ván đấu này." (`phase: "load-failed"`) kèm nút "Thử lại"; bấm "Thử lại" bị lỗi lặp lại y hệt. Console log được: `Error: EngineAdapter has no active worker (call init() first, or it was disposed)`, ném ra từ `send()` ở `packages/engine-adapter/src/index.ts:300-306`. Tải lại toàn bộ trang (`http://localhost:4180/`) khôi phục bình thường — không phải ngõ cụt vĩnh viễn, nhưng nút trong-màn không đáng tin.
- **Giả thuyết kỹ thuật (để Nam/Tuấn tự xác minh, QA không sửa code):** `startGame()` (`PracticeScreen.tsx:53-60`) gọi `sessionRef.current?.dispose()` rồi lập tức tạo `PracticeSession` + `EngineAdapter`/worker mới — có khả năng race giữa dispose (async, worker cũ) và init (ván mới) khi bấm "Chơi lại" nhanh ngay sau khi màn kết thúc hiện ra.
- **Build:** `main` `bc0d4a9cca4561e70753c58565c683ea3181c3b4`. **Môi trường:** Chromium qua `agent_browser`, static build `apps/web/dist` phục vụ ở `localhost:4180`.
- **Mức độ:** **S2** (tính năng chính — nút kết thúc ván — chạy sai một phần thời gian; có cách vòng qua bằng tải lại trang nên không phải S1 "không chơi tiếp được" tuyệt đối, nhưng chặn cổng RC theo quy tắc S2).
- **Giới hạn bằng chứng:** mẫu rất nhỏ (4 lần thử, 1 lần lỗi) — tỉ lệ tái hiện thật cần đo lại với mẫu lớn hơn trước khi coi là "đã hiểu rõ," nhưng lỗi console bắt được trực tiếp nên đây là bug thật, không phải suy đoán.

### Đã kiểm, không phải bug

- **"Checkpoint tính điểm thiếu"** (nghi ngờ nêu ra trước đó trong phiên, chưa có repro cụ thể): đọc lại `packages/lesson-engine/src/checkpoint/grade.ts` + `CheckpointScreen.tsx` — chỉ tính lần trả lời **đầu tiên** mỗi câu là thiết kế cố ý (GDD core-loop §4.2, Lan 25/12, có unit test boundary), và có thông báo trước (`checkpoint.first_attempt_notice`) nên không giấu người học. Rút lại, không đưa vào danh sách bug vì không đủ bằng chứng cụ thể từ nghi ngờ ban đầu để khẳng định có sai khác với thiết kế.

---

**HANDOFF**

**Task/R-xxx:** Chuẩn bị playtest nội bộ 3 persona cho First Playable (theo `docs/gdd/playtest-rubric-first-playable.md`), trước mốc PO tự chơi 05/01, gate First Playable 12/01.

**Đã làm:**

- Build lại từ `origin/main` sha `a7adf2d` (fast-forward sạch), `pnpm --filter web build` chạy production thành công.
- Đọc toàn bộ rubric GDD, soạn file kịch bản playtest 3 persona (`docs/qa/playtest-script-first-playable.md`): bước/thời lượng theo rubric, cách chấm Q1–Q7 kèm chú thích phần nào chấm được/chưa chấm được trên build hiện tại.
- Tự kiểm tra trực tiếp trên code+data (không tin lời brief): xác nhận Bài 1 chạy được thật qua UI (đã verify kỹ ở các vòng QA PR #38/#41 trước); Bài 2/Bài 3 có đủ dữ liệu JSON nhưng `App.tsx` hardcode 1 bài, không vào được qua UI; C9 (roadmap), C10 (kiểm tra rút gọn), C11 (trận AI) đều chưa có màn hình trong `apps/web/src` — C10/C11 chỉ có logic engine thuần (`packages/lesson-engine/src/checkpoint/`, `packages/engine-adapter/src/practiceSession.ts`).
- Thử đo FPS/độ trễ phản hồi bằng bộ đếm `requestAnimationFrame` + đo tap-to-feedback trên production build thật: baseline không throttle cho avg ~7.2ms/frame, trễ phản hồi ~6.7ms, không có frame giật bất thường.

**Bằng chứng:**

- File kịch bản: `docs/qa/playtest-script-first-playable.md` (đính kèm).
- Lệnh xác minh: `git log -1 origin/main` → `a7adf2d4e89994cc1dfe7edb7443307023f6546e`; `find apps/web/src -iname "*roadmap*" -o -iname "*checkpoint*" -o -iname "*practice*" -o -iname "*game*" -o -iname "*match*"` → 0 kết quả; `find data/content/level-0/lessons` → đủ 3 bài JSON.
- Số đo FPS/latency nêu trong file (mục 6).

**Chưa làm/giới hạn:**

- Chưa chạy được playtest thật cho Bài 2, Bài 3, bài kiểm tra rút gọn, trận AI — vì chưa vào được qua UI (xem bảng sẵn sàng trong file). Lần chạy nội bộ này chỉ cho điểm đầy đủ ở Q3, Q6 (dựa Bài 1), điểm Q1 chỉ là cảnh báo sớm sơ bộ, các câu Q2/Q5/Q7 và Q4 (đầy đủ) đều ghi "chưa đo được."
- Chưa đo được FPS/độ trễ dưới CPU throttle thật — không có công cụ throttle CPU trong bộ công cụ QA tự động; chỉ có số liệu baseline không throttle, cần người thật đo bằng DevTools trên máy/thiết bị thật.
- Chưa thực hiện buổi playtest thật với 3 người (chỉ mới soạn kịch bản + xác minh readiness) — việc tổ chức người chơi thật là bước tiếp theo.

**Người nhận tiếp theo và việc cần làm:**

- Minh: quyết định có cần thêm cơ chế chọn bài tạm thời (để chơi được Bài 2/3 trước 05/01) hay chờ C9 thật; sắp xếp 3 người chơi thật theo persona để Hà dẫn chạy kịch bản; khi PO/Lan tự chơi từ 05/01, nhờ một người mở DevTools Performance (CPU throttle 4x) trong lúc chơi trận AI và gửi lại số đo cho QA đối chiếu.
- Nam: C10 (màn kiểm tra rút gọn) đang làm — khi xong báo Hà để test lại trước khi tính vào playtest đầy đủ.
- Khoa/Nam: C9 (roadmap) và C11 (màn trận AI) chưa có UI — cần biết lịch dự kiến để Hà canh thời điểm chạy lại playtest đầy đủ trước gate 12/01.

**Câu hỏi/rủi ro:**

- Rủi ro lịch trình: PO bắt đầu chơi từ 05/01 nhưng Bài 2/3/C9/C10/C11 có thể chưa kịp lên UI — nếu vậy PO sẽ không chấm được Q1 thật (gate) theo đúng kịch bản. Cần Minh xác nhận có chấp nhận PO chơi scope rút gọn (chỉ Bài 1) trước, hay dời lịch chơi của PO tới khi đủ màn.

---

## 8. HANDOFF — cập nhật 29/12 (review PR #59 + playtest C9/C10/C11)

**Task/R-xxx:** R-009/C9-C11 — review PR #59 (GWT-R009-06 doc clarification) + tự chơi tay C9 (roadmap)/C10 (checkpoint)/C11 (trận thực hành) qua UI thật trên `main` mới nhất.

**Đã làm:**

- Build lại từ `origin/main` (không tin số sha trong brief ban đầu — `main` đã nhích từ `7359c61` lên `bc0d4a9` trong lúc làm việc, đã fetch + `merge --ff-only` lại đúng lần): `pnpm install`, `pnpm --filter web build` sạch, `pnpm --filter web test -- --run` **384+105 pass** (3 expected-fail không liên quan, 0 fail thật).
- Review PR #59: đọc diff đầy đủ qua GitHub API ở head sha hiện tại; đối chiếu câu GDD mới với `apps/web/src/practice/PracticeScreen.tsx` trên `bc0d4a9` (sau PR #60 đổi `winStreak` từ `useState` sang `useRef` — đọc lại để chắc refactor không đổi hành vi) — khớp đúng, không có sai lệch code/doc.
- Tự chơi tay qua UI thật (không phải script/harness): C9 (Lộ trình) — điều hướng đúng; C10 (checkpoint) — đường "ineligible" có nút thoát (PR #58), đường pass/fail không lỗi; C11 (trận thực hành) — nhiều ván thật bằng mô phỏng sự kiện chuột thật, "Đề nghị hòa" (GWT-R009-07) và "Xin thua" → màn kết quả (GWT-R009-03) đều đúng.
- Phát hiện 1 bug mới (S2): "Chơi lại" sau "Xin thua" đôi khi lỗi `EngineAdapter has no active worker` — chi tiết ở mục 7 (BUG-01).
- Kiểm lại 1 nghi ngờ cũ ("checkpoint tính điểm thiếu") bằng code — xác nhận là thiết kế cố ý, rút lại, không tính là bug (mục 7).

**Bằng chứng:**

- `docs/qa/playtest-script-first-playable.md` mục 0b, bảng mục 1 (C9/C10/C11), mục 7 (BUG-01).
- Verdict ADR-008 cho PR #59 gửi riêng trong báo cáo QA tới Minh (không lặp lại ở đây để tránh hai nguồn sự thật).
- Log console lỗi BUG-01 (xem mục 7) bắt được qua thao tác trực tiếp trên trình duyệt, không phải suy đoán.

**Chưa làm/giới hạn:**

- **Chưa quan sát tận mắt** banner gợi ý tăng mức sau đúng 3 ván thắng liên tiếp (GWT-R009-06/Q7) trong ván thật — 4 ván thử trong phiên đều thua/hòa trước khi đạt 3 thắng liên tiếp. Đã xác minh logic này đúng qua đọc code (khớp PR #59), nhưng theo đúng nguyên tắc "có bằng chứng mới là xong," đây vẫn là giới hạn thật, chưa phải "đã xem tận mắt." Rủi ro thấp (có unit test + đọc code kỹ) nhưng nên chơi tiếp khi có thời gian để đóng hẳn.
- BUG-01 mới xác nhận trên mẫu rất nhỏ (4 lần thử, 1 lần lỗi) — chưa đo được tỉ lệ tái hiện thật.
- Chưa đo lại rubric Q1-Q7 đầy đủ với 3 persona qua toàn bộ luồng C9→C11 (việc này vẫn cần một buổi playtest trọn vẹn riêng, ngoài phạm vi review PR #59 lần này).

**Người nhận tiếp theo và việc cần làm:**

- Minh: PR #59 đã đăng verdict và merge (`f73b035`) — xong. Còn lại: xếp lịch BUG-01 (S2) sửa trong sprint trước gate RC (theo nguyên tắc S2 chặn cổng RC) — đã giao Nam.
- Nam/Tuấn: BUG-01 — nghi race giữa `dispose()`/`init()` khi "Chơi lại" nhanh sau khi ván kết thúc (`PracticeScreen.tsx:53-60`, `EngineAdapter.send()` tại `packages/engine-adapter/src/index.ts:300-306`) — QA không sửa code, cần đội kỹ thuật tự root-cause.

**Câu hỏi/rủi ro:**

- BUG-01 mẫu nhỏ — nếu Nam/Tuấn không tái hiện được ngay, QA sẵn sàng chạy lại nhiều vòng hơn để đo tỉ lệ chính xác, báo Minh nếu cần thêm thời gian cho việc này.

---

## 9. Cập nhật 30/12 — Mobile 360px (R-054) + TC-B1-02, build `7d7618d`

Test tay theo `docs/qa/test-plan-first-playable.md` (TC-R054-01, TC-R054-02, TC-C5-06, landscape GDD Q-TP3, TC-B1-02) trên clone riêng (`chesspath-qa-mobile`, cổng 4180 — không đụng cổng 4173 của Product Owner), qua script Playwright local-only (`page.tap()` thật, không phải sự kiện giả lập), vì test-plan ghi "Test type: Playwright" cho các case này.

**Kết quả:**

- TC-R054-01 (màn bài tập, C5): **PASS** — không cuộn ngang, ô cờ 44×44px, nút "Tiếp" 352×44px.
- TC-R054-01 (màn Lộ trình, C9 — TC-C9-07 mới): **FAIL** — không cuộn ngang, nhưng 4 nút (3 bài + "Trận thực hành") cao **21px**. Xem BUG-02.
- TC-R054-02: **PASS 20/20** — chạm 20 ô khác nhau (a1–c4, né ô đúng e4), cả 20 lần đều ghi đúng ô (feedback hiển thị đúng theo từng ô chạm).
- TC-C5-06: **PASS** — nút "Tiếp" sticky, vẫn trong khung nhìn (viewport cao 640px) trước và sau khi cuộn xuống đáy trang.
- Landscape (GDD Q-TP3): **FAIL một phần** — không crash, không tràn ngang (`scrollWidth = clientWidth = 640`), nhưng bàn cờ không co theo chiều cao. Xem BUG-03.
- TC-B1-02: đo "bấm Trận thực hành → bàn cờ hiện" (tương ứng `phase: "playing"`, tức sau khi `session.start()` resolve): init #1 (lạnh) = **253ms**, init #2 (sau cache HTTP trình duyệt) = **353ms** — cả hai ≤1s. **Kết luận: PASS**, theo xác nhận của Khoa (qua Minh, 30/12): số đo này là cận trên hợp lệ của thời gian tới `readyok` vì bàn cờ chỉ hiện sau khi `init()` trả `readyok`. Hai lưu ý Khoa nêu: (a) kết luận PASS chỉ đúng khi code còn giữ nguyên việc chờ engine xong mới hiện bàn cờ — nếu sau này đổi thành hiện bàn cờ sớm hơn (optimistic UI) thì phải đo lại bằng cách khác; (b) server preview local chưa cấu hình `Cache-Control: immutable` nên số 353ms **chưa chứng minh được hiệu quả cache thật** ở môi trường deploy — cần đo lại khi có môi trường deploy theo đúng cấu hình cache trong TDD.

### BUG-02 — S2 — Nút màn Lộ trình (C9) chỉ cao 21px, dưới ngưỡng ≥44px (R-054)

- **Bước tái hiện:** Mở app lần đầu ở viewport 360×640 (portrait) → quan sát màn Lộ trình (`data-testid="roadmap-screen"`).
- **Kết quả kỳ vọng:** mọi vùng chạm (3 nút chọn bài + nút "Trận thực hành") có chiều cao và chiều rộng ≥44px (R-054, áp dụng toàn app — Lan chốt 30/12).
- **Kết quả thực tế:** cả 4 nút cao **21px** (đo bằng `getBoundingClientRect()` qua Playwright) — do `.roadmap-screen` và các phần tử con của nó không có rule CSS riêng nào (dùng mặc định trình duyệt); đối chiếu `apps/web/src/exercise/exercise.css` cho thấy màn bài tập/thực hành đã được làm đúng ≥44px, nên đây là khoảng trống bị bỏ sót riêng ở màn Lộ trình.
- **Build:** `main` `7d7618d`. **Môi trường:** Chromium qua Playwright (`isMobile:true, hasTouch:true`), viewport 360×640, static preview `apps/web/dist` ở `localhost:4180`.
- **Bằng chứng:** `scratch/qa-scripts/shots/01-roadmap-360x640.png` (ảnh chụp cục bộ, chưa đính kèm PR này — QA giữ local theo quy tắc harness local-only; mô tả bằng số đo ở trên).
- **Mức độ:** **S2** (Lan chốt 30/12 — chặn cổng RC, đã giao Tuấn sửa).

### BUG-03 — S3 — Landscape: bàn cờ không co theo chiều ngắn hơn, che một phần nút "Tiếp"

- **Bước tái hiện:** Vào màn bài tập (Lộ trình → Bài 1) ở portrait 360×640 → xoay/đổi viewport sang 640×360 (landscape).
- **Kết quả kỳ vọng:** theo định nghĩa R-054 đã chốt trong test-plan — landscape chỉ cần "không vỡ": không crash, không tràn ngang, **bàn cờ tự co theo chiều ngắn hơn**.
- **Kết quả thực tế:** không crash, không tràn ngang (`scrollWidth = clientWidth = 640`), nhưng bàn cờ giữ nguyên 632×632 (co theo chiều rộng, bỏ qua chiều cao 360px) → `document.documentElement.scrollHeight = 790` trong viewport cao 360px; nút "Tiếp" bị bàn cờ đè/che một phần, phải cuộn mới thấy và bấm được rõ ràng. Vẫn dùng được bằng cách cuộn (không phải ngõ cụt).
- **Build:** `main` `7d7618d`. **Môi trường:** như BUG-02.
- **Bằng chứng:** `scratch/qa-scripts/shots/05-landscape-640x360.png` và ảnh cận cảnh cho thấy nút "Tiếp" mờ, bị đè sau hàng 5 của bàn cờ (local, chưa đính kèm PR — mô tả số đo ở trên).
- **Mức độ:** **S3** (Lan chốt 30/12 — backlog, không chặn cổng; đúng theo quy ước có sẵn trong test-plan: landscape không crash/vẫn dùng được thì không FAIL cứng).

---

**HANDOFF**

**Task/R-xxx:** R-054 (TC-R054-01, TC-R054-02, TC-C5-06, landscape Q-TP3), TC-B1-02 — build `7d7618d`.

**Đã làm:** test tay mobile 360px + landscape qua Playwright thật (không phải sự kiện giả lập) trên clone/cổng riêng; đo TC-B1-02; mở 2 bug mới theo mức Lan đã chốt (S2, S3); cập nhật `docs/qa/test-plan-first-playable.md` (TC-C9-07, phạm vi R-054 toàn app) và mục 9 này trong 1 PR nhỏ.

**Bằng chứng:** mục 9 ở trên; ảnh chụp + `results.json` tại `scratch/qa-scripts/shots/` (local, ngoài repo, không đính kèm PR).

**Chưa làm/giới hạn:** chưa test landscape ở các màn khác ngoài màn bài tập; TC-B1-02 đo gián tiếp qua thời điểm bàn cờ hiện (không có hook lộ `readyok` ra UI/console) — Khoa đã xác nhận cách đo này hợp lệ với 2 lưu ý ghi ở trên.

**Người nhận tiếp theo và việc cần làm:** Lan review PR; Tuấn đã được giao sửa BUG-02 (S2); BUG-03 (S3) vào backlog.

**Câu hỏi/rủi ro:** không có câu hỏi mới — phạm vi R-054 và mức độ 2 bug đã được Lan/Khoa chốt qua Minh trước khi viết mục này.
