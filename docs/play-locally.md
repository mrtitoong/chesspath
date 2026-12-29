# Chơi bản build local (dành cho Product Owner)

Hướng dẫn này để tự cài và chơi ChessPath trên máy Windows của bạn, không cần
đưa lên mạng, không tốn chi phí. Verify trên bản build từ `main` sha
`4eb3272`, Node `v24.19.0`, pnpm `9.15.0` (Windows), xem §5.

## 1. Cài một lần

- **Node.js bản 24.x** (đúng dải `>=24 <25` repo yêu cầu). Tải bản LTS tại
  [nodejs.org](https://nodejs.org/), cài xong mở lại PowerShell rồi kiểm:
  ```
  node -v
  ```
  Phải ra `v24.x.x`. Nếu máy đang có bản khác (18/20/22), gỡ và cài lại bản 24.
- **Git for Windows**: tải tại [git-scm.com](https://git-scm.com/download/win),
  cài mặc định (Next liên tục).
- **pnpm** (bản đúng theo repo là `9.15.0`, đi kèm Node qua Corepack, không
  cần cài riêng):
  ```
  corepack enable
  ```
  Nếu báo lỗi `EPERM`/"access is denied": đóng PowerShell, mở lại bằng chuột
  phải chọn **Run as administrator**, chạy lại dòng trên.
- **Code**: tải repo bằng Git vào một thư mục trên máy, ví dụ `C:\chesspath`:

  ```
  git clone https://github.com/mrtitoong/chesspath.git C:\chesspath
  ```

  Không muốn cài Git thì tải bằng ZIP, làm đúng theo thứ tự sau (quan trọng,
  bỏ qua sẽ bị lỗi):
  1. Trên trang GitHub của repo, bấm nút xanh **Code** → **Download ZIP**.
  2. Nếu máy đã có thư mục `C:\chesspath` từ lần trước, **xóa hẳn thư mục đó
     trước** khi giải nén bản mới (giải nén đè lên bản cũ không xóa các file
     đã bị bỏ khỏi repo, để lại file rác gây lỗi khó hiểu).
  3. Giải nén file ZIP vừa tải vào ổ `C:\` (chuột phải vào file ZIP → **Extract
     All...** → chọn `C:\`).
  4. GitHub luôn giải nén ZIP ra thêm một lớp thư mục tên `chesspath-main`
     (ví dụ ra `C:\chesspath-main`) — đây **chưa phải** đích cuối cùng. Đổi
     tên thư mục đó thành `chesspath` (chuột phải vào thư mục → **Rename**)
     để được đúng đường dẫn `C:\chesspath`.
  5. Kiểm lại: mở `C:\chesspath`, phải thấy file `package.json` nằm ngay
     trong đó (không nằm trong một thư mục con nào nữa). Nếu không thấy,
     chưa đúng — lặp lại bước 4.

  Mỗi lần có bản mới: tải ZIP mới rồi làm lại từ bước 2 (luôn xóa thư mục cũ
  trước), bỏ qua lệnh `git pull` ở bước 2 của mục kế tiếp bên dưới.

## 2. Mỗi lần có bản build mới (hoặc lần đầu)

Mở PowerShell, vào đúng thư mục code rồi kiểm pnpm đã đúng bản:

```
cd C:\chesspath
pnpm -v
```

Phải ra `9.15.0` (pnpm tự chọn đúng bản nhờ Corepack đọc `packageManager`
trong `package.json` của repo — chỉ đúng khi đang ở trong thư mục này). Rồi
chạy lần lượt:

```
git pull
pnpm install
pnpm run build
pnpm --filter web run preview --port 4173 --strictPort
```

(Dùng bản ZIP thay vì git: bỏ dòng `git pull`; thay vào đó xóa thư mục
`C:\chesspath` cũ, tải ZIP mới và làm lại đúng các bước giải nén ở mục 1 —
đừng giải nén đè trực tiếp lên thư mục cũ — rồi mới chạy 3 lệnh còn lại.)

Lệnh cuối sẽ in ra một dòng dạng:

```
➜  Local:   http://localhost:4173/
```

Mở đúng URL đó (thường là `http://localhost:4173/`) bằng trình duyệt (Chrome/Edge).
Cửa sổ PowerShell phải **để nguyên, không đóng** trong lúc chơi — đóng cửa sổ
là server tắt, trang sẽ không vào được nữa. Chơi xong, bấm `Ctrl+C` trong
PowerShell để dừng server.

## 3. Chơi lại từ đầu (xóa tiến độ)

Tiến độ lưu trong trình duyệt (localStorage), không lưu trên server, nên có 2 cách:

- **Nhanh nhất**: mở bằng cửa sổ ẩn danh (Incognito/InPrivate) — mỗi lần mở
  mới là một lượt chơi mới, không cần xóa gì.
- **Trên cửa sổ đang chơi**: bấm `F12` mở DevTools → tab `Console` → gõ:
  ```js
  localStorage.removeItem("progress_events");
  ```
  rồi nhấn Enter, sau đó `F5` để tải lại trang.

## 4. Lỗi hay gặp

- **PowerShell báo "... cannot be loaded because running scripts is disabled
  on this system"** khi chạy `pnpm`/`corepack`: PowerShell đang chặn script.
  Cách nhanh nhất là chạy đúng các lệnh ở trên trong **Command Prompt
  (cmd.exe)** thay vì PowerShell. Nếu muốn dùng PowerShell, chạy một lần:
  ```
  Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
  ```
- **"Port 4173 is already in use"**: đang có một cửa sổ preview khác chạy sẵn
  (hoặc chưa tắt hẳn lần chơi trước) — đóng cửa sổ PowerShell cũ đó, hoặc chạy
  với cổng khác: `pnpm --filter web run preview --port 4181 --strictPort` rồi
  mở `http://localhost:4181/`.
- **Nếu có hiện cảnh báo "Windows Defender Firewall has blocked some
  features..."** khi server khởi động lần đầu: bấm **Allow access** — server
  chỉ lắng nghe trên máy mình (localhost), không mở ra mạng ngoài.
- **Trang trắng, hoặc lỗi liên quan "WebAssembly"/"Incorrect response MIME
  type" trong Console khi vào Trận thực hành**: xác nhận đang chạy đúng bản
  build mới nhất (`git pull` rồi build lại) — lỗi MIME `.wasm` của công cụ
  test nội bộ cũ đã sửa ở PR #58, bản `pnpm --filter web run preview` không
  gặp lỗi này (đã verify, xem §5).
- **`pnpm install` báo lỗi "Unsupported engine"**: Node chưa đúng bản 24.x,
  quay lại bước 1.
- **Vẫn kẹt sau khi thử các cách trên**: báo lại cho đội kỹ thuật kèm ảnh
  chụp màn hình Console (`F12` → tab Console) và dòng lệnh đã chạy.

## 5. Verify (dành cho người chuẩn bị bản build)

Từ checkout sạch (`git clone` mới, không dùng bản build cũ của ai khác), trên
máy có Node `v24.19.0` / pnpm `9.15.0`:

```
pnpm install
pnpm run build
pnpm --filter web run preview --port 4173 --strictPort
```

- `pnpm install`: chạy sạch, không lỗi.
- `pnpm run build`: build sạch cả 11 package, `apps/web/dist` có
  `engine/stockfish-19-lite-single.wasm`.
- `curl -I http://localhost:4173/engine/stockfish-19-lite-single.wasm` trả về
  `Content-Type: application/wasm` (đúng, không bị serve sai MIME như lỗi cũ
  của `tools/static-server.mjs` đã sửa ở PR #58).
- Chạy thử bằng Playwright hết một lượt: vào lộ trình → học xong Bài 1 →
  checkpoint báo chưa đủ điều kiện, nút "Về Lộ trình" quay lại đúng → nạp sẵn
  tiến độ cả 3 bài (localStorage) → làm bài kiểm 10 câu, đạt 8/10 → báo đạt →
  bấm "Trận thực hành" → vào được ván đấu thật, nút "Mời hòa" xuất hiện (nghĩa
  là Stockfish wasm đã tải và chạy được) — **pass**, không lỗi Console/trang.
- `node tools/checkpoint-check.mjs` (dùng `tools/static-server.mjs`, cổng 4177) trên cùng bản build: cũng pass hết AC1/AC2.
- `--strictPort` làm lộ đúng lỗi "Port 4173 is already in use" khi cổng đã
  bận (đã tái hiện thật), thay vì Vite âm thầm nhảy sang cổng khác không báo
  — đúng hành vi mô tả ở §4. Cổng thay thế
  `pnpm --filter web run preview --port 4181 --strictPort` cũng verify chạy
  được, trả về trang chủ `200`.
