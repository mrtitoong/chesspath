# ADR-009 — Cách đếm trần 400 dòng của PR: ngoại lệ cho dữ liệu và file sinh tự động

- Ngày: 2026-12-07 · Người quyết định: Khoa (Technical Director) · Trạng thái: **ĐÃ CHẤP NHẬN** · Đổi số 07/12: bản đầu ghi nhầm là ADR-007 (số này đã dùng cho "PO approvals 01/12") (quyết định kỹ thuật thuộc quyền TD; không đổi phạm vi hay cơ chế game)
- Liên quan: TDD §13 (quy tắc nhánh/PR), §15 (schema nội dung), backlog DoD; nhánh `chore/TDD3-content-schemas` (Nam xin ngoại lệ)

## Bối cảnh

- TDD §13 và DoD ghi "PR ≤ 400 dòng" nhưng chưa nói cách đếm. Mục đích của trần là để người review đọc kỹ được **logic**.
- Ba nhánh đầu của Nam: A1 = 393 dòng code/config (chưa tính `pnpm-lock.yaml` 1.152 dòng và `reports/`), A2 = 166 dòng, content-schemas = 640 dòng, trong đó 575 dòng là JSON schema + ví dụ (`data/schemas`, `data/examples`) và 65 dòng Python.
- Schema và ví dụ là một khối thống nhất: các file `$ref` lẫn nhau, `check_schemas.py` chạy trên toàn bộ. Tách ra thì từng PR nhỏ không tự kiểm được (ví dụ trỏ tới schema chưa có), không giúp review tốt hơn.

## Quyết định

1. Trần **400 dòng chỉ áp cho code và config viết tay** (`*.ts`, `*.tsx`, `*.js`, `*.mjs`, `*.py`, `package.json`, `tsconfig*.json`, `eslint.config.js`, YAML CI…), tính dòng thêm + xóa.
2. **Không tính** vào trần: lockfile (`pnpm-lock.yaml`); bằng chứng trong `reports/`; file sinh tự động có ghi rõ lệnh sinh.
3. **Dữ liệu thiết kế** (`data/**/*.json`, `locales/**`, `tests/fixtures/**/*.json`) được vượt trần khi đủ cả 3 điều kiện:
   - Phần code/config trong cùng PR vẫn ≤ 400 dòng.
   - CI bước schema xanh trên toàn bộ dữ liệu trong PR.
   - Có người kiểm **nội dung** khác người soạn: schema → TD hoặc người không soạn; nội dung bài học → Hà (đúng cờ) + Lan (đúng thiết kế); fixture luật cờ → người không soạn fixture đó.
4. PR dữ liệu > 1.000 dòng vẫn nên tách theo đơn vị tự kiểm được (theo cấp, theo nhóm fixture). Đây là khuyến nghị, không phải chặn cứng.
5. A3 thêm vào CI script in số dòng code/config của PR (loại trừ theo mục 2–3) và **cảnh báo** khi > 400. Không chặn cứng: TD quyết từng trường hợp.

## Hệ quả

- `chore/TDD3-content-schemas` được chấp nhận là ngoại lệ dữ liệu: 65 dòng code + 575 dòng JSON.
- Các thẻ C12 (40 file JSON), A5a/A5b-2/A5c (fixture 98 ca của Hà) không phải tách PR vì số dòng JSON.
- Rủi ro: dữ liệu lớn khó review từng dòng → bù bằng kiểm schema tự động và người kiểm nội dung riêng.

> Ghi chú đưa vào repo (22/12/2026, Khoa): nội dung chép nguyên văn bản đã chấp nhận 07/12, không đổi quyết định. Lệnh đếm đang dùng khi review: `git diff --numstat <base>...<head> -- . ':!pnpm-lock.yaml' ':!reports/**' ':!data/**' ':!locales/**' ':!tests/fixtures/**/*.json'`.
