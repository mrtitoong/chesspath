# Playtest Rubric — Cổng First Playable

- Tác giả: Lan (Game Director) · Ngày: 22/12/2026
- Căn cứ: `docs/pillars.md`, `docs/gdd/first-playable.md`, `docs/gdd/core-loop.md`
- Tiêu chí cổng (theo Minh/Product Owner): **core loop vui ≥ 3,5/5** (câu 1 ở mục 4 dưới đây). Các câu còn lại dùng để chẩn đoán, không tự nó chặn cổng.
- Product Owner chơi bản thật từ **05/01/2027**; rubric này áp dụng cho cả buổi Product Owner tự chơi và buổi Hà playtest nội bộ trước đó theo 3 persona (nguyên tắc Playtest Review, SOUL.md).

## 1. 3 persona

1. **Người mới** — chưa biết luật cờ, 7–9 tuổi hoặc tương đương lần đầu chạm bàn cờ.
2. **Người chơi mục tiêu** — biết đi quân cơ bản, chưa biết hết luật, học theo lộ trình trên app.
3. **Người chơi giỏi** — đã biết chơi, thử app ở góc nhìn "có bị chậm/bức bối không với người đã biết".

Mỗi persona chơi hết kịch bản ở mục 2 và tự chấm rubric ở mục 4 ngay sau khi chơi xong (không chấm khi đang chơi).

## 2. Kịch bản chơi (~20–30 phút)

| Thứ tự | Nội dung                                                                                                                                  | Mốc thời gian gợi ý |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| 1      | Bài 1 — "Bàn cờ: hàng, cột, ô sáng/ô tối" (giải thích + 6 bài tập + 3 câu kiểm tra cuối bài)                                              | 0:00 – 6:00         |
| 2      | Bài 2 — "Cách đặt quân cờ ban đầu" (giải thích + 6 bài tập `placePiece`/`onSquareTap` + 3 câu kiểm tra cuối bài)                          | 6:00 – 13:00        |
| 3      | Bài 3 — "Quân Vua đi như thế nào" (giải thích + 6 bài tập + 3 câu kiểm tra cuối bài)                                                      | 13:00 – 20:00       |
| 4      | Bài kiểm tra rút gọn 10 câu (mục 3, `first-playable.md`)                                                                                  | 20:00 – 23:00       |
| 5      | Trận thực hành với AI mức 1 (chơi hết 1 ván — thắng/thua/hòa tự nhiên, hoặc chủ động bấm "Đề nghị hòa" ít nhất 1 lần để kiểm GWT-R009-07) | 23:00 – 30:00       |
| 6      | Chấm rubric (mục 4) ngay khi xong                                                                                                         | sau 30:00           |

Ghi lại quan sát theo mốc thời gian (đúng playbook Playtest Review) ở mỗi bước, không chỉ ở cuối — đặc biệt nơi người chơi dừng lại, hỏi lại, hoặc bực.

## 3. Cách chấm

Mỗi persona cho điểm 1–5 cho từng câu ở mục 4 (1 = rất tệ, 5 = rất tốt), ngay sau khi chơi xong toàn bộ kịch bản.

- **Điểm cổng** = điểm câu 1 do Product Owner tự chấm khi chơi buổi 05/01. Ngưỡng: **≥ 3,5/5** thì qua cổng cho tiêu chí "core loop vui".
- **Điểm cảnh báo sớm** = trung bình điểm câu 1 của 3 persona ở buổi Hà playtest nội bộ (trước 05/01). Nếu < 3,5, báo Minh/Product Owner trước buổi 05/01 để có thời gian sửa, không chờ đến ngày Product Owner tự chơi mới biết.
- Các câu 2–7: tính trung bình riêng từng câu qua 3 persona, ngưỡng tham khảo ≥ 3,5 (câu 4 — luật cờ đúng — ngưỡng cao hơn, ≥ 4, vì sai luật cờ là lỗi chặn theo Pillar 4 bất kể điểm "vui" thế nào).
- Kết thúc báo cáo bằng **3 vấn đề lớn nhất** (câu điểm thấp nhất hoặc quan sát lặp lại ở ≥2 persona) kèm đề xuất cụ thể — đề xuất đi qua Producer (Minh) thành task, không tự sửa code/thiết kế ngay trong báo cáo.

## 4. Rubric (7 câu, thang 1–5)

| #   | Câu hỏi                                                                                                                                      | Pillar liên quan                        | Ngưỡng |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ------ |
| 1   | **(Tiêu chí cổng)** Vòng lặp Học → Luyện → Chơi (3 bài → kiểm tra rút gọn → trận thực hành AI) có vui, có muốn chơi tiếp không?              | Tổng thể / core loop                    | ≥ 3,5  |
| 2   | Bạn có luôn biết mình đang ở đâu trong lộ trình và cần làm gì tiếp theo không (màn Lộ trình, tên bài, % hoàn thành)?                         | Pillar 1 — Lộ trình dẫn đường           | ≥ 3,5  |
| 3   | Phản hồi đúng/sai khi làm bài tập có rõ ràng, nhanh, và không khiến bạn thấy bị trách oan (ví dụ khi vừa kéo quân chưa thả, hoặc đặt sai ô)? | Pillar 2 — Phản hồi tức thì, trung thực | ≥ 3,5  |
| 4   | Luật cờ trong 3 bài và trận thực hành AI có đúng, không có nước đi kỳ lạ hoặc bị kẹt?                                                        | Pillar 4 — Chơi công bằng, đúng chuẩn   | ≥ 4    |
| 5   | Độ khó có tăng dần hợp lý qua Bài 1 → 2 → 3 → kiểm tra rút gọn → AI (không bị nhảy cóc, không bị lặp lại quá dễ)?                            | Pillar 3 — Luyện đúng trình độ          | ≥ 3,5  |
| 6   | Giao diện có đơn giản, dễ nhìn, chữ dễ đọc với người mới/trẻ em, không bị rối?                                                               | Pillar 5 — Tối giản, mọi lứa tuổi       | ≥ 3,5  |
| 7   | Trận thực hành với AI mức 1 có cảm giác đúng trình độ (không quá dễ, không quá khó), và việc đề nghị hòa/kết thúc ván có rõ ràng?            | Pillar 3 + Pillar 2                     | ≥ 3,5  |

## 5. Ghi chú phạm vi

- Rubric này chỉ áp dụng cho First Playable (3 bài Cấp 0 + kiểm tra rút gọn + trận thực hành AI mức 1) — không đánh giá puzzle, ghép cặp người-người, giải đấu hay các cấp khác (ngoài phạm vi, chưa code).
- Rủi ro thiết kế lớn nhất đã nêu ở `pillars.md` (R-003 + R-004 — cảm giác chấm đúng/sai + mở khóa tuần tự) chính là lý do câu 1 và câu 3 ở trên được ưu tiên là tín hiệu sớm nhất nếu có vấn đề.
