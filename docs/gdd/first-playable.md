# GDD — First Playable: Cấp 0, Bài 1–3 (vòng lặp Học → Luyện → Chơi trọn vẹn)

- Trụ cột phục vụ: Pillar 1 (Lộ trình dẫn đường), Pillar 2 (Phản hồi tức thì, trung thực), Pillar 5 (Tối giản, truy cập mọi nơi)
- R-xxx liên quan: R-001, R-002, R-003, R-004, R-009, R-020, R-051, R-053, R-054
- Căn cứ: requirements.md v0.3, ADR-003 (Greenlight = Go; D4 — ván thường tự động hòa ở lặp 3 lần/50 nước — **áp dụng** cho Trận thực hành AI ở mục 4, vì đây là một ván thường chứ không phải ván giải; xem mục 4 và GWT-R009-05. _(Sửa 1/5 theo review Hà: câu cũ ở đây ghi "không áp dụng", mâu thuẫn với mục 4 — đã sửa cho khớp.)_)
- Mục tiêu cổng: đủ để chơi thử trọn vòng Học→Luyện→Chơi; Playtest Review đo core loop vui ≥3,5/5 (theo brief Minh)
- Trạng thái: Draft 1 — nội dung bài học sẵn sàng để Khoa ra schema JSON; **chưa qua HLV FM/IM duyệt** (R-059 áp dụng từ cấp 4, Cấp 0 không bắt buộc duyệt HLV nhưng nên để Hà kiểm tra sự thật cờ vua trước khi code)
- Dữ liệu tách khỏi code: toàn bộ FEN, nước đúng, văn bản ở mục 2–3 viết theo dạng có thể chuyển thẳng sang JSON (xem khung dữ liệu ở cuối mục 2).

**Ghi chú về ánh xạ bài học:** docs/gdd/curriculum.md (đã duyệt cùng pillars) liệt kê 12 chủ đề cho Cấp 0. Để 3 bài đầu đều có bài tập "nước đi" thật trên bàn cờ (không chỉ nhận diện ô), file này giữ đúng thứ tự chủ đề 1–2–3 của curriculum.md (Bàn cờ → Cách đặt quân → Quân Vua) làm Bài 1–2–3, nhưng mở rộng Bài 1 với kiểu bài tập "chạm đúng ô" (một dạng của R-003 "bấm quân/bấm ô để đi"). Không đổi phạm vi hay thứ tự chủ đề đã có — chỉ là chi tiết hóa. Khi Nam/Khoa lên schema, đồng bộ lại số bài còn lại (4–12) của Cấp 0 theo cùng khung.

---

## 1. Màn Lộ trình (R-001, R-004)

### Luật

- Hiện đủ 10 thẻ cấp (Cấp 0 → Cấp 9), đúng khung đã duyệt ở docs/gdd/curriculum.md.
- Ở bản First Playable: **chỉ Cấp 0 ở trạng thái "mở"**; Cấp 1–9 ở trạng thái "khóa" (icon khóa, mờ, không bấm vào học được) — vì nội dung Cấp 1–9 chưa được viết ở giai đoạn này, đúng phạm vi tối thiểu.
- Thẻ Cấp 0 hiển thị: tên "Cấp 0 — Làm quen", khoảng ELO "0 → 350", số bài "3/12" (chỉ 3 bài đầu có nội dung ở First Playable — phần còn lại hiện "đang soạn", không phải lỗi), % hoàn thành cá nhân.

### Thông số

| Thông số                                 | Giá trị                        |
| ---------------------------------------- | ------------------------------ |
| Số cấp hiển thị                          | 10                             |
| Số cấp mở ở First Playable               | 1 (Cấp 0)                      |
| Số bài có nội dung thật ở First Playable | 3 (trên tổng 12 bài của Cấp 0) |

### Trạng thái

`Khóa` (Cấp 1–9) · `Mở, chưa bắt đầu` / `Đang học` / `Đã qua kiểm tra rút gọn` (Cấp 0).

### Edge case

- Người dùng bấm vào thẻ Cấp 1–9 (đang khóa) → không chuyển màn, hiện tooltip ngắn "Cấp này sẽ mở khi bạn hoàn thành Cấp 0" (không phải thông báo lỗi, giữ đúng tinh thần Pillar 2 — trung thực, không làm người dùng hoảng).
- Cấp 0 hiện "3/12 bài" thay vì "12/12" — không gây hiểu nhầm là lỗi đếm; nhãn phụ nhỏ "(bản thử)" cạnh số bài trong giai đoạn First Playable, bỏ nhãn này khi đủ 12 bài ở bản sau.

### Phản hồi

- Thẻ khóa: icon khóa xám, không có hiệu ứng hover ngoài tooltip.
- Thẻ Cấp 0: thanh % hoàn thành cập nhật realtime sau mỗi bài; khi qua bài kiểm tra rút gọn (mục 3), thẻ chuyển sang có dấu check + hiệu ứng ánh sáng ngắn (<1s).

### Tiêu chí chấp nhận

- **GWT-FP-01 (R-001):** Given người dùng mở trang Lộ trình, When trang tải xong, Then hiện đủ 10 thẻ cấp, Cấp 0 ở trạng thái mở, Cấp 1–9 ở trạng thái khóa, mỗi thẻ hiển thị khoảng ELO và số bài.
- **GWT-FP-02 (R-004):** Given người dùng bấm vào thẻ Cấp 1 khi đang khóa, Then không chuyển màn và hiện tooltip giải thích lý do khóa trong ≤300ms.

---

## 2. Ba bài đầu của Cấp 0 — nội dung đầy đủ (R-002, R-003)

Khung dữ liệu chung cho mỗi bài tập (để Khoa chuyển thành JSON schema):

```
{
  "id": string,
  "fen": string,            // thế cờ FEN hiển thị khi bài tập bắt đầu
  "prompt": string,         // câu hỏi/yêu cầu, tiếng Việt, cho trẻ 7+
  "type": "click_square" | "move" | "true_false",
  "correct": string,        // ô đích, nước đi UCI (vd "e4f5"), hoặc "true"/"false"
  "hint_after_2_wrong": string,
  "feedback_correct": string,
  "feedback_wrong": string
}
```

**Quy ước "đủ 2 Vua" (sửa 3/5 theo review Hà + quyết định Minh hướng (b); CHỐT theo TDD v1.2 §15.1.1 — Khoa, 01/12, thay cho đề xuất "ẩn Vua phụ" còn mở ở bản trước):** mỗi bài tập gắn 1 `boardMode`:

- `standard` (luật cờ đầy đủ — dùng cho bài tập `move` cần kiểm tính hợp lệ nước đi): FEN **phải** đủ 2 Vua. Nếu 1 Vua không liên quan nội dung bài ("Vua phụ"), đặt ở góc cố định **a8** (Đen) và/hoặc **h1** (Trắng) — chọn góc không trùng ô mục tiêu, không gây chiếu, không cản nước đúng. **Vua phụ hiện trên bàn cờ như một quân bình thường, không ẩn/không làm mờ** (Khoa chốt: không áp dụng đề xuất ẩn ở bản trước).
- `teaching` (không kiểm luật cờ — dùng cho bài tập nhận diện ô/đặt quân rời, không có nước đi cần hợp lệ): **không bắt buộc đủ 2 Vua**, FEN có thể trống hoàn toàn hoặc chỉ có đúng (các) quân liên quan bài tập đó.

