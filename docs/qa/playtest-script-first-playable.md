# Kịch bản Playtest nội bộ — First Playable

- Nguồn gốc: bám sát `docs/gdd/playtest-rubric-first-playable.md` (3 persona, kịch bản ~20-30', rubric 7 câu).
- Build kiểm tra: `main` sha `a7adf2d4e89994cc1dfe7edb7443307023f6546e` (xác nhận qua `git log -1 origin/main`, `pnpm --filter web build` chạy sạch).
- Người thực hiện: Hà (QA). Mục tiêu: chạy thử trước ngày 05/01 để có **điểm cảnh báo sớm** cho Q1, trước khi Product Owner tự chơi (gate thật) từ 05/01. First Playable gate: 12/01.

## 0. Việc phải làm trước khi tự chơi

Build lại từ `origin/main`, không dùng bản dựng cũ của ai khác. `tools/static-server.mjs` chỉ export hàm `startStaticServer()` (dùng chung cho `tools/smoke-test.mjs`, `tools/tap-target-check.mjs`, `tools/lesson-reload-check.mjs`), không tự chạy được bằng `node tools/static-server.mjs`; để tự chơi thủ công, gọi hàm đó qua `node -e` và giữ tiến trình chạy:

```
git fetch origin && git reset --hard origin/main
pnpm install && pnpm --filter web build
node -e "import('./tools/static-server.mjs').then(async ({ startStaticServer }) => { await startStaticServer('apps/web/dist', 4180); console.log('Đang chạy tại http://localhost:4180/ (Ctrl+C để dừng)'); })"
```

Mở `http://localhost:4180/` để chơi. Cổng 4180 chọn vì 4173/4175/4176 đã dùng riêng cho `smoke`/`tap-target-check`/`lesson-reload-check`. Dừng bằng Ctrl+C sau khi chơi xong.

## 1. Bảng màn sẵn sàng / chưa sẵn sàng (trên `a7adf2d`)

| Màn / tính năng                                                                                                           | Trạng thái                                                  | Bằng chứng                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Ghi chú                                                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Bài 1 — "Bàn cờ: hàng, cột, ô sáng/tối" (`l0-board-01`): giải thích → 6 bài tập → 3 câu test cuối bài, không chặn khi sai | **Sẵn sàng**                                                | Verify end-to-end trên production build sha `615e8a9` (HANDOFF trước), luồng reload/resume, localStorage hỏng không crash đều PASS                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Chơi được thật ngay bây giờ                                                                                                                                                                                                                                  |
| Bài 2 — "Cách đặt quân cờ ban đầu" (`l0-setup-02`)                                                                        | **Chưa sẵn sàng (chặn kỹ thuật)**                           | Dữ liệu JSON đã có ở `data/content/level-0/lessons/l0-setup-02.json` + 6 bài tập, nhưng `apps/web/src/App.tsx` hardcode `LESSON_ID = "l0-board-01"`, không có điều hướng đổi bài                                                                                                                                                                                                                                                                                                                                                                                                                                         | Nội dung đã xong, **không vào được qua UI** — cần Nam/Khoa thêm cơ chế chọn bài (roadmap C9 hoặc tạm thời đổi hằng số) trước khi chạy được bước 2 của kịch bản                                                                                               |
| Bài 3 — "Quân Vua đi như thế nào" (`l0-king-03`)                                                                          | **Chưa sẵn sàng (chặn kỹ thuật + 1 bug phụ mới phát hiện)** | Tương tự Bài 2: `data/content/level-0/lessons/l0-king-03.json` đã có, không vào được qua UI. PR #50 đã sửa `l0-king-03-test1/test2.json` sang `click_square` (đúng, đã QA xác nhận ở review PR #50), nhưng `l0-king-03-ex1..ex4.json` (4/6 bài tập chính trong lesson) vẫn ở dạng `type:"move"` + `correct.steps` — dạng này không khớp `isPiecePlacementExercise` (thiếu `placePiece`/`correct.squares`) lẫn `isClickSquareExercise` trong `apps/web/src/exercise/ExerciseBoard.tsx`, nên chạm vào bàn cờ không có phản hồi gì (xác nhận đọc code `handleSquareTap`, không test tay được vì Bài 3 chưa vào được qua UI) | Cùng nguyên nhân chặn-UI với Bài 2, **cộng thêm**: dù có cơ chế chọn bài, Bài 3 vẫn sẽ kẹt ngay ở bài tập 1 vì ex1-4 không có handler — đã báo bug riêng (S3, xem HANDOFF review PR #50) cho Nam/Khoa, không chặn chính PR #50 vì PR đó không đụng tới ex1-4 |
| C9 — Màn lộ trình (roadmap)                                                                                               | **Chưa sẵn sàng**                                           | `find apps/web/src -iname "*roadmap*" -o -iname "*lo-trinh*"` → 0 kết quả                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Chưa có UI nào, đúng như Minh đã nêu                                                                                                                                                                                                                         |
| C10 — Bài kiểm tra rút gọn 10 câu                                                                                         | **Chưa sẵn sàng (đang làm)**                                | Logic thuần đã có ở `packages/lesson-engine/src/checkpoint/` (`eligibility.ts`, `grade.ts`, có test), nhưng `apps/web/src` không có file nào khớp `*checkpoint*`/`*c10*`                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Nam đang làm (theo brief của Minh) — chỉ có engine, chưa có màn hình                                                                                                                                                                                         |
| C11 — Trận thực hành vs AI mức 1                                                                                          | **Chưa sẵn sàng**                                           | `packages/engine-adapter/src/practiceSession.ts` (+ test) vừa merge PR #39 (`a7adf2d`) — session controller thuần, nhưng `find apps/web/src -iname "*practice*" -o -iname "*game*" -o -iname "*match*"` → 0 kết quả                                                                                                                                                                                                                                                                                                                                                                                                      | Chỉ có engine điều khiển ván đấu, chưa có màn hình chơi                                                                                                                                                                                                      |

**Kết luận quan trọng cần báo Minh:** không chỉ C9/C10/C11 còn thiếu — **Bài 2 và Bài 3 cũng chưa chơi được qua UI thật** dù dữ liệu đã sẵn, vì app chỉ load đúng 1 bài cứng. Nếu PO chơi từ 05/01 mà chưa có cách chuyển bài, PO sẽ không thể tự đi hết kịch bản §2 bước 2–5 của rubric. Đây là rủi ro lịch trình cần Minh/Nam/Khoa quyết định cách giải quyết (thêm điều hướng tạm hay chờ C9 thật) trước 05/01.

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
- **Q7 (trận AI mức 1 vừa sức, đề nghị hòa/kết thúc rõ ràng):** Không chấm được — C11 chưa có màn hình. Ghi "chưa đo được — chờ C11."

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
