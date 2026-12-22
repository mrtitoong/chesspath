# ADR-008 — Bảo vệ nhánh `main` và quy ước duyệt/merge

- Ngày: 2026-12-07 (nháp 10:xx; cập nhật 11:xx sau quyết định PO) · Người soạn: Khoa (Technical Director) · Trạng thái: **ĐÃ CHẤP NHẬN** (PO chọn mở public repo 07/12 11:03; Minh bật bảo vệ nhánh qua API)
- Liên quan: TDD §13, ADR-009 (cách đếm 400 dòng), backlog A3
- Repo: GitHub **public** `mrtitoong/chesspath`, nhánh mặc định `main` (`aa5acdc` lúc ghi)

## Bối cảnh

- TDD §13 yêu cầu `main` được bảo vệ: chỉ merge qua PR, CI xanh, có review. Khi repo còn private trên GitHub Free, branch protection và rulesets đều bị chặn. Bản nháp đầu của ADR này đưa ra một quy ước tạm để phát hiện vi phạm sau khi xảy ra.
- 07/12 11:03 PO chọn **mở public repo**. Minh đã bật bảo vệ `main` qua API. Phần chặn push thẳng nay do GitHub làm; bản nháp quy ước tạm (hook `pre-push`, workflow `main-guard.yml`, rà vi phạm hằng tuần) **bỏ**.
- Cả đội đẩy code bằng **một tài khoản** `mrtitoong`. GitHub không cho tài khoản tự approve PR của chính nó, nên số approve bắt buộc phải là 0 và việc duyệt ghi bằng comment.

## Quyết định

### 1. Cấu hình bảo vệ `main` (GitHub làm)

| Thiết lập                                  | Giá trị                                                                 | Trạng thái                                                |
| ------------------------------------------ | ----------------------------------------------------------------------- | --------------------------------------------------------- |
| Bắt buộc PR trước khi merge                | Bật                                                                     | Minh bật 07/12                                            |
| Áp cả cho admin (`enforce_admins`)         | Bật                                                                     | Minh bật 07/12                                            |
| Số approve bắt buộc                        | **0**: dùng chung tài khoản nên không tự approve được; duyệt theo mục 2 | Minh bật 07/12                                            |
| Bỏ approve cũ khi có commit mới            | Bật                                                                     | Minh bật 07/12                                            |
| Cấm force-push, cấm xóa nhánh              | Bật                                                                     | Minh bật 07/12                                            |
| Lịch sử tuyến tính                         | Bật (merge bằng Squash hoặc Rebase)                                     | Minh bật 07/12                                            |
| Phải giải quyết hết hội thoại              | Bật                                                                     | Minh bật 07/12                                            |
| Required status check                      | **`ci`**: tên job trong `.github/workflows/ci.yml` của thẻ A3           | **Chờ A3**: Minh bật khi CI chạy xanh lần đầu trên một PR |
| Nhánh phải cập nhật theo `main` (`strict`) | Bật cùng lúc với status check                                           | Chờ A3                                                    |

**Đã áp 07/12 ~11:06 (Minh đọc lại qua API có xác thực):** allow_merge_commit=false, allow_rebase_merge=false, allow_squash_merge=true, delete_branch_on_merge=true; secret scanning + push protection bật; Actions fork PR cần duyệt với mọi người ngoài; enforce_admins, linear history, conversation resolution đã xác nhận.
Nội dung đề xuất ban đầu: Settings → General → Pull Requests (không thuộc branch protection, gói Free có): tắt "Allow merge commits", giữ "Allow squash merging", bật "Automatically delete head branches". Đề xuất cho Settings → Actions (repo public): bật "Require approval for all outside collaborators" để workflow từ PR fork của người ngoài không tự chạy.

### 2. Duyệt PR bằng comment (GitHub không kiểm, đội tự giữ)