Áp dụng cụ thể (TDD v1.2 §15.1.1, **câu 1 Bài 2 sửa theo TDD v1.7 §15.1.1** — Khoa phát hiện khi review PR #5, xem chi tiết ở mục 7): Bài 1 — toàn bộ 6 bài tập + 3 câu kiểm tra cuối bài dùng `teaching`, bàn trống `8/8/8/8/8/8/8/8 w - - 0 1` (không còn Vua phụ — bài học chưa giới thiệu quân Vua, nên bàn trống là đúng, không cần ẩn gì cả). Bài 2 — **toàn bộ câu 1–6 dùng `teaching`** (câu 1 không còn dùng `standard`/`h1e1`: đổi thành đặt quân từ khay bằng `placePiece`, giống cơ chế câu 2–6, không có Vua phụ vì FEN câu 1 không có Vua Trắng trên bàn). Bài 3 — toàn bộ dùng `standard` (Vua phụ hiện như quân thường).

_(Mở rộng suy ra của Lan, chưa có trong TDD v1.2 — Khoa xác nhận lại:_ 3 câu kiểm tra cuối bài của Bài 2 có cùng dạng bài tập với câu 2–6 (đặt quân rời/nhận diện hàng, không có nước đi cần hợp lệ) nên cũng dùng `teaching` theo cùng logic — không phải quyết định riêng của Khoa.)

**Quyết định (Lan, 22/12 — xác nhận đề xuất tạm thời của Khoa cho First Playable, chưa có khay quân ngoài bàn):** **Đồng ý phương án `onSquareTap`** thay khay kéo-thả, với 2 điều kiện để giữ đúng Pillar 2 (phản hồi trung thực) và không đổi nghĩa dữ liệu bài tập:

1. Quân cần đặt vẫn lấy từ field `placePiece` có sẵn trong JSON bài tập (không hỏi người học chọn loại quân) — mỗi bước `placePiece` trong First Playable chỉ có đúng 1 loại quân mục tiêu, nên chạm ô không gây mơ hồ "chạm để đặt quân gì".
2. Khi chạm đúng ô: hiện ngay quân đó tại ô (feedback_correct) — người học thấy kết quả thật, không chỉ dấu ✓ trừu tượng. Khi chạm sai ô (ô hợp lệ nhưng không phải `correct`): **không** để lại quân sai trên bàn (trả về trạng thái trống ngay, phản hồi trung tính "sai, thử lại" — cùng kiểu với nước đi sai), và tính là 1 lần sai theo đúng cơ chế vừa chốt ở `core-loop.md` §4.3 (đặt sai ô vẫn cộng vào ngưỡng 2 lần sai).

Lý do: đây là First Playable, mỗi bài tập `placePiece` chỉ cần 1 quân/bước (xem mục 2), nên bỏ khay vật lý không mất thông tin — đúng Pillar 5 (Tối giản, không xây UI kéo-thả phức tạp cho thứ chưa cần). Khay quân thật (nhiều loại quân cùng lúc, cần chọn trước khi đặt) để lại thành thẻ backlog làm sau cổng, đúng khi First Playable mở rộng sang bài có >1 loại quân cần đặt đồng thời.

- **GWT (xác nhận):** Given bài tập `placePiece` chưa có khay ngoài bàn, When người học chạm vào 1 ô trên bàn, Then hệ thống đặt thử quân chỉ định trong `placePiece` vào ô đó; nếu đúng `correct` thì hiện quân + feedback_correct trong ≤300ms, nếu sai thì không giữ quân trên bàn, hiện feedback trung tính "sai, thử lại" và cộng 1 vào bộ đếm lần sai (ngưỡng gợi ý sau 2 lần, theo `core-loop.md` §4.3).

### Bài 1 — "Bàn cờ: hàng, cột, ô sáng/ô tối"

**Giải thích (cho trẻ 7+):**

> Bàn cờ vua có 64 ô vuông nhỏ. Có 8 hàng ngang và 8 cột dọc. Ô có hai màu, sáng và tối, xếp xen nhau như ô vuông caro. Mỗi ô có một cái tên. Chữ cái (a đến h) chỉ cột. Số (1 đến 8) chỉ hàng. Ví dụ ô "e4" là cột e, hàng 4.

**FEN minh họa (`boardMode: teaching` — bàn cờ trống hoàn toàn để nhìn rõ lưới ô, không có Vua phụ theo quyết định TDD v1.2 §15.1.1):** `8/8/8/8/8/8/8/8 w - - 0 1`

**Bài tập (6, ≥5 theo yêu cầu):**

1. `prompt`: "Chạm vào ô e4." · `type`: click_square · `correct`: "e4" · `hint`: "Cột e là cột thứ 5 tính từ bên trái. Hàng 4 là hàng thứ 4 tính từ dưới lên." · `feedback_correct`: "Đúng rồi! Đây là ô e4." · `feedback_wrong`: "Chưa đúng, thử lại nhé!"
2. `prompt`: "Chạm vào ô a1." · `correct`: "a1" · `hint`: "Ô a1 ở góc dưới bên trái của bàn cờ." · `feedback_correct`: "Chính xác, góc dưới trái là a1!" · `feedback_wrong`: "Gần rồi, thử lại xem!"
3. `prompt`: "Chạm vào ô h8." · `correct`: "h8" · `hint`: "Cột h là cột cuối bên phải. Hàng 8 là hàng trên cùng." · `feedback_correct`: "Tuyệt vời, đúng ô h8!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!"
4. `prompt`: "Chạm vào ô d4." · `correct`: "d4" · `hint`: "d4 nằm ngay giữa bàn cờ, lệch một chút sang trái." · `feedback_correct`: "Giỏi lắm, đúng d4!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!"
5. `prompt`: "Chạm vào ô c6." · `correct`: "c6" · `hint`: "Cột c là cột thứ 3. Hàng 6 gần phía trên." · `feedback_correct`: "Đúng rồi, đó là c6!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!"
6. `prompt`: "Ô e4 có màu sáng hay màu tối? Chạm vào đáp án đúng." · `type`: true_false (hiện 2 nút "Sáng"/"Tối") · `correct`: "Sáng" · `hint`: "Đếm từ góc a1 (màu tối), các ô đổi màu xen kẽ mỗi ô một bên." · `feedback_correct`: "Đúng, e4 là ô sáng!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!"

**Bài kiểm tra cuối bài (3 câu, không chặn tiến độ — chỉ đưa câu sai vào hàng ôn tập R-007 sau này; sửa 5/5 theo review Hà — liệt kê đủ; `boardMode: teaching`, FEN giống minh họa `8/8/8/8/8/8/8/8 w - - 0 1`):**

1. `prompt`: "Chạm vào ô f3." · `type`: click_square · `correct`: "f3" · `hint`: "Cột f là cột thứ 6 tính từ bên trái. Hàng 3 gần phía dưới." · `feedback_correct`: "Đúng rồi, đó là f3!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!"
2. `prompt`: "Chạm vào ô b7." · `correct`: "b7" · `hint`: "Cột b là cột thứ 2. Hàng 7 gần phía trên." · `feedback_correct`: "Chính xác, đó là b7!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!"
3. `prompt`: "Ô g5 có màu sáng hay màu tối? Chạm vào đáp án đúng." · `type`: true_false (hiện 2 nút "Sáng"/"Tối") · `correct`: "Tối" · `hint`: "Tổng vị trí cột+hàng chẵn thì ô tối, lẻ thì ô sáng. Cột g là số 7, hàng 5, tổng 12 (chẵn) → tối." · `feedback_correct`: "Đúng rồi, g5 là ô tối!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!"

### Bài 2 — "Cách đặt quân cờ ban đầu"

**Giải thích (cho trẻ 7+):**

> Trước khi chơi, mỗi bên xếp 16 quân vào 2 hàng gần mình. Hàng quân to (Xe, Mã, Tượng, Hậu, Vua) đứng ở hàng 1 (Trắng) và hàng 8 (Đen), theo đúng thứ tự: Xe - Mã - Tượng - Hậu - Vua - Tượng - Mã - Xe. Hàng Tốt đứng ở hàng 2 (Trắng) và hàng 7 (Đen).

**FEN minh họa (thế cờ ban đầu đầy đủ):** `rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1`

**Bài tập (6; bài tập 1 sửa theo TDD v1.7 §15.1.1 — Khoa phát hiện khi review PR #5: bản `standard`/`h1e1` dùng nước kiểm luật nhưng Vua chỉ đi 1 ô nên nước không hợp lệ, bài không giải được; đổi về cơ chế "kéo quân ngoài bàn" `placePiece` giống bài tập 2–6, type vẫn `move`):**

1. `fen`: `4k3/pppppppp/8/8/8/8/PPPPPPPP/8 w - - 0 1` · `boardMode`: teaching (không có Vua Trắng trên bàn — Vua lấy từ khay ngoài bàn qua `placePiece`, không cần Vua phụ) · `prompt`: "Đặt Vua Trắng vào đúng ô ban đầu." · `type`: move · `placePiece`: "K" · `correct`: "e1" · `hint`: "Vua Trắng luôn đứng ở hàng 1, ngay giữa, cạnh Hậu, tại ô e1." · `feedback_correct`: "Đúng rồi, Vua Trắng ở đúng ô e1!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!"
2. `fen`: `4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1` · `boardMode`: teaching _(điền chỗ trống — chưa có ở bản trước; Vua 2 bên đứng đúng ô thật e1/e8 + Tốt đầy đủ hàng 2/7, vì bài này chính là dạy vị trí ban đầu, không phải "Vua phụ" theo quy ước mục đầu)_ · `prompt`: "Đặt Hậu Trắng vào đúng ô ban đầu." · `correct`: "d1" · `hint`: "Hậu đứng cạnh Vua, về phía cột d." · `feedback_correct`: "Chính xác, Hậu Trắng ở d1!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!"
3. `fen`: `4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1` · `boardMode`: teaching · `prompt`: "Đặt Xe Trắng (bên trái) vào đúng ô ban đầu." · `correct`: "a1" · `hint`: "Xe luôn đứng ở 2 góc của hàng 1." · `feedback_correct`: "Đúng rồi, Xe ở a1!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!"
4. `fen`: `4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1` · `boardMode`: teaching · `prompt`: "Đặt Mã Đen (gần Hậu) vào đúng ô ban đầu." · `correct`: "b8" · `hint`: "Mã đứng cạnh Xe, phía trong một chút." · `feedback_correct`: "Giỏi lắm, Mã Đen ở b8!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!"
5. `fen`: `4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1` · `boardMode`: teaching · `prompt`: "Đặt Tượng Đen (gần Vua) vào đúng ô ban đầu." · `correct`: "f8" · `hint`: "Tượng đứng giữa Mã và Vua." · `feedback_correct`: "Đúng rồi, Tượng Đen ở f8!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!"
6. `fen`: `4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1` · `boardMode`: teaching · `prompt`: "Hàng nào toàn quân Tốt của Trắng? Chạm vào hàng đó." · `type`: click_square (chạm 1 ô bất kỳ trên hàng) · `correct`: "hàng 2" · `hint`: "Tốt đứng ngay phía trước hàng quân to." · `feedback_correct`: "Đúng rồi, hàng 2!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!"

**Bài kiểm tra cuối bài (3 câu; sửa 2/5 + 5/5 theo review Hà — thêm cụm phân biệt cho câu Mã Trắng và liệt kê đủ prompt/đáp án; điền FEN/`boardMode` còn thiếu — cùng dạng bài tập 2–6 nên cũng dùng `teaching`, cùng bàn Vua+Tốt đầy đủ `4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1`; _suy ra của Lan theo cùng logic TDD v1.2 §15.1.1, Khoa xác nhận lại_):**

1. `fen`: `4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1` · `boardMode`: teaching · `prompt`: "Đặt Xe Trắng còn lại vào đúng ô ban đầu của nó." · `type`: move · `correct`: "h1" · `hint`: "Xe còn lại đứng ở góc phải của hàng 1." · `feedback_correct`: "Đúng rồi, Xe còn lại ở h1!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!"
2. `fen`: `4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1` · `boardMode`: teaching · `prompt`: "Đặt Mã Trắng (gần Vua) vào đúng ô ban đầu." · `correct`: "g1" · `hint`: "Mã gần Vua đứng cạnh Tượng, về phía cột g." · `feedback_correct`: "Đúng rồi, Mã Trắng (gần Vua) ở g1!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!" _(Sửa 2/5: thêm "(gần Vua)" để đáp án duy nhất — có 2 Mã Trắng ở b1 và g1.)_
3. `fen`: `4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1` · `boardMode`: teaching · `prompt`: "Hàng nào toàn quân Tốt của Đen? Chạm vào hàng đó." · `type`: click_square · `correct`: "hàng 7" · `hint`: "Tốt Đen đứng ngay phía trước hàng quân to của Đen (hàng 8)." · `feedback_correct`: "Đúng rồi, hàng 7!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!"

### Bài 3 — "Quân Vua đi như thế nào"

**Giải thích (cho trẻ 7+):**

> Vua là quân quan trọng nhất. Mất Vua là thua cả ván! Vua đi được 1 ô, theo mọi hướng: ngang, dọc, hoặc chéo. Vua không được đi vào ô đang bị quân đối phương kiểm soát.

**FEN minh họa (Vua Trắng ở e4, Vua Đen phụ ở a8 theo quy ước "đủ 2 Vua", không ảnh hưởng bài — sửa 3/5 theo review Hà):** `k7/8/8/8/4K3/8/8/8 w - - 0 1`

**Bài tập (6; `boardMode`: standard cho cả 6, Vua Đen phụ ở a8 hiện như quân thường):**

1. `fen`: `k7/8/8/8/4K3/8/8/8 w - - 0 1` · `prompt`: "Đưa Vua từ e4 đến f5." · `type`: move · `correct`: "e4f5" · `hint`: "Vua đi 1 ô theo đường chéo lên bên phải." · `feedback_correct`: "Đúng rồi, nước đi hợp lệ!" · `feedback_wrong`: "Chưa đúng, Vua chỉ đi được 1 ô — thử lại nhé!"
2. `prompt`: "Đưa Vua từ e4 đến e5." · `correct`: "e4e5" · `hint`: "Vua đi thẳng lên 1 ô." · `feedback_correct`: "Chính xác!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!"
3. `prompt`: "Đưa Vua từ e4 đến d3." · `correct`: "e4d3" · `hint`: "Vua đi 1 ô theo đường chéo xuống bên trái." · `feedback_correct`: "Đúng rồi!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!"
4. `fen`: `k4r2/8/8/8/4K3/8/8/8 w - - 0 1` (Vua Trắng e4, Vua Đen a8, Xe Đen **f8** kiểm soát cả cột f — **sửa 4/5 theo review Hà**: đổi từ Xe ở h4 sang Xe ở f8 để Vua Trắng **không bị chiếu ngay từ đầu** (Xe chỉ kiểm soát cột f, không nhìn thấy e4), đúng phạm vi bài — Bài 3 chỉ dạy "ô bị kiểm soát", chưa dạy khái niệm "chiếu") · `prompt`: "Vua không thể đi đến f3, f4 hay f5 vì cả cột f đang bị Xe Đen kiểm soát. Hãy đưa Vua đến một ô an toàn khác: e5." · `correct`: "e4e5" · `hint`: "Xe Đen kiểm soát toàn bộ cột f — Vua phải tránh các ô trên cột đó, nhưng Vua hiện chưa bị Xe này đe dọa trực tiếp." · `feedback_correct`: "Đúng rồi, e5 an toàn!" · `feedback_wrong`: "Ô đó vẫn chưa an toàn hoặc chưa đúng nước đi, thử lại nhé!"
5. `fen`: `k7/8/8/8/4K3/8/8/8 w - - 0 1` · `prompt`: "Vua có đi xa được 2 ô trong 1 lượt không?" · `type`: true_false · `correct`: "Sai" · `hint`: "Vua chỉ đi đúng 1 ô mỗi lượt." · `feedback_correct`: "Đúng, Vua chỉ đi 1 ô!" · `feedback_wrong`: "Chưa đúng, nhớ lại luật nhé!"
6. `prompt`: "Nước đi 'Vua từ e4 đến e6' có hợp lệ không?" · `type`: true_false · `correct`: "Sai" · `hint`: "e4 đến e6 là xa 2 ô — vượt quá 1 ô cho phép." · `feedback_correct`: "Đúng, nước đó không hợp lệ!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!"

**Bài kiểm tra cuối bài (3 câu; sửa 5/5 theo review Hà — liệt kê đủ; `boardMode`: standard; FEN `k7/8/8/3K4/8/8/8/8 w - - 0 1`, Vua Trắng ở d5, Vua Đen phụ ở a8 — _sửa theo Khoa 01/12: FEN bản trước ghi `k7/8/8/8/3K4/8/8/8` đặt Vua ở d4, không khớp văn bản "d5"; đã sửa FEN cho khớp văn bản "d5" dùng xuyên suốt cả 3 câu dưới đây_):**

1. `prompt`: "Đưa Vua từ d5 đến c6." · `type`: move · `correct`: "d5c6" · `hint`: "Vua đi 1 ô theo đường chéo lên bên trái." · `feedback_correct`: "Đúng rồi!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!"
2. `prompt`: "Đưa Vua từ d5 đến e4." · `correct`: "d5e4" · `hint`: "Vua đi 1 ô theo đường chéo xuống bên phải." · `feedback_correct`: "Chính xác!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!"
3. `prompt`: "Nước đi 'Vua từ d5 đến d7' có hợp lệ không?" · `type`: true_false · `correct`: "Sai" · `hint`: "d5 đến d7 là xa 2 ô — vượt quá 1 ô cho phép." · `feedback_correct`: "Đúng, nước đó không hợp lệ!" · `feedback_wrong`: "Chưa đúng, thử lại nhé!"

---

## 3. Bài kiểm tra rút gọn cuối 3 bài (R-004)

### Luật

- Sau khi hoàn thành Bài 1–3, hệ thống đưa ra **1 bài kiểm tra tổng hợp rút gọn**, đứng vai trò minh họa cơ chế "mở khóa tuần tự" (R-004) ở quy mô nhỏ nhất — đây **không phải** bài kiểm tra cuối Cấp 0 đầy đủ (Cấp 0 thật cần đủ 12 bài theo curriculum.md).
- Số câu: 10 câu, lấy đều từ 3 bài (3-3-4 câu), độ khó ngang bài tập đã học, không có nước mới.
- Qua: ≥80% đúng (8/10 câu) — đúng ngưỡng R-004.

**Danh sách đủ 10 câu (sửa 5/5 theo review Hà — trích thẳng từ các bài tập chính mục 2 đã kiểm, không có nước mới):**

_3 câu từ Bài 1 (`boardMode: teaching`, FEN `8/8/8/8/8/8/8/8 w - - 0 1`):_

1. `prompt`: "Chạm vào ô e4." · `type`: click_square · `correct`: "e4"
2. `prompt`: "Chạm vào ô h8." · `correct`: "h8"
3. `prompt`: "Ô e4 có màu sáng hay màu tối? Chạm vào đáp án đúng." · `type`: true_false · `correct`: "Sáng"

_3 câu từ Bài 2 (mỗi câu dùng đúng `fen`/`boardMode` của bài tập gốc tương ứng ở mục 2 — không phải 1 bàn tích lũy chung; câu 4 = bài tập 1 gốc (sửa theo TDD v1.7 §15.1.1: `teaching`, FEN `4k3/pppppppp/8/8/8/8/PPPPPPPP/8 w - - 0 1`, đặt Vua Trắng qua `placePiece`); câu 5–6 = bài tập 3 và 5 gốc (`teaching`, FEN bàn đặt quân đầy đủ Vua+Tốt 2 bên, xem mục 2 bài tập 2–6)):_ 4. `prompt`: "Đặt Vua Trắng vào đúng ô ban đầu." · `type`: move · `placePiece`: "K" · `correct`: "e1" 5. `prompt`: "Đặt Xe Trắng (bên trái) vào đúng ô ban đầu." · `correct`: "a1" 6. `prompt`: "Đặt Tượng Đen (gần Vua) vào đúng ô ban đầu." · `correct`: "f8"

_4 câu từ Bài 3 (`boardMode: standard`, FEN `k7/8/8/8/4K3/8/8/8 w - - 0 1`):_ 7. `prompt`: "Đưa Vua từ e4 đến f5." · `type`: move · `correct`: "e4f5" 8. `prompt`: "Đưa Vua từ e4 đến e5." · `correct`: "e4e5" 9. `prompt`: "Vua có đi xa được 2 ô trong 1 lượt không?" · `type`: true_false · `correct`: "Sai" 10. `prompt`: "Nước đi 'Vua từ e4 đến e6' có hợp lệ không?" · `type`: true_false · `correct`: "Sai"

(`hint_after_2_wrong`, `feedback_correct`, `feedback_wrong` của mỗi câu: dùng lại đúng nguyên văn của bài tập gốc tương ứng ở mục 2 — không lặp lại ở đây để tránh sai lệch nếu mục 2 được sửa sau; Nam/Khoa trích theo `id` bài tập gốc khi lên schema.)

### Thông số

| Thông số   | Giá trị                                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------------------ |
| Số câu     | 10                                                                                                                 |
| Ngưỡng qua | ≥80% (≥8/10 câu)                                                                                                   |
| Thời gian  | không giới hạn (nhất quán với bài xếp lớp R-005 chỉ giới hạn thời gian ở bài xếp lớp, không ở bài kiểm tra thường) |

### Trạng thái

`Chưa đủ điều kiện` (chưa xong cả 3 bài) → `Đủ điều kiện, chưa làm` → `Đã làm, <80%` → `Đã làm, ≥80%`.

### Edge case

- Đạt 7/10 (70%) → hiện kết quả, không mở gì thêm, cho làm lại ngay, không giới hạn số lần (giữ đúng Pillar 2 — không bức bối người học chậm).
- Vì First Playable chưa có nội dung Cấp 1 thật, khi đạt ≥80%, hệ thống **không mở Cấp 1** (vì chưa có nội dung) — thay vào đó hiện màn chúc mừng "Bạn đã học xong phần đầu của Cấp 0! Các bài tiếp theo đang được chuẩn bị." kèm nút dẫn sang Trận thực hành AI (mục 4). Đây là hành vi placeholder riêng cho First Playable, không phải hành vi R-004 ở bản đầy đủ.
- **Q-TP1 (trả lời cho Hà, áp dụng chung cho R-004 ở mọi cấp, không riêng First Playable):** Làm lại bài kiểm tra của một cấp **đã qua** và đạt <80% ở lần làm lại **không khóa lại** cấp sau hay bất kỳ cấp đã mở nào khác. Quyết định theo pillars:
  - Pillar 1 (Lộ trình dẫn đường): mục đích của cổng R-004 là xác nhận "đã đạt chuẩn tại thời điểm học" để cho đi tiếp, không phải duy trì "đang đạt chuẩn mọi lúc" — thu hồi quyền truy cập biến lộ trình thành kiểm tra liên tục, trái tinh thần "dẫn đường" chứ không "canh giữ".
  - Pillar 2 (Phản hồi trung thực, không bức bối): khóa lại nội dung đã từng đạt được chỉ vì làm lại 1 bài kiểm tra (có thể để ôn tập chủ động) là hình phạt không tương xứng, làm người học sợ ôn tập — ngược mục đích của R-007 (ôn tập ngắt quãng) là khuyến khích quay lại luyện.
  - Hành vi cụ thể: "mở khóa" là cổng một chiều, lưu theo R-006; làm lại bài kiểm tra cấp đã qua chỉ cập nhật "điểm lần gần nhất" trong hồ sơ cá nhân (phục vụ theo dõi tiến bộ, không phục vụ mở/khóa); câu sai trong lần làm lại vẫn vào hàng ôn tập R-007 như bình thường.
  - → Bổ sung GWT-FP-05 dưới đây.

### Phản hồi

- Mỗi câu chấm ngay khi trả lời (kế thừa R-003); cuối bài hiện điểm số dạng "8/10" + thanh phần trăm.
- Đạt ≥80%: hiệu ứng ăn mừng ngắn (<1s, pháo giấy 2D đơn giản, theo Pillar 5 — không dùng hiệu ứng 3D).
- Đạt <80%: không có hiệu ứng tiêu cực (không rung đỏ toàn màn hình) — chỉ hiện rõ câu nào sai để biết ôn lại gì, giữ đúng Pillar 2.

### Tiêu chí chấp nhận

- **GWT-FP-03 (R-004):** Given người học làm bài kiểm tra rút gọn và đạt 7/10 (70%), Then hệ thống không hiện màn chúc mừng và cho làm lại ngay; Given đạt 8/10 (80%) trở lên, Then hệ thống hiện màn chúc mừng trong ≤1 giây và dẫn sang Trận thực hành AI.
- **GWT-FP-04 (R-002):** Given người học chưa hoàn thành đủ cả 3 bài, When thử mở bài kiểm tra rút gọn, Then không vào được bài kiểm tra, hiện rõ còn thiếu bài nào.
- **GWT-FP-05 (R-004 — trả lời Q-TP1):** Given một cấp đã mở trước đó (do đã đạt ≥80% bài kiểm tra của nó), When người học làm lại bài kiểm tra của cấp đó và đạt <80%, Then cấp đó và mọi cấp đã mở khác **vẫn giữ nguyên trạng thái mở**, không có cấp nào bị khóa lại; hệ thống chỉ cập nhật "điểm lần gần nhất" trong hồ sơ cá nhân và đưa các câu sai vào hàng ôn tập (R-007).

---

## 4. Trận thực hành với AI mức 1 — GWT chính thức cho R-009 (thay phần suy luận từ R-020 trước đây)

### Mục đích

Đóng vòng Học → Luyện → **Chơi**: xác nhận luật đã học (ở đây: cách quân đi, đặc biệt Quân Vua) dùng được trong một ván cờ thật, không chỉ bài tập rời rạc. Đây là khâu 4.6 đã mô tả trong docs/gdd/core-loop.md — mục này bổ sung GWT chính thức mà core-loop.md trước đây còn thiếu.

### Luật

- AI mức 1 (R-020, ước lượng ~400 ELO, dùng bộ làm yếu riêng cho mức 1–4 theo R-020 đã sửa ở v0.3).
- Vào thẳng ván mới, không cần ghép hàng chờ (khác R-030 — đây là chơi với AI, không phải người).
- Ván này **không tính vào bất kỳ rating thi đấu nào** (R-033 chỉ áp dụng ván online với người) và **không lưu vào lịch sử ván chính thức** (R-052) trừ khi người học chọn "Lưu ván" sau khi kết thúc.
- Luật cờ đầy đủ theo R-021 vẫn áp dụng (chiếu bí, hết nước, hòa 3 lần lặp/50 nước tự động — theo D4/ADR-003, vì đây là "ván thường" không phải ván giải).

### Thông số

| Thông số                         | Giá trị                                                                                         | Nguồn                     |
| -------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------- |
| Thời gian AI mức 1 trả nước      | ≤2s trên máy tham chiếu desktop và mobile                                                       | R-020 v0.3                |
| ELO ước lượng mức 1              | ~400, sai lệch ≤±150 so với mục tiêu (đo trên ≥200 ván đối chiếu, ngoài phạm vi First Playable) | R-020 v0.3                |
| Thể thức thời gian ván thực hành | không giới hạn giờ (không thuộc R-031 — đó là cho ván online người-người)                       | quyết định First Playable |

### Trạng thái

`Chưa thử` → `Đang chơi` → `Đã kết thúc (thắng/thua/hòa)`; thêm bộ đếm riêng `số ván thắng liên tiếp ở mức hiện tại` (0–3, về 0 khi hòa/thua/thoát giữa chừng, dùng cho gợi ý tăng mức ở Edge case).

### Edge case

- Người học thoát ván giữa chừng → không lưu vào lịch sử, không tính là "đã thử" cho mục đích thống kê onboarding (tránh đếm sai số liệu playtest).
- Người học chiếu bí AI ở nước đầu tiên có thể (do AI mức 1 yếu) → vẫn tính là ván hợp lệ, hiện màn thắng bình thường, không có xử lý đặc biệt.
- Mất kết nối giữa ván (hiếm vì AI chạy trong trình duyệt, không cần server) → ván tiếp tục bình thường vì AI WASM chạy local, không phụ thuộc mạng — khác với R-032 (chỉ áp dụng ván online người-người qua server).
- **Q-C11-11 (trả lời cho Hà — AI mức 1 có luôn nhận đề nghị hòa không):** **AI mức 1 luôn nhận đề nghị hòa, không điều kiện, bất kể thế cờ.** Lý do theo pillars: Pillar 5 (Tối giản) — thêm logic đánh giá thế cờ để AI "cân nhắc" nhận/từ chối hòa là phức tạp không cần thiết cho một AI ~400 ELO chỉ dùng để đóng vòng Học→Luyện→Chơi ở Cấp 0; Pillar 2 (Phản hồi trung thực, không bức bối) — với người học 7+ mới học xong nước Vua, một lời từ chối "theo đánh giá engine" sẽ khó hiểu và không dạy được gì, trong khi ván này không tính rating/lịch sử nên không có rủi ro "học sai" từ việc hòa dễ. Hành vi này chỉ áp dụng cho AI mức 1 trong First Playable; mức AI cao hơn (ngoài phạm vi First Playable) có thể cần quy tắc khác, để ngỏ cho ADR riêng khi làm tới.
- **Q-TP2 (trả lời cho Hà — ngưỡng "nhiều ván liên tiếp" để gợi ý tăng mức):** ngưỡng chốt = **3 ván thắng liên tiếp** ở cùng một mức AI, chỉ tính ván đã hoàn tất tới kết quả thật (không tính ván thoát giữa chừng theo GWT-R009-04); bất kỳ kết quả hòa hoặc thua xen giữa đưa bộ đếm về 0. Đạt 3 ván thắng liên tiếp → hiện gợi ý 1 lần, dạng không chặn ("Bạn chơi tốt ở mức này — thử mức cao hơn?" + 2 nút "Lên mức kế" / "Tiếp tục mức này"), không tự động đổi mức (giữ quyền chọn người học). Nếu chọn "Tiếp tục mức này" và thắng thêm 3 ván liên tiếp nữa (đếm lại từ 0 sau gợi ý, không cộng dồn), gợi ý lại — không giới hạn số lần nhắc. Lý do chọn 3 (theo Pillar 3 — Luyện đúng trình độ): đủ để loại trừ 1 ván thắng do AI đi ngẫu nhiên tệ ở mức yếu, nhưng không bắt người học chờ quá lâu mới được nhắc, tránh bị "mắc kẹt" luyện ở mức quá dễ. Cơ chế gợi ý tăng mức **nằm trong phạm vi First Playable** vì chỉ cần 1 thông báo UI đơn giản dựa trên bộ đếm thắng liên tiếp, không cần nội dung Cấp 1+ hay mức AI khác được mở — AI mức 2+ chỉ cần đã có sẵn theo R-020, không cần mở khóa gì thêm.

### Phản hồi

- Màn chơi: bàn cờ full màn hình (tối giản theo Pillar 5), đồng hồ không hiển thị (không giới hạn giờ), nút "Đề nghị hòa"/"Xin thua" ở góc dưới.
- Khi AI đi nước: hiệu ứng quân di chuyển mượt (≥60 FPS theo R-051), không có âm thanh "tách tách" giả tạo quá to (giữ tối giản).
- Kết thúc ván: màn tổng kết ngắn — 1 trong 3 kết quả (Thắng/Thua/Hòa) bằng icon + chữ to, 2 nút: "Chơi lại" và "Về Lộ trình". Không có nút "Phân tích" ở First Playable (R-022 ngoài phạm vi).

### R-xxx liên quan

R-009 (Should — trận thực hành mỗi cấp), R-020 (Must — engine AI, mức độ, thời gian trả nước), R-021 (Must — luật FIDE đầy đủ áp dụng trong ván), R-051 (Must — hiệu năng/FPS), R-052 (Must — chỉ lưu khi người học chọn).

### Tiêu chí chấp nhận (Given/When/Then) — chính thức cho R-009

- **GWT-R009-01:** Given người học đã đạt ≥80% bài kiểm tra rút gọn (mục 3) hoặc chọn "Trận thực hành" trực tiếp từ thẻ Cấp 0, When bấm "Trận thực hành", Then vào ngay 1 ván mới với AI mức 1, không có hàng chờ, không có màn tải quá 1 giây sau khi engine đã sẵn sàng (R-051: ≤10s lần đầu, ≤1s khi đã cache).
- **GWT-R009-02:** Given đang trong ván thực hành, When người học đi 1 nước hợp lệ, Then AI mức 1 trả nước trong ≤2s trên máy tham chiếu desktop và mobile (khớp R-020).
- **GWT-R009-03:** Given ván kết thúc ở bất kỳ kết quả nào (thắng/thua/hòa), Then màn tổng kết hiện trong ≤1s, có đúng 2 nút "Chơi lại" và "Về Lộ trình"; không có bất kỳ thay đổi nào tới trạng thái mở khóa Cấp 0/1 (R-004) do kết quả ván này.
- **GWT-R009-04:** Given người học thoát ván giữa chừng (đóng tab hoặc bấm Về Lộ trình), Then ván không xuất hiện trong lịch sử ván (R-052) và không tính vào bất kỳ rating nào (R-033).
- **GWT-R009-05 (luật cờ trong ván thực hành, R-021 + D4):** Given ván thực hành đạt trạng thái lặp 3 lần hoặc 50 nước không bắt/đi Tốt, Then hệ thống tự động báo hòa ngay (không chờ người chơi yêu cầu), đúng quyết định D4/ADR-003 cho "ván thường".
- **GWT-R009-06 (trả lời Q-TP2 — ngưỡng gợi ý tăng mức):** Given người học vừa thắng ván thứ 3 liên tiếp ở cùng một mức AI (không có ván hòa/thua/thoát giữa chừng xen vào), When màn tổng kết ván thứ 3 hiện ra, Then hiện thêm gợi ý không chặn "Bạn chơi tốt ở mức này — thử mức cao hơn?" với 2 nút "Lên mức kế"/"Tiếp tục mức này", không tự chuyển mức; Given người học thua hoặc hòa 1 ván, Then bộ đếm ván thắng liên tiếp về 0 và gợi ý không hiện cho tới khi đủ 3 ván thắng liên tiếp mới. **Làm rõ theo yêu cầu Nam (28/12):** việc hiện gợi ý ở trên (dù người học chọn "Lên mức kế" hay "Tiếp tục mức này") cũng tự đưa bộ đếm về 0 ngay lúc đó — không chỉ thua/hòa mới reset; vì vậy lần gợi ý kế tiếp chỉ xuất hiện sau khi đếm đủ 3 ván thắng liên tiếp mới kể từ sau lần gợi ý gần nhất (không cộng dồn qua lần gợi ý trước).
  - **Lưu trữ (Lan, 25/12, trả lời câu hỏi của Minh về C11):** bộ đếm ván thắng liên tiếp chỉ lưu **trong phiên** (biến cục bộ ở màn Trận thực hành), không lưu vào tiến độ tài khoản (R-006) — tải lại trang hoặc rời màn về Lộ trình thì bộ đếm reset về 0, coi như một lần "rời giữa chừng" bình thường. Lý do: Pillar 5 (tối giản) — R-009 tự nó đã là **Should**, không cần xây tầng lưu trữ bền vững cho một gợi ý phụ bên trong nó trước khi các phần Must ổn; đủ để PO kiểm chứng cảm giác nếu thắng 3 ván liên tiếp trong cùng một lượt chơi. Lưu bền qua nhiều phiên (nếu cần sau này) thuộc phạm vi R-006, chưa chốt ở đây.
  - **Chỉ 1 mức AI trong First Playable (Khoa đề xuất, Minh chốt 28/12, không chặn PR #52):** khi chưa có mức kế để lên (First Playable chỉ có 1 mức AI), ẩn nút "Lên mức kế" — chỉ còn nút "Tiếp tục mức này". **Đổi copy banner theo cùng điều kiện (Lan, 28/12, theo Pillar 2 — phản hồi trung thực):** khi không có mức kế, banner đổi thành xác nhận thuần "Bạn chơi tốt ở mức này!" (bỏ phần câu hỏi "— thử mức cao hơn?"), vì để nguyên câu hỏi mời thử mức cao hơn trong khi không có nút nào thực hiện được việc đó sẽ gây hiểu lầm người học bị hỏi một việc không làm được. Khi mức kế đã tồn tại (ngoài phạm vi First Playable), dùng lại nguyên bản 2 nút "Lên mức kế"/"Tiếp tục mức này" với câu hỏi đầy đủ như GWT-R009-06 gốc ở trên. Logic đếm 3 ván thắng liên tiếp không đổi — chỉ đổi hiển thị theo điều kiện có/không có mức kế.
- **GWT-R009-07 (trả lời Q-C11-11 — AI mức 1 nhận đề nghị hòa):** Given đang trong ván thực hành với AI mức 1 (bất kỳ thời điểm, bất kỳ thế cờ), When người học bấm "Đề nghị hòa", Then AI nhận ngay không điều kiện trong ≤1s, hiện màn tổng kết "Ván cờ hòa." như mọi ván hòa khác (GWT-R009-03).

---

## 5. Wireframe dạng chữ (desktop + mobile 360px)

Quy ước: `[ ]` = vùng/khối UI, `→` = luồng chuyển màn. Mobile 360px: xếp theo chiều dọc, không có cuộn ngang (R-054); chạm thay cho bấm/kéo chuột.

**Q-TP3 (trả lời cho Hà — phạm vi xoay ngang/landscape cho R-054):** R-054 ghi "màn hình ≥360px rộng" — đọc đúng là chiều rộng ở chế độ **đứng (portrait)**, vì 360px là chiều rộng chuẩn điện thoại khi cầm đứng. Quyết định (không đổi chữ R-054, chỉ làm rõ phạm vi chưa nói tới): **xoay ngang (landscape) KHÔNG trong phạm vi First Playable** — không có layout riêng, không tối ưu riêng cho landscape; portrait là hướng thiết kế chính. Yêu cầu tối thiểu khi người dùng vô tình xoay ngang: không crash, không tràn ngang mất nội dung, bàn cờ tự co theo chiều ngắn hơn (chiều cao) để vẫn hiển thị vuông và dùng được — nghĩa là "không vỡ", chưa cần "tối ưu". Với TC-R054 liên quan: nếu app không crash và vẫn thao tác được ở landscape thì ghi nhận "chấp nhận được, chưa tối ưu" thay vì FAIL cứng; đưa landscape tối ưu đầy đủ vào backlog Alpha/Beta nếu Playtest cho thấy nhiều người dùng mobile thực tế xoay ngang.

### 5.1 Màn Lộ trình

**Desktop:**

```
[Thanh trên: Logo ChessPath | (chưa đăng nhập: nút "Đăng ký/Đăng nhập")]
[Lưới 10 thẻ cấp, 5 thẻ/hàng x 2 hàng]
  Thẻ Cấp 0: [Tên "Cấp 0 — Làm quen"] [ELO 0→350] [Số bài "3/12 (bản thử)"] [thanh % hoàn thành] → bấm vào mở Bài đang học / màn Bài học đầu
    + Nút phụ "Trận thực hành" trên thẻ (góc dưới, không che vùng chạm chính) → vào thẳng Trận thực hành AI mức 1 (mục 4), **luôn sáng, không bị khóa bởi bài kiểm tra** — đây là nhánh (b) của GWT-R009-01 (khác nhánh (a), nút trên màn kết quả bài kiểm tra, chỉ sáng khi ≥80%). Không cần học xong bài nào cũng bấm được, vì Trận thực hành không phải cổng R-004 (core-loop.md §4.6: "không chặn mở cấp").
  Thẻ Cấp 1–9: [icon khóa] [Tên cấp] [ELO] → bấm vào hiện tooltip, không chuyển màn
```

**Mobile 360px:**

```
[Thanh trên: Logo ChessPath, thu nhỏ]
[Danh sách 10 thẻ cấp, xếp 1 cột, cuộn dọc]
  Mỗi thẻ cao ~72px, đủ vùng chạm ≥44px theo chiều cao
  Thẻ Cấp 0: như trên nhưng xếp dọc (tên trên, ELO+số bài dưới, thanh % cuối)
```

### 5.2 Màn Bài học (giải thích + bài tập)

**Desktop:**

```
[Thanh trên: nút "←" về Lộ trình | "Bài X/3: <tên bài>" | thanh tiến độ bài tập 1..6]
[Khối trái 40%: Văn bản giải thích + hình minh họa bàn cờ FEN tĩnh]
[Khối phải 60%: Bàn cờ tương tác lớn, quân kéo/thả hoặc bấm]
[Dưới bàn cờ: ô phản hồi (feedback_correct/wrong) + nút "Gợi ý" (ẩn, chỉ hiện sau 2 lần sai)]
[Nút "Tiếp" (chỉ sáng khi bài tập hiện tại đã làm đúng)]
```

**Mobile 360px:**

```
[Thanh trên: "←" | "Bài X/3" | tiến độ dạng chấm tròn 1..6]
[Văn bản giải thích, thu gọn còn 2-3 câu/màn, có thể cuộn dọc riêng khối này]
[Bàn cờ tương tác full-width 360px, chạm quân thay kéo-thả làm mặc định trên mobile]
[Ô phản hồi ngay dưới bàn cờ, luôn trong tầm nhìn không cuộn]
[Nút "Tiếp" cố định dưới cùng màn hình (sticky)]
```

### 5.3 Màn Bài kiểm tra rút gọn

**Desktop & Mobile (cấu trúc giống Màn Bài học, khác nhãn):**

```
[Thanh trên: "Bài kiểm tra — Cấp 0 (bản thử)" | "Câu X/10"]
[Bàn cờ + câu hỏi, không có nút "Gợi ý" trong bài kiểm tra]
[Nút "Nộp bài" sau câu 10] → [Màn kết quả: điểm số, danh sách câu sai, nút "Làm lại" / nút "Trận thực hành" (chỉ sáng nếu ≥80%, nhưng vẫn có thể bấm vào Trận thực hành độc lập từ thẻ Cấp 0 theo GWT-R009-01)]
```

Mobile: các khối xếp dọc, bàn cờ full-width, nút "Nộp bài" sticky dưới màn hình.

### 5.4 Màn Trận thực hành với AI mức 1

**Desktop:**

```
[Thanh trên: "←" về Lộ trình | "Trận thực hành — AI mức 1"]
[Bàn cờ lớn giữa màn hình, quân Trắng dưới]
[Góc dưới: nút "Đề nghị hòa" | nút "Xin thua"]
[Không hiển thị đồng hồ]
```

**Mobile 360px:**

```
[Thanh trên thu nhỏ: "←" | "AI mức 1"]
[Bàn cờ full-width 360px, chiếm phần lớn màn hình]
[2 nút "Hòa" / "Xin thua" xếp ngang ngay dưới bàn cờ, vùng chạm ≥44px]
```

### 5.5 Màn tổng kết ván

**Desktop & Mobile:**

```
[Icon kết quả lớn (Thắng/Thua/Hòa) + chữ to]
[2 nút: "Chơi lại" | "Về Lộ trình"]
```

Mobile: 2 nút xếp dọc thay vì ngang, mỗi nút cao ≥44px, full-width trừ lề 16px.

---

## 6. Bảng chuỗi văn bản (key → tiếng Việt) cho i18n (R-053)

| Key                               | Tiếng Việt                                   |
| --------------------------------- | -------------------------------------------- |
| `roadmap.title`                   | Lộ trình                                     |
| `roadmap.level.locked_tooltip`    | Cấp này sẽ mở khi bạn hoàn thành {levelName} |
| `roadmap.level.progress_label`    | {current}/{total} bài (bản thử)              |
| `lesson.header.back`              | ← Lộ trình                                   |
| `lesson.header.title`             | Bài {n}/3: {lessonName}                      |
| `exercise.hint_button`            | Gợi ý                                        |
| `exercise.feedback.generic_wrong` | Chưa đúng, thử lại nhé!                      |
| `exercise.next_button`            | Tiếp                                         |
| `quiz.title`                      | Bài kiểm tra — Cấp 0 (bản thử)               |
| `quiz.question_counter`           | Câu {current}/{total}                        |
| `quiz.submit_button`              | Nộp bài                                      |
| `quiz.result.score`               | Bạn đúng {score}/{total} câu                 |
| `quiz.result.pass_title`          | Bạn đã học xong phần đầu của Cấp 0!          |
| `quiz.result.pass_subtitle`       | Các bài tiếp theo đang được chuẩn bị.        |
| `quiz.result.retry_button`        | Làm lại                                      |
| `quiz.result.practice_button`     | Trận thực hành                               |
| `practice.header.title`           | Trận thực hành — AI mức 1                    |
| `practice.button.offer_draw`      | Đề nghị hòa                                  |
| `practice.button.resign`          | Xin thua                                     |
| `result.win`                      | Bạn đã thắng!                                |
| `result.loss`                     | Bạn đã thua.                                 |
| `result.draw`                     | Ván cờ hòa.                                  |
| `result.button.play_again`        | Chơi lại                                     |
| `result.button.back_to_roadmap`   | Về Lộ trình                                  |

**Sửa theo TDD §10 (Khoa, quyết định v1.1):** chuỗi riêng của bài/bài tập (tên bài, giải thích, prompt, hint, feedback) nằm trong JSON nội dung (`data/content/...`), không đưa vào `locales/`. Bảng §6 ở trên chỉ gồm chuỗi giao diện dùng chung (UI chrome: tiêu đề màn, nút bấm, khung đếm câu, thông báo chung) — không liệt kê `lesson{n}.name`/`lesson{n}.explanation`/`roadmap.level0.name` hay bất kỳ key theo-từng-bài nào, vì các chuỗi đó đã có sẵn trong JSON nội dung ở mục 2. _(Thay cho ghi chú cũ ở bản trước, từng bảo đưa các chuỗi này vào `locales/` — mâu thuẫn với TDD §10, đã bỏ.)_

---

## 7. Câu hỏi / rủi ro cần xác nhận thêm

- Hà nên kiểm tra lại tính đúng cờ vua của các FEN/nước đi ở mục 2 và 4 (đặc biệt bài tập 4 của Bài 3 — thế cờ Xe Đen kiểm soát hàng 4) trước khi Nam/Khoa code, theo nguyên tắc "người review khác người làm". _(Đang thực hiện — Minh đã giao Hà.)_
- ~~Nhãn "(bản thử)" ở màn Lộ trình và bài kiểm tra...~~ **Đã chốt (qua Minh):** giữ nhãn "(bản thử)" cho tới khi Cấp 0 có đủ 12 bài, không gắn mốc thời gian Pre-production cố định.
- ~~Mục 4 (R-009) viết GWT chính thức... đề nghị chốt vào requirements.md bản kế~~ **Đã chốt:** GWT-R009-01→06 (mục 4) đã được đưa vào requirements.md v0.4; docs/gdd/core-loop.md §4.6 đã sửa để trỏ về mục 4 ở đây làm nguồn sự thật duy nhất (nguyên tắc 7), không còn bản suy luận từ R-020.
- **Đã trả lời 3 câu hỏi thiết kế của Hà (test-plan-first-playable.md §4), theo pillars.md:**
  - Q-TP1 (R-004 — làm lại quiz cấp đã qua, đạt <80% có khóa lại cấp sau không) → xem Edge case + GWT-FP-05 ở mục 3: **không khóa lại.**
  - Q-TP2 (R-009 — ngưỡng "nhiều ván liên tiếp" gợi ý tăng mức AI) → xem Edge case + GWT-R009-06 ở mục 4: **3 ván thắng liên tiếp.**
  - Q-TP3 (R-054 — phạm vi xoay ngang/landscape) → xem ghi chú đầu mục 5: **landscape ngoài phạm vi First Playable, chỉ cần không vỡ layout.**
- Q-TP4 (R-021 — cách đếm 200+ thế cờ kiểm thử) thuộc về Khoa, không phải quyết định thiết kế — Hà cần hỏi trực tiếp Khoa qua Minh.
- **Đã sửa đủ 5 lỗi theo review-first-playable-content.md của Hà (giao qua Minh, assignment 57417aff):**
  1. Mâu thuẫn D4 ở mục "Căn cứ" (đầu file) vs. mục 4/GWT-R009-05 → đã sửa câu đầu file cho khớp: D4 **áp dụng** cho trận thực hành.
  2. Câu kiểm tra cuối Bài 2 "Mã Trắng" có 2 đáp án (b1/g1) → đã thêm cụm phân biệt "(gần Vua)" → đáp án g1 duy nhất.
  3. FEN thiếu Vua Đen ở Bài 2/3 (các bài tập dùng `standard`, hướng (b) theo Minh) → đã thêm "Vua phụ" ở góc a8/h1 cho FEN liên quan. **Đã chốt (Khoa, TDD v1.2 §15.1.1, 01/12):** Bài 1 **không dùng Vua phụ** — toàn bộ 6 bài tập + 3 câu kiểm tra cuối bài dùng `boardMode: teaching` với bàn trống hoàn toàn `8/8/8/8/8/8/8/8 w - - 0 1` (chế độ `teaching` không bắt buộc đủ 2 Vua, xem Quy ước đầu mục 2); đề xuất kỹ thuật "ẩn hiển thị Vua phụ ở Bài 1" ở bản trước đã được thay thế bằng hướng này, không còn áp dụng — câu hỏi đã đóng. **Sửa tiếp (TDD v1.7 §15.1.1 — Khoa, phát hiện khi review PR #5, 09/12):** câu 1 Bài 2 (`l0-setup-02-ex1`) bản `standard` + nước kiểm luật `h1e1` **không giải được** (Vua chỉ đi 1 ô, nước không hợp lệ), kéo theo câu 4 của checkpoint 10 câu (mục 3) cũng không giải được. Đã đổi câu 1 Bài 2 sang `teaching` + `placePiece: "K"`, FEN không có Vua Trắng `4k3/pppppppp/8/8/8/8/PPPPPPPP/8 w - - 0 1`, cùng cơ chế với câu 2–6 — Bài 2 nay không còn bài tập nào dùng `standard`/Vua phụ, chỉ Bài 3 còn dùng. Đã sửa generator (`tools/generate_c12_content.py`), tái tạo `data/content`, kiểm `check_schemas` 40/40 PASS. Đã rà toàn bộ các bài tập `move` khác trong C12, không còn trường hợp "đặt quân bằng nước đi không hợp lệ" nào khác — câu hỏi đã đóng.
  4. Bài 3 bài tập 4 (Xe Đen) khiến Vua bị chiếu ngay từ đầu trước khi dạy "chiếu" → đã đổi vị trí Xe Đen từ h4 sang f8 (kiểm soát cột f, không chiếu Vua ở e4), giữ đúng phạm vi bài (chỉ dạy "ô bị kiểm soát").
  5. 19 câu kiểm tra (9 cuối bài + 10 rút gọn) thiếu đặc tả → đã liệt kê đủ prompt + FEN (khi cần) + đáp án duy nhất cho toàn bộ 19 câu, tại mục 2 (3 bài × 3 câu) và mục 3 (10 câu).
  - Hà review lại theo đúng thứ tự giao (Minh điều phối).
