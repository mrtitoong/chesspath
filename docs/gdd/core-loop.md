# GDD — Core Loop: Học → Luyện → Chơi

- Trụ cột phục vụ: Pillar 1 (Lộ trình dẫn đường), Pillar 2 (Phản hồi tức thì, trung thực), Pillar 3 (Luyện đúng trình độ)
- R-xxx liên quan: R-001 … R-011 (xem phân bổ theo từng khâu ở mục 3)
- Trạng thái: Draft 1 — chờ Khoa xác nhận hướng kỹ thuật cho đo đạc (R-007 scheduler, R-008 rating puzzle) trước khi tính Ready.

## 1. Mục đích

Mô tả vòng lặp trải nghiệm chính của ChessPath: người học đi vào đúng điểm bắt đầu (xếp lớp), học khái niệm mới, luyện cho thành thạo, kiểm chứng qua kiểm tra/AI, rồi được nhắc ôn lại đúng lúc trước khi quay vòng — mỗi khâu gắn với R-xxx cụ thể để QA viết test case truy vết được.

## 2. Vòng lặp (1 câu)

Người học được xếp vào đúng trình độ → học một khái niệm mới → luyện bài tập/puzzle cho đến khi thành thạo → kiểm chứng bằng kiểm tra cuối cấp hoặc trận đấu thật với AI → hệ thống nhắc ôn lại đúng những gì đã quên → mở cấp/nội dung kế tiếp, lặp lại.

## 3. Sơ đồ hành động → phần thưởng → tiến bộ → hành động

```
[Xếp lớp đầu vào] --(R-005)--> [Vào đúng cấp bắt đầu]
        |
        v
   ┌─────────────────────────── VÒNG LẶP CHÍNH ───────────────────────────┐
   |                                                                       |
   v                                                                       |
[Học 1 bài] --(R-001, R-002)--> [Luyện bài tập tương tác] --(R-003)-->     |
        |                                phần thưởng: chấm đúng/sai ≤300ms|
        v                                                                 |
[Luyện puzzle tự chọn độ khó] --(R-008)--> phần thưởng: puzzle rating tăng|
        |                                                                 |
        v                                                                 |
[Kiểm tra cuối bài] -> [đủ 8–15 bài] -> [Kiểm tra cuối cấp ≥80%] --(R-004)-+
        |                                        |
        | (<80%)                                 | (≥80%)
        v                                        v
   [Làm lại bài kiểm tra]              [Mở cấp kế tiếp] ----------------->-+
                                                  |
                                                  v
                                   [Trận thực hành với AI theo cấp] --(R-009)-->
                                        phần thưởng: xác nhận đã "chơi được"
                                                  |
                                                  v
                              [Hàng chờ Ôn tập ngắt quãng: D+1, D+3, D+7] --(R-007)-->
                                   phần thưởng: xoá khỏi hàng chờ sau 2 lần đúng liên tiếp
                                                  |
                                                  v
                                      (quay lại) [Học bài kế tiếp / cấp kế tiếp]

Xuyên suốt mọi khâu: [Lưu tiến độ theo tài khoản] --(R-006)--> tiếp tục được trên trình duyệt khác
Nhánh phụ (không bắt buộc trong vòng chính):
   [Cây biến khai cuộc cá nhân] --(R-010, Could, cấp ≥5)
   [Tài khoản HLV theo dõi tiến độ] --(R-011, Could)
```

## 4. Từng khâu — luật, trạng thái, edge case, phản hồi, R-xxx, tiêu chí

### 4.1 Xếp lớp đầu vào — R-005

