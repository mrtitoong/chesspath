# Phiếu góp ý Product Owner — First Playable

- Tác giả: Lan (Game Director) · Ngày: 29/12/2026
- Căn cứ: `docs/gdd/core-loop.md`, `docs/gdd/first-playable.md`, `docs/gdd/playtest-rubric-first-playable.md` (rubric gốc 3 persona, QA dùng)
- Dùng cho: Product Owner tự chơi bản build local (xem `docs/play-locally.md`) từ 29/12/2026, trước cổng First Playable 12/01/2027.
- Đây là bản **rút gọn cho 1 người chơi (PO)**, không thay thế rubric 7 câu/3 persona của QA — hai phiếu dùng chung thang điểm và pillar để số liệu so sánh được với nhau.

## Cách điền

Chơi hết 1 lượt theo đúng thứ tự Học → Luyện → Kiểm tra → Chơi (không bỏ bước), rồi chấm toàn bộ phiếu **ngay sau khi chơi xong** (không chấm giữa chừng). Mỗi câu 1–5 (1 = rất tệ, 5 = rất tốt) kèm **1 dòng lý do ngắn** — lý do là bắt buộc, kể cả khi chấm 5, để Lan biết đang đánh giá đúng chỗ.

## Phiếu (9 câu)

| #   | Giai đoạn core loop | Câu hỏi                                                                                                                          | Pillar liên quan                        | Điểm (1-5) | Lý do (1 dòng) |
| --- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ---------- | -------------- |
| 1   | **Tổng thể (cổng)**  | Cả vòng Học → Luyện → Kiểm tra → Chơi có vui, có muốn chơi tiếp sang bài/cấp kế không?                                            | Tổng thể / core loop                    |            |                 |
| 2   | Học bài              | Phần giải thích trước mỗi bài có dễ hiểu, đủ để làm bài tập ngay sau đó không cần đoán?                                           | Pillar 1 — Lộ trình dẫn đường           |            |                 |
| 3   | Học bài              | Bạn có luôn biết mình đang ở bài nào, cấp nào, và cần làm gì tiếp theo (màn Lộ trình, % hoàn thành)?                              | Pillar 1 — Lộ trình dẫn đường           |            |                 |
| 4   | Luyện bài tập        | Khi làm bài tập, phản hồi đúng/sai có rõ ràng, nhanh, và không làm bạn thấy bị trách oan (ví dụ vừa kéo quân chưa thả, đặt sai ô)? | Pillar 2 — Phản hồi tức thì, trung thực |            |                 |
| 5   | Luyện bài tập        | Gợi ý sau 2 lần sai có đúng lúc, đủ giúp mà không làm mất hứng tự nghĩ?                                                            | Pillar 3 — Luyện đúng trình độ          |            |                 |
| 6   | Kiểm tra cuối bài     | Luật cờ trong bài tập và bài kiểm tra có đúng, không có nước đi kỳ lạ hoặc bị kẹt màn hình?                                       | Pillar 4 — Chơi công bằng, đúng chuẩn   |            |                 |
| 7   | Kiểm tra rút gọn      | Độ khó có tăng dần hợp lý từ Bài 1 → 2 → 3 → bài kiểm tra rút gọn (không nhảy cóc, không lặp lại quá dễ)?                        | Pillar 3 — Luyện đúng trình độ          |            |                 |
| 8   | Trận thực hành AI     | Trận thực hành với AI mức 1 có đúng trình độ (không quá dễ/quá khó), đề nghị hòa/kết thúc ván có rõ ràng?                         | Pillar 3 + Pillar 2                     |            |                 |
| 9   | Toàn phiên            | Giao diện nói chung có đơn giản, dễ đọc, không rối — kể cả nếu bạn hình dung một người chơi là trẻ em?                            | Pillar 5 — Tối giản, mọi lứa tuổi       |            |                 |

## Lỗi / chỗ khó chịu gặp phải

Ghi theo mốc thời gian hoặc theo bước (Học bài X / Bài tập Y / Kiểm tra / Trận AI), càng cụ thể càng tốt — thao tác đã làm, điều mong đợi, điều thực tế xảy ra:

```
(PO điền tự do ở đây — có thể để trống nếu không gặp lỗi)
```

## Cách tính điểm "core loop vui" từ phiếu này

- **Điểm cổng chính thức** = điểm câu 1 do Product Owner tự chấm. Ngưỡng qua cổng: **≥ 3,5/5**, đúng tiêu chí đã chốt cho First Playable (12/01/2027).
- Câu 1 **không** lấy trung bình với các câu 2–9 — các câu đó chỉ để **chẩn đoán vì sao** câu 1 cao hay thấp, không tự chặn cổng (đúng cách tính đã dùng cho rubric QA 7 câu/3 persona, giữ hai phiếu đồng nhất).
- Nếu câu 1 ≥ 3,5 nhưng có ≥ 2 câu chẩn đoán (2–9) chấm ≤ 2/5 kèm lý do cụ thể: Minh vẫn cần xem xét, vì có thể vui tạm thời nhưng che một vấn đề sẽ lộ ra khi chơi nhiều lần hơn — không tự động qua cổng êm, ghi lại để Minh quyết.
- Câu 6 (luật cờ đúng) là câu duy nhất có ngưỡng riêng cao hơn: **≥ 4/5**, vì sai luật cờ là lỗi chặn theo Pillar 4 bất kể cảm nhận "vui" tổng thể thế nào — chấm dưới 4 ở câu này báo Minh ngay, không chờ gộp các phiếu khác.
- Khi có nhiều buổi PO tự chơi (nhiều lượt), lấy **điểm câu 1 của lượt gần nhất** làm điểm cổng — không lấy trung bình nhiều lượt, để không pha loãng một buổi chơi tệ bằng các buổi tốt trước đó; nhưng vẫn giữ lại toàn bộ phiếu cũ làm lịch sử tiến triển.
- Mục "Lỗi/chỗ khó chịu" không tính điểm — Minh chuyển thành task cho Nam/Tuấn/Hà theo đúng mức độ (S1/S2/S3 như QA đang dùng), không phải một con số trong cổng.

## Phạm vi

- Phiếu này chỉ áp dụng cho First Playable (3 bài Cấp 0 + kiểm tra rút gọn + trận thực hành AI mức 1) — không đánh giá puzzle, ghép cặp người-người, hay các cấp khác (ngoài phạm vi, chưa code).
- Không đổi pillars hay phạm vi First Playable — phiếu chỉ đo cảm nhận trên phạm vi đã chốt, không phải chỗ để đề xuất thêm tính năng.
