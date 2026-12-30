# Hội Trại Xuân - Vote báo tường

Web vote báo tường bằng mã QR. Trang web chạy trên GitHub Pages, dữ liệu lưu ở Google Sheet qua Apps Script.

- `config.js`: link API của Apps Script. Không ghi đè file này khi cập nhật.
- `app.js`: giao diện vote và trang quản trị. `gio.js`: cảnh xuân chuyển động. `mau.js`: dữ liệu mẫu cho chế độ xem thử.
- `apps-script/Code.gs`: mã dán vào Google Apps Script.
- `doc-excel.js`: thư viện SheetJS 0.20.3 (Apache-2.0), chỉ tải khi quản trị đọc file danh sách nhân viên.
- Người vote đăng nhập bằng mã nhân viên có trong danh sách ở trang quản trị.

## Văn nghệ (`van-nghe/`)

Web chấm điểm 5 tiết mục văn nghệ, mỗi Gmail chấm mỗi tiết mục một lần từ 5 đến 10 điểm. Địa chỉ cố định: `https://trandinhtuyen-design.github.io/hoi-trai-xuan/van-nghe/`. Dữ liệu lưu ở một Google Sheet riêng qua `van-nghe/apps-script/Code.gs`, không dính tới dữ liệu vote báo tường.