- **Mục đích:** đưa người đã biết chơi vào đúng cấp, tránh học lại từ đầu (phục vụ Pillar 1).
- **Luật:** ≤20 câu, ≤15 phút; kết quả xếp vào đúng 1 trong 10 cấp; các cấp thấp hơn chuyển trạng thái "đã bỏ qua" (xem docs/gdd/curriculum.md mục 3).
- **Trạng thái:** `chưa làm` → `đang làm` → `đã xếp lớp`.
- **Edge case:** người dùng bỏ giữa bài xếp lớp → lưu tiến độ câu đã làm, cho tiếp tục trong vòng 24h, sau đó phải làm lại từ đầu.
- **Phản hồi:** thanh tiến độ câu hỏi; kết thúc hiện "Bạn được xếp vào Cấp X" kèm hoạt ảnh ngắn.
- **GWT:** Given người dùng mới chọn "Tôi đã biết chơi", When hoàn thành bài xếp lớp, Then được xếp vào đúng 1 cấp và các cấp dưới đánh dấu "đã bỏ qua" (khớp R-005 trong requirements.md).

### 4.2 Học 1 bài — R-001, R-002

- **Mục đích:** truyền đạt 1 khái niệm mới theo đúng thứ tự trong khung 10 cấp (Pillar 1).
- **Luật:** 1 bài = giải thích (chữ + bàn cờ minh họa) → ≥5 bài tập tương tác → 1 bài kiểm tra cuối bài.
- **Trạng thái:** `chưa mở` (bài trước chưa xong) → `mở, chưa học` → `đang học` → `đã xong`.
- **Edge case:** người học thoát giữa phần giải thích → lưu vị trí, quay lại đúng đoạn khi mở lại bài.
- **Phản hồi:** % hoàn thành bài cập nhật theo từng bước; icon mascot xuất hiện khi hoàn thành bài (cấp 0–3).
- **GWT:** Given mở 1 bài, When đếm thành phần, Then có phần giải thích, ≥5 bài tập, 1 bài kiểm tra (khớp R-002).
- **Quyết định (Lan, 25/12 — chốt cách tính điểm bài kiểm tra cuối bài cho C10, Nam đang làm):** khi một câu hỏi trong bài kiểm tra cuối bài được trả lời nhiều lần, điểm "x/10" tính theo **lần trả lời đầu tiên** của câu đó, không tính theo lần đúng cuối cùng. Lý do theo Pillar 3 (luyện đúng trình độ): điểm phải phản ánh đúng mức nắm vững thật tại thời điểm kiểm tra để xếp đúng vào hàng ôn tập (R-007) và quyết định có đạt ≥80% để mở cấp (R-004 ở 4.5) — nếu tính lần cuối, người học có thể "thử tới khi đúng" để kéo điểm lên giả tạo, làm sai lệch cả ngưỡng mở cấp lẫn dữ liệu ôn tập. Người học vẫn được thử lại câu đó để học (không chặn thao tác), nhưng giao diện cần nói rõ câu trả lời đầu tiên đã được ghi nhận cho điểm (Pillar 2, phản hồi trung thực), tránh hiểu lầm là đổi được điểm bằng cách thử lại.

### 4.3 Luyện bài tập tương tác — R-003