- Người review để comment trên PR theo mẫu `APPROVE — <tên> — <sha 7 ký tự>` hoặc `CHANGES_REQUESTED — <tên> — <sha>`, kèm link file review trong `reports/` nếu có.
- Approve chỉ có hiệu lực với **đúng sha** ghi trong comment. Có commit mới, kể cả commit rebase, thì phải approve lại.
- Ai duyệt:
  - PR của Nam, Lan, Hà: Khoa duyệt code và kiến trúc.
  - PR dữ liệu bài học: thêm Hà (đúng cờ) và Lan (đúng thiết kế), theo ADR-009.
  - PR do Khoa soạn: Nam hoặc Hà duyệt. Khoa không tự duyệt phần mình viết.
- Các mục CHANGES_REQUESTED để dạng hội thoại review. Luật "phải giải quyết hết hội thoại" sẽ chặn merge khi còn mục mở.

### 3. Điều kiện merge (đủ cả 4)

1. **CI xanh.** Khi A3 xong, GitHub kiểm bằng check `ci`. Trước A3, người làm đính log chạy tay (build, lint, typecheck, `check_schemas.py`) trong `reports/<thẻ>/` và dẫn link trong mô tả PR.
2. **Có comment APPROVE hợp lệ** theo mục 2, đúng sha cuối của PR.
3. **Cỡ PR** đúng ADR-009.
4. **Nhánh đã cập nhật theo `main`.** Sau A3, GitHub kiểm bằng `strict`.

### 4. Ai merge, merge kiểu gì

- **Khoa merge.** Khi Khoa vắng quá 1 ngày làm việc, Minh chỉ định người merge thay, không phải tác giả PR.
- PR do Khoa soạn: Khoa chỉ merge sau khi có APPROVE của Nam hoặc Hà.
- Kiểu merge: **Squash and merge**, thông điệp `<Thẻ>: <tóm tắt> (#<số PR>)`.
- Vì cả đội dùng chung tài khoản, GitHub cho phép bất kỳ ai bấm merge. Trước khi bấm, người merge tự kiểm mục 3. Nếu merge sai: `git revert` qua một PR mới (không thể force-push) và báo Minh trong ngày.

### 5. Repo public: lưu ý bắt buộc

- **Rà bí mật 07/12 15:5x** (`reports/secret-scan-2026-12-07.md`): 4 nhánh và 13 commit không có token, khóa hay `.env`. Có đường dẫn máy cá nhân (`C:\Users\<tên>\…`) trong 8 file log ở `reports/`, mức thấp. Không viết lại lịch sử; từ nay log bằng chứng thay đường dẫn tuyệt đối bằng `<repo>`.
- **Không commit bí mật**: `.env`, khóa API, token. Thẻ A3 thêm bước quét bí mật (vd. gitleaks) vào `ci`. Nên bật "Secret scanning" và "Push protection" trong Settings → Code security (miễn phí cho repo public).
- **Giấy phép**: repo hiện không có file LICENSE, mặc định "giữ mọi quyền". Mở mã nguồn hay không là quyết định của PO. Về kỹ thuật, thêm LICENSE không ảnh hưởng ADR-002 vì Stockfish (GPL) vẫn là file tĩnh riêng.
- Nội dung bài học trong `data/content/` nay ai cũng đọc được. Nếu PO cần giữ kín nội dung trả phí (`tier: premium`), phải tách khỏi repo trước khi soạn nội dung Cấp 1–9.

## Hệ quả

- Push thẳng, force-push và xóa `main` bị GitHub chặn, kể cả với admin.
- Việc duyệt vẫn dựa vào kỷ luật đội: GitHub không phân biệt người duyệt với tác giả. Truy vết dựa vào comment APPROVE gắn sha.
- Khi đội có tài khoản GitHub riêng cho người review, nâng số approve bắt buộc lên 1 và bỏ cách duyệt bằng comment ở mục 2.

> Ghi chú đưa vào repo (22/12/2026, Khoa): nội dung chép nguyên văn bản đã chấp nhận 07/12, không đổi quyết định. Thực tế đang vận hành khác ADR ở 2 điểm, chưa sửa ADR: (1) comment duyệt ghi **sha đầy đủ** thay vì 7 ký tự (chặt hơn, tương thích); (2) Khoa không có quyền ghi GitHub nên Minh đăng comment và merge thay (mục 4 "Minh chỉ định người merge thay").
