# Test Plan — First Playable (Cấp 0, Bài 1–3)

- Phạm vi: các thẻ P1 còn lại trước cổng First Playable (dự kiến 29/12/2026) — B1, C2, C3, C4, C5, C6, C9, C10, C11.
- Nguồn duy nhất dùng để soạn: `docs/gdd/first-playable.md`, `docs/tdd.md`, `docs/tasks/preprod-backlog.md` tại `main` sha `85c38aa` (PR #12 docs-sync + PR #10 license-check đã merge). Không dùng nguồn nào ngoài repo.
- Người soạn: Hà (QA & Playtest Lead). Theo nguyên tắc 8 (người review khác người làm), test case ở đây sẽ do Hà tự chạy lại trên build thật trước khi kết luận PASS/FAIL cho mỗi thẻ — tài liệu này chỉ là kế hoạch, không phải biên bản kết quả.
- Mỗi test case gắn `R-xxx`/`GWT-xxx` lấy nguyên văn từ AC trong backlog v1.4.1 hoặc GDD; test case bổ sung (đánh dấu **[bổ sung]**) là edge case Hà tự suy ra để "cố tình phá", không phải AC đã chốt — nếu build không đạt các case bổ sung này thì không tự động là FAIL, cần hỏi lại Minh/Khoa/Lan trước khi gắn mức độ.

---

## B1 · Engine loader (R-051, R-020, GWT-R009-01)

Nhánh `feat/R-051-engine-loader`. Nguồn: backlog §B1, GDD mục 4.

| TC                     | R-xxx       | Given/When/Then                                                                                                                                                                                    | Loại                                                         |
| ---------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| TC-B1-01               | R-051       | Given 4G giả lập, cache trống, When gọi `init`, Then `readyok` trong ≤10s                                                                                                                          | Playwright, đo 10 lần → p50/p95 vào `reports/s1/loader.json` |
| TC-B1-02               | R-051       | Given engine đã có trong Cache Storage, When gọi `init` lại, Then `readyok` ≤1s                                                                                                                    | Playwright                                                   |
| TC-B1-03               | GWT-R009-01 | Given engine đã tải trước (prefetch lúc đang ở màn bài học), When bấm "Trận thực hành", Then vào ván ≤1s                                                                                           | Playwright                                                   |
| TC-B1-04               | R-051       | Given ván đang chạy, When gọi `dispose()`, Then Worker bị terminate, không còn message nào sau đó                                                                                                  | Unit/integration                                             |
| TC-B1-05 **[bổ sung]** | —           | Given tải lại trang (F5) khi engine đang `init`, Then không có 2 Worker sống cùng lúc (kiểm DevTools Task Manager hoặc `performance.measureUserAgentSpecificMemory` nếu có)                        | Tay                                                          |
| TC-B1-06 **[bổ sung]** | —           | Given chặn mạng hoàn toàn trước khi vào màn bài học (không prefetch được), When bấm "Trận thực hành" lần đầu, Then có trạng thái tải rõ ràng (không phải màn trắng/treo vô hạn) trong lúc chờ ≤10s | Tay                                                          |

---

## C2 · BoardView + chốt thư viện (R-003, R-051, R-054)

Nhánh `feat/R-003-boardview`. Nguồn: backlog §C2.

| TC                     | R-xxx              | Given/When/Then                                                                                                                                                                  | Loại                                  |
| ---------------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| TC-C2-01               | R-003              | Given FEN + annotations mẫu, Then `BoardView` render đúng theo snapshot                                                                                                          | Vitest + Testing Library              |
| TC-C2-02               | R-054 (TC-R054-02) | Given viewport 360px, When chạm 20 lần vào 20 ô khác nhau, Then 20/20 ghi nhận đúng ô                                                                                            | Playwright                            |
| TC-C2-03               | R-003              | Given kéo Tốt lên hàng 8, Then hiện bảng chọn quân phong cấp và gọi `onMoveAttempt("e7e8q")` khi chọn Hậu                                                                        | Playwright                            |
| TC-C2-04               | R-051              | Given mount/unmount `BoardView` 100 lần, Then listener/DOM node không tăng dần (không leak)                                                                                      | Vitest                                |
| TC-C2-05               | R-051              | Given kéo quân (CPU throttle ×4), Then FPS ≥60 desktop, ≥30 mobile giả lập — có trace đính kèm PR                                                                                | Playwright trace                      |
| TC-C2-06 **[bổ sung]** | —                  | Given `inputMode: tap` trên mobile, When chạm 1 ô trống rồi chạm 1 ô có quân của mình, Then hành vi chọn quân nhất quán (không cần kéo để test hoạt động trên màn hình chạm)     | Tay (thiết bị thật hoặc giả lập chạm) |
| TC-C2-07 **[bổ sung]** | —                  | Given khay quân ngoài bàn cho bài `placePiece` (C4/C12 dùng), When kéo quân từ khay vào ô đã có quân khác, Then có hành vi xác định (từ chối hoặc thay thế rõ ràng), không crash | Tay                                   |

---

## C3 · Bộ nạp nội dung (R-002, TDD §4.1/§15)

Nhánh `feat/R-002-content-loader`. Nguồn: backlog §C3, TDD §4.1 (lazy-load theo cấp, validate dev/CI).

| TC                     | R-xxx    | Given/When/Then                                                                                                                                                                                    | Loại                                                       |
| ---------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| TC-C3-01               | R-002    | Given dữ liệu mẫu, When `loadLesson("l0-king-03")`, Then trả đủ 6 bài tập đã resolve                                                                                                               | Unit (data/examples)                                       |
| TC-C3-02               | R-002    | Given id bài học không tồn tại, When `loadLesson(id)`, Then lỗi có kiểu `ContentNotFound`, UI hiện thông báo lấy từ `locales/` (không hard-code tiếng Việt trong code)                             | Unit + kiểm UI tay                                         |
| TC-C3-03 **[bổ sung]** | TDD §4.1 | Given 1 file nội dung trong `content/manifest.json` có hash không khớp (giả lập hỏng cache CDN), Then loader phát hiện và không dùng bản hỏng (ít nhất log lỗi rõ, không dạy sai nội dung âm thầm) | Tay/unit, cần hỏi Nam cơ chế kiểm hash thật đã cài tới đâu |
| TC-C3-04 **[bổ sung]** | R-002    | Given load lần đầu Cấp 0 trên mạng chậm (4G giả lập), Then chỉ tải chunk Cấp 0, không tải luôn dữ liệu Cấp 1–9 (đúng "lazy-load theo cấp" TDD §4.1)                                                | Tay, kiểm tab Network                                      |

---

## C4 · Logic chấm bài tập — 3 loại (R-003)

Nhánh `feat/R-003-exercise-logic`. Nguồn: backlog §C4.

| TC                     | R-xxx | Given/When/Then                                                                                                                                                                                      | Loại                                                                                                                                     |
| ---------------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| TC-C4-01               | R-003 | Given bài `move` đáp án "e4f5", When người học đi e4f5, Then chấm `correct`                                                                                                                          | Unit bảng                                                                                                                                |
| TC-C4-02               | R-003 | Given bài `move` đáp án "e4f5", When người học thử đi e4e6 (bất hợp lệ theo luật Vua), Then bàn cờ từ chối nước và **không** tính là 1 lần sai                                                       | Unit — **lưu ý: backlog ghi đây là giả định chờ Lan xác nhận, chưa chốt** → Hà cần hỏi lại qua Minh trước khi gắn PASS/FAIL cho case này |
| TC-C4-03               | R-003 | Given người học sai 2 lần liên tiếp cùng 1 câu, Then `hintAvailable = true`                                                                                                                          | Unit                                                                                                                                     |
| TC-C4-04               | R-003 | Given `hintsAllowed = false` (bài kiểm tra), Then gợi ý không bao giờ bật dù sai bao nhiêu lần                                                                                                       | Unit                                                                                                                                     |
| TC-C4-05               | R-003 | Given bài Bài 2 câu 6 (`correct.squares = a2…h2`), When chạm d2, Then chấm đúng                                                                                                                      | Unit                                                                                                                                     |
| TC-C4-06               | R-003 | Given 1 lần chấm, Then thời gian xử lý logic ≤5ms [ƯT, không chặn cổng nếu lệch nhẹ]                                                                                                                 | Đo hiệu năng, không phải AC cứng                                                                                                         |
| TC-C4-07 **[bổ sung]** | —     | Given bài `true_false`, When người học bấm đáp án rồi bấm lại đáp án khác trước khi màn hình chuyển, Then chỉ tính 1 lần trả lời hợp lệ (không chấm 2 lần / không cho sửa sau khi đã chấm `correct`) | Tay                                                                                                                                      |
| TC-C4-08 **[bổ sung]** | —     | Given bài `placePiece`, When thả quân sai loại vào đúng ô đích (vd thả Mã vào ô cần đặt Hậu), Then chấm sai, không nhầm là đúng chỉ vì đúng ô                                                        | Tay                                                                                                                                      |

---

## C5 · Màn bài tập — desktop + 360px (R-003, R-054, GDD §5.2)

Nhánh `feat/R-003-exercise-screen`. Nguồn: backlog §C5.

| TC                     | R-xxx              | Given/When/Then                                                                                                                                                     | Loại                                      |
| ---------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| TC-C5-01               | R-054 (TC-R054-01) | Given viewport 360px, Then không có cuộn ngang; mọi vùng chạm ≥44px                                                                                                 | Playwright 360×640 + chụp ảnh đính kèm PR |
| TC-C5-02               | R-003              | Given người học trả lời, Then phản hồi (đúng/sai) hiển thị ≤300ms (CPU throttle ×4)                                                                                 | Playwright                                |
| TC-C5-03               | R-003              | Given người học sai 2 lần, Then nút "Gợi ý" hiện và hiển thị đúng nội dung `hint` của câu đó                                                                        | Playwright                                |
| TC-C5-04 **[bổ sung]** | GDD §5.2           | Given bài `true_false`, Then hiện đúng 2 nút lựa chọn (không phải ô nhập tự do), đúng wireframe mục 5.2                                                             | Tay                                       |
| TC-C5-05 **[bổ sung]** | —                  | Given nút "Tiếp" khi chưa trả lời đúng, Then nút ở trạng thái tắt/không bấm được; chỉ sáng lên sau khi `correct`                                                    | Tay                                       |
| TC-C5-06 **[bổ sung]** | R-054              | Given mobile 360px, When cuộn xuống xem ô phản hồi dưới bàn cờ, Then nút "Tiếp" vẫn trong tầm nhìn (sticky, theo mô tả backlog) — không phải cuộn thêm mới bấm được | Tay, thiết bị/giả lập 360px               |

---

## C6 · Luồng bài học + tiến độ khách (R-002, R-003, TDD §5)

Nhánh `feat/R-002-lesson-flow`. Nguồn: backlog §C6.

| TC                     | R-xxx       | Given/When/Then                                                                                                                                                                                                              | Loại                                                                  |
| ---------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| TC-C6-01               | R-002/R-003 | Given làm xong 3/6 bài tập của 1 bài học rồi tải lại trang, Then tiếp tục đúng ở bài tập thứ 4 (không mất, không lùi về bài tập 1)                                                                                           | Unit (reducer) + Playwright reload                                    |
| TC-C6-02               | R-002       | Given `localStorage.progress_events` chứa JSON hỏng (sửa tay 1 ký tự phá cú pháp), When mở lại app, Then app vẫn chạy được, không crash; các sự kiện tiến độ hợp lệ khác (nếu đọc được riêng) vẫn giữ                        | Playwright, giả lập hỏng storage                                      |
| TC-C6-03               | R-003       | Given người học sai cả 3/3 câu kiểm tra cuối bài (không chặn tiến độ), Then vẫn sang được bài học kế tiếp bình thường                                                                                                        | Playwright                                                            |
| TC-C6-04 **[bổ sung]** | —           | Given 2 tab cùng mở app trên cùng máy, When làm bài tập ở tab A rồi chuyển sang tab B, Then tiến độ tab B có cập nhật hợp lý khi tải lại (không bắt buộc đồng bộ realtime 2 tab, nhưng không được vô tình xoá sự kiện tab A) | Tay, cần hỏi Nam cơ chế merge sự kiện append-only có xử lý 2 tab chưa |
| TC-C6-05 **[bổ sung]** | —           | Given xoá `localStorage` hoàn toàn giữa lúc đang học, Then app coi như người học mới, không crash, không hiện tiến độ "ma"                                                                                                   | Tay                                                                   |

---

## C9 · Màn Lộ trình (R-001, R-004, GWT-FP-01, GWT-FP-02)

Nhánh `feat/R-001-roadmap`. Nguồn: backlog §C9, GDD mục 1.

| TC                     | R-xxx             | Given/When/Then                                                                                                                                                                          | Loại                                    |
| ---------------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| TC-C9-01               | GWT-FP-01 (R-001) | Given mở trang Lộ trình, When trang tải xong, Then hiện đủ 10 thẻ cấp, Cấp 0 ở trạng thái mở, Cấp 1–9 ở trạng thái khóa, mỗi thẻ hiển thị khoảng ELO và số bài (vd "3/12 bài (bản thử)") | Playwright 2 viewport (desktop + 360px) |
| TC-C9-02               | GWT-FP-02 (R-004) | Given bấm vào thẻ Cấp 1 (đang khóa), Then không chuyển màn, hiện tooltip "Cấp này sẽ mở khi bạn hoàn thành Cấp 0" trong ≤300ms                                                           | Playwright                              |
| TC-C9-03               | GDD mục 1         | Given thẻ Cấp 0, Then hiển thị đúng tên "Cấp 0 — Làm quen", khoảng ELO "0 → 350"                                                                                                         | Tay                                     |
| TC-C9-04               | GDD mục 1         | Given vừa qua bài kiểm tra rút gọn (≥80%), Then thẻ Cấp 0 chuyển có dấu check + hiệu ứng ánh sáng ngắn (<1s), thanh % hoàn thành cập nhật realtime                                       | Tay                                     |
| TC-C9-05 **[bổ sung]** | —                 | Given layout 5×2 desktop vs 1 cột mobile, Then cả 10 thẻ đọc được, không bị cắt chữ/đè nhau ở cả 2 layout                                                                                | Tay, 2 viewport                         |
| TC-C9-06 **[bổ sung]** | —                 | Given thẻ khóa, When hover (desktop, không chạm), Then chỉ có tooltip, không có hiệu ứng hover gây hiểu lầm là bấm được (đúng mô tả "Phản hồi" trong GDD mục 1)                          | Tay                                     |

---

## C10 · Bài kiểm tra rút gọn + mở khóa (R-004, R-002, GWT-FP-03, GWT-FP-04)

Nhánh `feat/R-004-checkpoint`. Nguồn: backlog §C10, GDD mục 3.

| TC                      | R-xxx        | Given/When/Then                                                                                                                                                                                            | Loại                                                                                                         |
| ----------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| TC-C10-01               | GWT-FP-03    | Given làm bài kiểm tra rút gọn đạt 7/10 (70%), Then không hiện màn chúc mừng, cho làm lại ngay, không giới hạn số lần                                                                                      | Unit + Playwright                                                                                            |
| TC-C10-02               | GWT-FP-03    | Given đạt 8/10 (80%) trở lên, Then hiện màn chúc mừng ≤1s và dẫn sang "Trận thực hành" (**không** mở Cấp 1, vì First Playable chưa có nội dung Cấp 1 — đúng Edge case GDD mục 3)                           | Playwright                                                                                                   |
| TC-C10-03               | GWT-FP-04    | Given chưa hoàn thành đủ cả 3 bài học, When thử mở bài kiểm tra rút gọn, Then không vào được, hiện rõ còn thiếu bài nào                                                                                    | Playwright                                                                                                   |
| TC-C10-04               | GWT-FP-05    | Given Cấp 0 đã mở (đã từng đạt ≥80%), When làm lại bài kiểm tra rút gọn và đạt <80%, Then Cấp 0 và mọi cấp đã mở khác vẫn giữ trạng thái mở — không khóa lại gì; hệ thống chỉ cập nhật "điểm lần gần nhất" | Unit + Playwright, **quan trọng** vì đây là câu trả lời chính thức cho Q-TP1, dễ bị code sai hướng ngược lại |
| TC-C10-05               | backlog §C10 | Given đổi `passPercent` trong data JSON thành 100 (không sửa code), Then kết quả 8/10 không còn qua (không hard-code ngưỡng 80 trong code)                                                                 | Unit, đổi file data rồi chạy lại test                                                                        |
| TC-C10-06               | GDD mục 3    | Given đạt <80%, Then không có hiệu ứng tiêu cực (không rung đỏ toàn màn hình) — chỉ hiện rõ câu nào sai                                                                                                    | Tay                                                                                                          |
| TC-C10-07 **[bổ sung]** | —            | Given đúng 10 câu lấy từ Bài 1–2–3 theo tỉ lệ 3-3-4 (mục 2 GDD liệt kê sẵn 10 câu cụ thể), Then nội dung câu hỏi hiển thị đúng khớp câu gốc tương ứng ở bài học (không bị lệch `id`/FEN khi trích dẫn)     | Tay, so trực tiếp với bảng 10 câu ở GDD mục 3                                                                |

---

## C11 · Trận thực hành AI mức 1 + màn tổng kết (R-009, R-020, R-021, R-052, GWT-R009-01…06)

Nhánh `feat/R-009-practice-game`. Nguồn: backlog §C11, GDD mục 4.

| TC                      | R-xxx             | Given/When/Then                                                                                                                                                                                                                               | Loại                                                            |
| ----------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| TC-C11-01               | GWT-R009-01       | Given đạt ≥80% checkpoint hoặc chọn "Trận thực hành" trực tiếp từ thẻ Cấp 0, When bấm "Trận thực hành", Then vào ngay 1 ván mới AI mức 1, không hàng chờ                                                                                      | Playwright                                                      |
| TC-C11-02               | GWT-R009-02       | Given đang trong ván, When người học đi 1 nước hợp lệ, Then AI trả nước ≤2s trên máy tham chiếu (log thời gian ra console dev cho B2 dùng)                                                                                                    | Playwright, đo thời gian                                        |
| TC-C11-03               | GWT-R009-03       | Given ván kết thúc (thắng/thua/hòa bất kỳ), Then màn tổng kết hiện ≤1s, đúng 2 nút "Chơi lại"/"Về Lộ trình"; trạng thái mở khóa Cấp 0/1 không đổi vì ván này                                                                                  | Playwright                                                      |
| TC-C11-04               | GWT-R009-04       | Given thoát ván giữa chừng (đóng tab hoặc bấm "Về Lộ trình"), Then ván không xuất hiện trong lịch sử, không tính vào rating nào                                                                                                               | Playwright/tay                                                  |
| TC-C11-05               | GWT-R009-05       | Given ván đạt lặp 3 lần hoặc 50 nước không bắt/đi Tốt, Then hệ thống tự động báo hòa ngay, không cần người chơi yêu cầu (D4/ADR-003 — ván thường)                                                                                             | Playwright, kịch bản lặp nước dựng từ FEN sẵn + seed AI cố định |
| TC-C11-06               | GWT-R009-06       | Given thắng ván thứ 3 liên tiếp cùng mức AI (không hòa/thua/thoát giữa chừng xen vào), When màn tổng kết ván thứ 3 hiện, Then có thêm gợi ý không chặn "thử mức cao hơn?" với 2 nút, không tự đổi mức; Given thua/hòa 1 ván, Then bộ đếm về 0 | Playwright, seed AI để chủ động thắng/thua                      |
| TC-C11-07               | backlog §C11      | Given vào/ra trận thực hành 20 lần, Then 0 Worker còn sống sau đó                                                                                                                                                                             | Playwright, đo qua DevTools/Task Manager                        |
| TC-C11-08               | backlog §C11 [ƯT] | Given chơi 10 phút trên mobile, Then bộ nhớ tab ≤300MB                                                                                                                                                                                        | Đo tay, ghi report — không chặn cổng vì đánh dấu [ƯT]           |
| TC-C11-09 **[bổ sung]** | R-021             | Given ván đang chơi đạt trạng thái chiếu bí, Then kết thúc đúng ngay (không chờ AI đi thêm nước thừa), kết quả hiện đúng bên thắng                                                                                                            | Tay/Playwright                                                  |
| TC-C11-10 **[bổ sung]** | —                 | Given bấm "Xin thua" giữa ván, Then kết thúc ngay với kết quả "Thua", không cần AI xác nhận                                                                                                                                                   | Tay                                                             |
| TC-C11-11 **[bổ sung]** | —                 | Given bấm "Đề nghị hòa", Then có phản hồi rõ ràng (AI nhận hay từ chối) — GDD/backlog chưa nói rõ AI mức 1 có luôn nhận hòa hay không, cần hỏi lại Lan/Khoa nếu hành vi không rõ khi test tay                                                 | Tay, ghi câu hỏi nếu mơ hồ                                      |

---

## Checklist smoke tay cho buổi Product Owner tự chơi (26–29/12, máy local)

Thực hiện đúng 1 lượt đầu-cuối trước khi mời Product Owner, dùng chính checklist này làm hướng dẫn chơi cho họ:

1. [ ] Mở app lần đầu (chưa có tiến độ) → thấy màn Lộ trình, 10 thẻ, chỉ Cấp 0 mở (TC-C9-01).
2. [ ] Vào Cấp 0 → học Bài 1 (6 bài tập + 3 câu kiểm tra cuối bài) trọn vẹn, không lỗi console.
3. [ ] Học Bài 2 → Bài 3 trọn vẹn.
4. [ ] Làm bài kiểm tra rút gọn 10 câu, cố tình trả lời đúng ≥8/10 → thấy màn chúc mừng, dẫn sang Trận thực hành (TC-C10-02).
5. [ ] Chơi 1 ván thực hành với AI mức 1 tới kết thúc tự nhiên (thắng/thua/hòa) → màn tổng kết đúng 2 nút (TC-C11-03).
6. [ ] Bấm "Chơi lại" → vào ván mới ngay.
7. [ ] Tải lại trang (F5) ở giữa 1 bài học → tiến độ không mất (TC-C6-01).
8. [ ] Thử bấm vào 1 thẻ Cấp còn khóa → tooltip đúng, không crash (TC-C9-02).
9. [ ] Thử trên viewport 360px (DevTools device mode hoặc điện thoại thật) toàn bộ luồng trên — không cuộn ngang, chữ không bị cắt.
10. [ ] Ghi lại mọi chỗ cảm thấy "khó hiểu"/"chậm"/"không biết làm gì tiếp" dù không phải lỗi kỹ thuật — đưa vào rubric playtest bên dưới.

## Rubric Playtest (theo PLAYBOOK Playtest Review, SOUL.md)

3 persona đề xuất chơi bản First Playable (Hà tự chơi trước, Product Owner chơi sau theo lịch 26–29/12):

- **Persona A — Trẻ 7–9 tuổi mới biết luật cơ bản** (đúng đối tượng mục tiêu Bài 1–3, đọc hiểu tiếng Việt đơn giản).
- **Persona B — Phụ huynh ngồi cạnh, không biết chơi cờ** (kiểm độ rõ ràng của hướng dẫn, không cần biết cờ để hiểu UI).
- **Persona C — Người biết chơi cờ, thử phá** (cố tình bấm sai, thoát giữa chừng, thử edge case, đánh giá "game feel" khi AI phản hồi).

Chấm 1–5 mỗi trụ cột sau khi chơi thật (không chấm khi chưa chơi):

| Trụ cột                                                                             | 1–5 | Ghi chú |
| ----------------------------------------------------------------------------------- | --- | ------- |
| Pillar 1 — Lộ trình dẫn đường (có biết đang ở đâu, tiếp theo làm gì)                |     |         |
| Pillar 2 — Phản hồi tức thì, trung thực (biết đúng/sai ngay, không bị dọa)          |     |         |
| Core loop vui (Học → Luyện → Chơi có thấy "đã" không, mục tiêu Minh đặt ≥3,5/5)     |     |         |
| Rõ ràng (prompt/hint trẻ 7+ đọc hiểu không cần hỏi lại)                             |     |         |
| Game feel (bàn cờ phản hồi mượt, AI đi nước có cảm giác "đối thủ thật" dù yếu)      |     |         |
| Đường cong độ khó (3 bài + checkpoint + AI mức 1 có vừa sức, không đột ngột khó/dễ) |     |         |
| Thống nhất nghệ thuật/tối giản (Pillar 5 — không rối, không hiệu ứng thừa)          |     |         |

Kết thúc mỗi lượt playtest: nêu đúng **3 vấn đề lớn nhất** kèm đề xuất, gửi qua Minh về Lan thành task (theo SOUL.md — Hà không tự giao việc cho Lan).
