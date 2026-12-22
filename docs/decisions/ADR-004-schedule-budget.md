# ADR-004 — Lịch ra mắt & ngân sách (tạm chấp nhận)

- Ngày: 2026-12-01 · Người quyết: Product Owner ("ok tạm chấp nhận chi phí và dự kiến đó") · Ghi: Minh
- Căn cứ: docs/plan/schedule-budget-proposal.md
- Quyết định (TẠM, xem lại khi có báo giá thật):
  - Ra mắt 15/06/2027. Cổng: First Playable ~~29/12/2026~~ **12/01/2027 (sửa đổi 1)** · Production 26/01/2027 · Alpha 13/04/2027 · Beta 04/05/2027 · RC 25/05/2027 · Ship 15/06/2027.
  - Trần ngân sách đến ra mắt 450 triệu VND (ngoài chi phí đội và marketing). Trong đó HLV FM/IM ≤ 180 triệu, tư vấn pháp lý ≤ 120 triệu, playtest 10–20 triệu.
- Điều kiện: báo giá thật vượt trần một hạng mục → Minh báo PO trước khi cam kết. Mọi hợp đồng/chi tiền do PO ký.
- Phương án dự phòng (chưa kích hoạt): nội dung chậm > 2 tuần tại cổng Production → cấp 0–6 ra 15/06, cấp 7–9 ra 01/09/2027 (cần PO quyết).

> Ghi chú đưa vào repo (22/12/2026, Khoa): nội dung gốc ở trên chép nguyên văn từ bản Minh ghi ngày 2026-12-01; chỉ thêm đánh dấu "sửa đổi 1" ở dòng Cổng. Trước đây ADR này chưa nằm trong repo.

## Sửa đổi 1 — Dời cổng First Playable (2026-12-22)

- Ngày quyết: **2026-12-22 11:09** · Người quyết: **Product Owner**, chọn **phương án A** · Chuyển lời: Minh · Ghi: Khoa
- Bối cảnh: tiến độ trễ so với backlog v1.5 (từ 12/12 đến 22/12 chỉ merge được C3); không còn kịp cổng 29/12/2026. Khoa trình 3 phương án (A, dung hòa, B) qua Minh.
- Quyết định:
  - Cổng First Playable: **thứ Ba 12/01/2027** (thay cho 29/12/2026).
  - **Không dời thẻ nào** khỏi First Playable: giữ A6b (S1 (e), R-020), A8b (TDD §13 bước 9), B2 (R-020/R-051, GWT-R009-02).
  - Build cho Product Owner chơi local: xong cuối ngày **T2 04/01/2027**, Product Owner chơi từ **T3 05/01/2027**.
- Phương án không chọn (tra cứu): dung hòa — dời A8b, cổng T2 11/01/2027; B — dời A6b, A8b, B2, cổng T6 08/01/2027.
- Không đổi: ngày ra mắt 15/06/2027, các cổng Production/Alpha/Beta/RC/Ship, trần ngân sách.
- Hệ quả:
  - Lịch chi tiết: docs/tasks/preprod-backlog.md v1.5.2 (P1 22/12 → 04/01, P2 05/01 → 12/01) [ƯT].
  - Lịch P2 không có dự phòng cho thời gian duyệt PR (≈ 1,5 ngày [ƯT]); nếu trễ thêm, Minh báo Product Owner trước khi đổi cổng.
  - Khoảng First Playable → Production còn 2 tuần (12/01 → 26/01/2027).
