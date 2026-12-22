# ADR-002 — Giấy phép engine cờ (Stockfish WASM, GPLv3) và mã nguồn client

- Ngày: 2026-12-01 · Người đề xuất: Khoa (Technical Director) · Trạng thái: **ĐÃ CHẤP NHẬN phương án A** — Product Owner duyệt ngày 2026-12-01 cùng cổng Greenlight (ghi trong ADR-003, Minh chuyển). Điều kiện 1 (tư vấn pháp lý xác nhận) **vẫn mở**, phải xong trước cổng Production
- Liên quan: R-020, R-022, R-009, R-023, R-035, RK-05 · Xem thêm docs/tech/feasibility.md §2

## Bối cảnh

- R-020 (Must) yêu cầu AI chạy **trong trình duyệt** bằng Stockfish bản WASM (GPLv3). R-022 (phân tích ván) cũng sẽ dùng engine này.
- Khi trình duyệt tải file `.js/.wasm` của Stockfish về máy người dùng là ta **phân phối (convey)** chương trình GPLv3 → phải tuân thủ GPLv3 cho phần Stockfish: kèm giấy phép, cung cấp mã nguồn tương ứng (Corresponding Source) của đúng bản đã phát hành, công bố mọi sửa đổi.
- Câu hỏi then chốt: GPLv3 có "lan" sang mã client của ChessPath hay không. Theo FAQ của FSF, hai chương trình giao tiếp qua cơ chế kiểu pipe/socket/dòng lệnh, trao đổi dữ liệu không gắn với cấu trúc nội bộ, thường được xem là **hai chương trình riêng** (tập hợp — "aggregate"); còn liên kết vào cùng không gian địa chỉ/bundle, gọi hàm nội bộ thì là **một tác phẩm kết hợp** và toàn bộ phải theo GPL. Web Worker trao đổi chuỗi UCI qua `postMessage` gần với trường hợp thứ nhất, nhưng **chưa có án lệ** — đây là diễn giải, cần luật sư xác nhận.
- Lưu ý liên đới: một số thư viện cờ phổ biến cũng là GPL-3.0 (chessground, chessops — theo hiểu biết, cần xác minh lại). Nếu ta liên kết chúng vào bundle thì client **chắc chắn** thành tác phẩm kết hợp GPL. Vì vậy chọn thư viện giấy phép dễ dãi (xem feasibility §2).

## Các phương án

### A. Client đóng nguồn + Stockfish WASM là chương trình riêng trong Web Worker (khuyến nghị)

- Stockfish dùng **bản không sửa đổi** (vd. build của dự án stockfish.js/lichess, đúng tag phát hành), phục vụ như file tĩnh riêng (`/engine/stockfish-<ver>.js|.wasm|.nnue`), **không** đưa vào bundle của webpack/Vite, không import hàm nội bộ.
- Giao tiếp duy nhất: chuỗi UCI qua `postMessage` (module `EngineAdapter` phía client).
- Tuân thủ GPLv3 cho phần engine: trang "Giấy phép mã nguồn mở" liệt kê Stockfish + bản GPLv3 đầy đủ; liên kết tới mã nguồn đúng phiên bản và script build; lưu bản sao nguồn trên hạ tầng của ta (không chỉ dựa link bên thứ ba); nếu sau này sửa engine (vd. thêm cơ chế làm yếu) thì công bố bản sửa dưới GPLv3.
- Ưu: giữ được mã client/nội dung riêng; đáp ứng đúng R-020; chi phí server 0 cho AI.
- Nhược: rủi ro diễn giải pháp lý (thấp–trung bình); ràng buộc kỹ thuật: logic làm yếu ở mức ~400–1300 ELO phải viết **bên ngoài** engine (trong client của ta, dựa trên MultiPV/độ sâu), không vá vào Stockfish nếu muốn giữ đơn giản.

### B. Mở nguồn toàn bộ client theo GPLv3 (hoặc AGPLv3)

- Ưu: an toàn pháp lý nhất; được dùng tự do cả chessground/chessops (GPL) nếu muốn.
- Nhược: đối thủ có thể sao chép client. Backend vẫn đóng được (GPL không áp dụng cho mã chỉ chạy trên server). Nội dung bài học/puzzle trong `data/*.json` là dữ liệu tác phẩm riêng, có thể cấp phép riêng — nhưng cần luật sư xác nhận ranh giới. Ảnh hưởng mô hình kinh doanh freemium (R-057) ở mức thấp vì giá trị nằm ở nội dung + dịch vụ, nhưng là quyết định kinh doanh của Product Owner.

### C. Chạy Stockfish trên server, client chỉ nhận nước đi

- Ưu: không phân phối engine → không có nghĩa vụ GPL với client.
- Nhược: **trái R-020** ("chạy trong trình duyệt") → đổi phạm vi, phải Product Owner duyệt; chi phí CPU server rất lớn ở 5.000 CCU (ước tính hàng chục vCPU cho chơi AI + phân tích R-022); tăng độ trễ. Không khuyến nghị.

(Loại: thay Stockfish bằng engine giấy phép dễ dãi — chưa tìm thấy engine WASM đủ mạnh tới ~2400 và ổn định; nếu cần sẽ đánh giá thành phương án riêng.)

## Đề xuất

**Phương án A**, kèm điều kiện:

1. Tư vấn pháp lý xác nhận diễn giải "chương trình riêng" trước cổng Pre-production → Production (không chặn Greenlight).
2. Lint/CI kiểm tra: bundle client không chứa mã Stockfish/chessground/chessops; kiểm giấy phép mọi dependency (`license-checker` trong CI, danh sách cho phép: MIT, BSD, Apache-2.0, ISC, CC0).
3. Nếu luật sư không chấp nhận A → chuyển sang B (không đổi kiến trúc, chỉ đổi giấy phép repo client); C chỉ khi Product Owner đổi R-020.

## Hệ quả

- Kiến trúc: module `EngineAdapter` (UCI qua Web Worker) là ranh giới duy nhất với engine; ghi vào docs/tdd.md khi viết.
- Thêm trang giấy phép mã nguồn mở vào phạm vi UI (không phải yêu cầu mới, là nghĩa vụ tuân thủ — báo Minh để đưa vào backlog).
- Anti-cheat (R-035) chạy Stockfish native trên server: không phân phối → không phát sinh nghĩa vụ công bố mã server (Stockfish là GPL, không phải AGPL).

> Ghi chú đưa vào repo (22/12/2026, Khoa): nội dung chép nguyên văn từ bản đề xuất 01/12; chỉ cập nhật dòng Trạng thái theo quyết định Product Owner 01/12 (ADR-003). Thực thi kỹ thuật hiện có: TDD §8 (EngineAdapter), §13.1 (license-check chặn GPL/AGPL/LGPL và tên gói `chessground`, `chessops`, `stockfish` trong `apps/web`).