- **Mục đích:** phản hồi tức thì, trung thực để hình thành kỹ năng (Pillar 2).
- **Luật:** kéo/thả hoặc bấm quân để đi; đúng → báo đúng ≤300ms và chuyển bài tập kế; sai → báo sai, cho thử lại; sau 2 lần sai hiện gợi ý.
- **Quyết định (Lan, 01/12 — xác nhận đề xuất của Khoa cho C4/exercise.schema.json, theo Pillar 2):** nước đi **bất hợp lệ** (bị bàn cờ/engine luật cờ từ chối ngay, quân không đi được tới đó) **không tính là 1 lần sai** trong bộ đếm "sau 2 lần sai hiện gợi ý" — giống nguyên tắc ở edge case dưới (rút tay giữa lúc kéo quân): chỉ tính 1 lần sai khi người học đã hoàn tất một nước đi _hợp lệ về luật_ nhưng _không phải nước đúng của bài tập_. Lý do theo Pillar 2 (phản hồi trung thực): nước bất hợp lệ thường do thao tác lỡ tay (kéo nhầm, chạm nhầm ô) hơn là hiểu sai luật hoặc chưa thấy nước đúng — tính nó là "1 lần sai" sẽ phạt oan thao tác, đẩy người học tới gợi ý sớm hơn mức cần thiết và làm sai lệch số liệu học (R-007 dựa vào số lần sai thật để xếp vào hàng ôn tập). Bàn cờ vẫn phải từ chối nước đó ngay (không thực hiện) và cho thử lại ngay, không có hoạt ảnh "sai" của bài tập — xem Phản hồi.
- **Quyết định (Lan, 21/12 — xác nhận đề xuất của Khoa, review PR #17):** áp dụng cùng nguyên tắc trên cho bài tập dùng `placePiece` (chạm ô (onSquareTap), quân lấy từ placePiece; khay thật làm sau cổng; dùng ở Bài 2/C4/C12): **đặt quân vào một ô trống nhưng không phải ô đích đúng vẫn tính là 1 lần sai**, cộng vào cùng bộ đếm "sau 2 lần sai hiện gợi ý" — vì khác với nước đi bất hợp lệ (hành động không thực hiện được), đây là một lượt thả đã hoàn tất (quân đã đặt xuống bàn) chỉ sai mục tiêu, tương đương "nước đi hợp lệ nhưng không phải nước đúng" ở trên, không phải thao tác lỡ tay bị bàn cờ từ chối. Trường hợp thả vào ô đã có quân khác (hành vi UI cụ thể — chặn thả hay thay quân — do Khoa/Nam quyết ở mức kỹ thuật) nằm ngoài câu hỏi này.
- **Quyết định (Lan, 24/12 — chọn phương án A cho nút "Gợi ý", PR #36 của Nam, giải quyết lệch giữa backlog C5 và wireframe §5.2):** "sau 2 lần sai hiện gợi ý" nghĩa là **gợi ý tự hiện ngay khi đủ 2 lần sai**, không cần người học bấm nút mới thấy (đúng hành vi đã merge ở PR #30). Nút "Gợi ý" chỉ có vai trò **cuộn tới** chỗ gợi ý đang hiện (hữu ích khi gợi ý nằm ngoài khung nhìn), không phải nút để "mở khóa"/"yêu cầu" gợi ý. Lý do theo pillars: Pillar 2 (phản hồi trung thực) — một khi người học đã đủ điều kiện nhận gợi ý (2 lần sai), hệ thống không nên giữ lại phần hỗ trợ họ đã "kiếm được" đằng sau một thao tác bấm thêm; Pillar 5 (tối giản, mọi lứa tuổi) — First Playable hướng tới người mới hoàn toàn kể cả trẻ em, thêm một bước bấm ẩn để thấy gợi ý tạo rủi ro các em không biết phải bấm gì mà không hiểu vì sao bị kẹt. Gợi ý tự hiện không tước quyền tự thử tiếp của người học (Pillar 3) vì gợi ý chỉ là mũi tên hiện thêm trên bàn — không ép họ phải đi theo, họ vẫn có thể bỏ qua và tự thử nước khác. **Không chọn B** (nút phải bấm mới hiện gợi ý) vì phải sửa lại hành vi PR #30 đã merge, rủi ro không cần thiết gần cổng 12/01 mà lợi ích (thêm 1 bước chủ động) không rõ hơn hành vi hiện tại. **Không chọn C** (bỏ nút) vì nút cuộn-tới vẫn có ích khi gợi ý ở ngoài màn hình, không có hại gì khi giữ lại.
- **Quyết định (Lan, 23/12 — xác nhận đọc của Khoa, chốt điểm để ngỏ ở trên, đã khớp code PR #24):** với bài `placePiece` (`onSquareTap`), **chạm vào ô đã có quân khác không tính là 1 lần sai** — hệ thống trả "rejected" (không đặt được), không phải phản hồi sai. Lý do: đặt quân vào ô đã có quân là hành động **không thể hoàn tất** (không có chỗ trống để đặt xuống), giống hệt nước đi bất hợp lệ ở quyết định 01/12 phía trên — không phải "đặt xuống rồi nhưng sai ô" như quyết định 21/12 (ô trống, sai đích). Phản hồi khi chạm ô có quân: trung tính, không dùng hiệu ứng/màu "sai", không cộng vào bộ đếm lần sai.
- **Trạng thái:** mỗi bài tập: `chưa làm` → `đúng` / `sai, còn thử lại` / `sai, đã hiện gợi ý` → `hoàn thành`.
- **Edge case:** người học rút tay giữa lúc kéo quân (chưa thả) → không chấm là một lượt đi; chỉ chấm khi quân đã thả vào ô đích (theo Pillar 2, tránh báo sai oan). _(Chỉ áp dụng cho bài `move` kéo-thả quân trên bàn; bài `placePiece` dùng `onSquareTap` không có thao tác kéo-thả nên không có edge case này — xem quyết định 21/12 ở trên.)_
- **Phản hồi:** hiệu ứng màu + âm thanh ngắn phân biệt đúng/sai; gợi ý hiện bằng mũi tên trên bàn cờ, không hiện lời giải đầy đủ ngay. Nước bất hợp lệ: quân tự trả về ô cũ (hoặc không nhấc lên được khi bấm-để-đi) kèm phản hồi ngắn riêng, trung tính — không dùng hiệu ứng/màu "sai" của `feedback_wrong` (để không trộn với số lần sai thật).
- **GWT:** Given thế cờ bài tập, When đi nước đúng, Then báo đúng trong ≤300ms và chuyển bước kế; When đi nước sai (hợp lệ về luật nhưng không phải nước đúng), Then báo sai và cho thử lại, sau 2 lần sai hiện gợi ý (khớp R-003); When đi nước bất hợp lệ (quân không đi được tới ô đó theo luật cờ), Then bàn cờ từ chối ngay, cho thử lại, và **không** cộng vào bộ đếm lần sai.

### 4.4 Luyện puzzle tự chọn độ khó — R-008

- **Mục đích:** luyện chiến thuật đúng vùng thách thức cá nhân, độc lập với lộ trình chính (Pillar 3).
- **Luật:** kho ≥3.000 puzzle ở bản 1.0, có rating puzzle riêng; puzzle được chọn trong khoảng rating hiện tại ±100.
- **Trạng thái:** rating puzzle cá nhân tăng/giảm theo kết quả từng puzzle (hệ số cập nhật — thông số cụ thể cần Khoa/Nam xác nhận, xem mục 6).
- **Edge case:** người học có rating puzzle rất thấp hoặc rất cao, không đủ puzzle trong khoảng ±100 → mở rộng dần khoảng (tương tự cơ chế mở rộng ghép cặp ở R-030) để luôn có bài phù hợp.
- **Phản hồi:** hiện rating puzzle thay đổi (+/-) ngay sau mỗi lượt; biểu đồ tiến bộ rating theo thời gian trong hồ sơ.
- **GWT:** Given người học có puzzle rating 1200, When mở Luyện puzzle, Then bài được chọn trong khoảng 1100–1300 (khớp R-008).

### 4.5 Kiểm tra cuối cấp (mở khóa tuần tự) — R-004

- **Mục đích:** cổng chất lượng trước khi cho qua cấp (Pillar 1) — "qua cấp" phải có nghĩa thật.
- **Luật:** sau khi hoàn thành toàn bộ 8–15 bài của cấp, làm bài kiểm tra tổng; ≥80% đúng mới mở cấp sau.
- **Trạng thái:** `chưa đủ điều kiện` (chưa xong hết bài) → `đủ điều kiện, chưa làm` → `đã làm, <80%` → `đã làm, ≥80% → mở cấp kế`.
- **Edge case:** đạt 79% → cấp sau vẫn khóa nhưng được làm lại không giới hạn số lần, không có thời gian chờ bắt buộc (tránh phá hỏng động lực, theo Pillar 2).
- **Phản hồi:** hiệu ứng mở khóa + âm thanh khi đạt ≥80%; khi <80% hiện rõ những chủ đề làm sai nhiều nhất để biết ôn lại gì.
- **GWT:** Given người học đạt 79% bài kiểm tra cấp 2, Then cấp 3 vẫn khóa; Given đạt 80%, Then cấp 3 mở trong ≤1s (khớp R-004).

### 4.6 Trận thực hành với AI theo cấp — R-009

**Nguồn sự thật chính thức: docs/gdd/first-playable.md §4 và requirements.md v0.4 (R-009).** Bản suy luận từ R-020 trước đây trong mục này đã được thay thế để tránh 2 nguồn khác nhau (nguyên tắc studio #7). Tóm tắt (không lặp lại chi tiết — xem file nguồn khi cần số đo chính xác):

- **Mục đích:** xác nhận kỹ năng học được dùng được trong một ván cờ thật, không chỉ bài tập rời rạc (cầu nối Học → Chơi).
- **Luật:** mỗi cấp có AI ở độ mạnh tương ứng cấp đó (thang 10 mức của R-020: ~400–2400 ELO ước lượng); không hàng chờ, chờ ≤1s khi engine đã sẵn sàng; không chặn mở cấp (khác R-004), không tính rating (R-033), chỉ vào lịch sử ván (R-052) khi người học chọn "Lưu ván"; ván thực hành tự động hòa ở 3 lần lặp/50 nước (D4, ván thường).
- **Trạng thái:** `chưa thử` / `đã thử` / `số ván đã chơi ở mức này`.
- **Edge case — ngưỡng "nhiều ván liên tiếp" (đã chốt, trả lời Q-TP2 từ Hà):** người học thắng **3 ván liên tiếp** (không tính ván hòa/thua/thoát giữa chừng — các kết quả này đưa bộ đếm về 0) ở cùng mức AI → hiện gợi ý tăng mức 1 lần, không tự động tăng; nếu tiếp tục ở mức đó và thắng thêm 3 ván liên tiếp nữa, gợi ý lại. Chi tiết đầy đủ: docs/gdd/first-playable.md §4.
- **Quyết định (Lan, 25/12 — hành vi từ chối hòa khi `alwaysAcceptDraw=false`, áp dụng cho mức AI 2+ chưa triển khai, không đổi mức 1 First Playable):** tạm chọn **phương án A** — AI luôn từ chối lời đề nghị hòa kèm thông báo rõ ràng, cho tới khi mức 2 (B3b) thực sự được triển khai. Lý do: Pillar 5 (tối giản) và nguyên tắc studio #5 (làm nhỏ) — xây luật "nhận hòa khi thế ngang hoặc đang thua" (phương án B) cần một cách đánh giá thế cờ chưa có đặc tả, mà chưa có yêu cầu thật nào cần nó trước khi mức 2 tồn tại; Pillar 2 (phản hồi trung thực) — từ chối rõ ràng, có lý do hiển thị, dễ hiểu hơn một luật ẩn mà người học không thấy được vì sao AI nhận/từ chối, tránh cảm giác máy chơi tùy tiện. Khi triển khai mức 2 thật, có thể cân nhắc lại phương án B bằng cách dùng trực tiếp `scoreCp` engine đã có sẵn (không cần xây hệ thống đánh giá mới) — đó là quyết định của lúc đó, chưa chốt ở đây. Mức 1 (`alwaysAcceptDraw=true`, GWT-R009-07 ở first-playable.md) không bị ảnh hưởng.
- **Phản hồi:** sau ván, màn tổng kết ngắn (thắng/thua/hòa), 2 nút "Chơi lại"/"Về Lộ trình"; gợi ý "Phân tích ván" (R-022) chỉ áp dụng ngoài phạm vi First Playable.
- **GWT chính thức:** xem GWT-R009-01 đến GWT-R009-05 trong docs/gdd/first-playable.md §4 — không chép lại ở đây để tránh lệch khi 1 trong 2 file được sửa sau này.

### 4.7 Ôn tập lặp lại ngắt quãng — R-007

- **Mục đích:** chống quên, đưa người học quay lại đúng lúc với đúng bài đã sai (đóng vòng lặp, kéo người dùng trở lại).
- **Luật:** bài tập làm sai quay lại hàng chờ Ôn tập vào ngày D+1, D+3, D+7; ra khỏi hàng chờ khi làm đúng 2 lần liên tiếp.
- **Trạng thái:** mỗi mục ôn tập: `chờ D+1` → `chờ D+3` → `chờ D+7` → `đã thuộc` (ra khỏi hàng chờ); sai ở bất kỳ mốc nào → quay lại `chờ D+1` (tính lại từ đầu chu kỳ).
- **Edge case:** người học không mở app trong nhiều ngày, mục ôn tập quá hạn → hiện tất cả mục quá hạn ngay khi mở lại, không dồn thành một bài kiểm tra bắt buộc (để không tạo cảm giác bị phạt).
- **Phản hồi:** mục "Ôn tập" trên trang chủ hiện số lượng mục đang chờ (badge); làm xong một mục có hiệu ứng "đã ôn" nhẹ, khác với hiệu ứng "bài mới".
- **GWT:** Given bài tập sai ngày D, Then xuất hiện trong mục Ôn tập ngày D+1, D+3, D+7 đến khi đúng 2 lần liên tiếp (khớp R-007).

### 4.8 Lưu tiến độ theo tài khoản — R-006 (xuyên suốt)

- **Mục đích:** vòng lặp không bị gãy khi đổi thiết bị/trình duyệt — điều kiện tiên quyết để mọi khâu trên "nhớ" người học.
- **Luật:** mọi trạng thái ở mục 4.1–4.7 (cấp đang học, rating puzzle, hàng chờ ôn tập, lịch sử ván) gắn với tài khoản, không gắn với trình duyệt/thiết bị.
- **GWT:** Given hoàn thành bài 3 trên máy A, When đăng nhập máy B, Then bài 3 hiện "đã xong" (khớp R-006).

### 4.9 Nhánh phụ, ngoài vòng lặp chính

- **Cây biến khai cuộc cá nhân — R-010 (Could, cấp ≥5):** không bắt buộc để tiến bộ; là nội dung mở rộng cho người học muốn đi sâu khai cuộc.
- **Tài khoản HLV — R-011 (Could):** lớp quan sát/giao bài phía trên vòng lặp cá nhân; không thay đổi cách vòng lặp chạy cho từng học viên, chỉ thêm góc nhìn cho HLV.

## 5. Vì sao đây là một vòng lặp "học → luyện → chơi", không chỉ "học"

- **Học** (4.2) tạo kiến thức mới.
- **Luyện** (4.3, 4.4) biến kiến thức thành phản xạ, có phản hồi tức thì (Pillar 2) và đúng độ khó cá nhân (Pillar 3).
- **Chơi** (4.6, và R-030 ghép cặp người-người ngoài phạm vi file này) là nơi kiểm chứng thật, tạo động lực để quay lại Học.
- **Ôn tập** (4.7) là cơ chế giữ chân và chống quên, biến vòng lặp một lần thành vòng lặp lặp lại — đây là phần tạo "core loop" thật sự có khả năng giữ người dùng quay lại nhiều ngày, không chỉ một lần dùng xong là nghỉ.

## 6. Câu hỏi / rủi ro cần xác nhận thêm (không tự quyết — ghi lại theo nguyên tắc 10)

- **Công thức cập nhật rating puzzle (R-008)** chưa có số cụ thể (hệ số K, cách chọn puzzle khi mở rộng khoảng) — cần Khoa/Nam đề xuất thông số kỹ thuật, Lan duyệt theo game feel (độ dốc tăng/giảm rating không được gây nản).
- **R-007 (ôn tập ngắt quãng) là Should, chưa phải Must** — nếu lịch triển khai bản 1.0 phải cắt giảm, đây là ứng viên bị hoãn đầu tiên; nhưng theo Pillar 1/2, đề nghị giữ ít nhất bản rút gọn (chỉ D+1) vì đây là phần giữ chân người dùng quay lại — cần Minh/Product Owner xác nhận nếu phải cắt.
- **R-009 không có tiêu chí Given/When/Then riêng trong requirements.md v0.2** (chỉ có mô tả 1 dòng) — đã bổ sung cách vận hành ở mục 4.6 dựa trên suy luận từ R-020; cần Minh xác nhận lại với Product Owner để chốt chính thức vào bản requirements kế tiếp.
