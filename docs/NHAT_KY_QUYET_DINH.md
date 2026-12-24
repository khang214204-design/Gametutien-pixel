# Nhật ký quyết định

## 24/12/2026 · Người dùng duyệt
1. Game chạy trên trình duyệt, ưu tiên điện thoại, đóng gói Android sau.
2. Điểm nhấn cốt truyện: kình địch không đánh đến chết (không làm kế thừa đệ tử).
3. Bản đầu chỉ làm Chương 1: xuyên không đến hết trận Hắc Ngao.

## Đề xuất tạm dùng trong kế hoạch
- Trần cảnh giới Chương 1 là Luyện Khí tầng 12, không có Trúc Cơ. Vào boss ở tầng 10 hoặc 12.
- Tầng 11–12 là tùy chọn; linh dược hộ mạch nhặt trong rừng.
- Phaser 3 + TypeScript: chờ C kiểm chứng.

## 24/12/2026 · Công nghệ (A chốt, dựa trên báo cáo 1.1 và build thử trên máy này)
- Phaser 3.90.0, Vite 8.4.6, TypeScript 7.1.2; ghim đúng phiên bản.
- Node ở đây báo `android arm64`, không phải `linux-arm64` như báo cáo 1.1. npm tự cài đúng gói android-arm64.
- `npx vite` / `npx tsc` bị "Permission denied". Script npm phải gọi qua Node: `node node_modules/vite/bin/vite.js`, `node node_modules/typescript/bin/tsc`.
- Đã thử: kiểm tra kiểu và build một trang Phaser trống đều chạy. Chưa thử hiển thị trên trình duyệt.

## 24/12/2026 · Để sau (người dùng)
- Dùng Suno (nhạc) và Canva AI (ảnh bìa, tranh, chân dung): chưa quyết định. Hiện F vẽ và G tạo tiếng bằng code.
- Khi bàn lại cần biết: game có kiếm tiền không, gói Suno/Canva đang dùng. Theo trang trợ giúp Suno, bài tạo từ gói miễn phí chỉ dùng phi thương mại.

## 24/12/2026 · Hướng hình ảnh (từ 3 ảnh tham khảo của người dùng)
Ảnh phần game ở `docs/tham-khao/`: chỉ học cách làm, không chép hình, nhân vật, giao diện.
- `lang`, `dia-hinh`: góc nhìn chính, từ trên xuống hơi nghiêng (thấy mặt trước nhà, cây, vách đá); chi tiết dày, nhiều lớp cây cỏ. Không làm isometric.
- `anh-sang`: ánh nắng ấm theo mảng, bóng đổ dài.
- `bo-cuc-nut`: cần ảo bên trái, nút đánh lớn bên phải và nút chiêu xếp vòng cung, máu/linh lực góc trái trên, bản đồ nhỏ góc phải trên.
- `tui-do`: bảng túi đồ, khung gỗ và kim loại; bong bóng thoại ngắn trên đầu nhân vật.
- A đề xuất, thay mốc cũ: màn hình gốc 640x360 (thay 480x270), ô 32x32 (thay 16x16), nhân vật cao khoảng 40 px trong khung 48x48. Chốt sau khi người dùng xem mẫu.
- Nhân vật chính do nhóm tự vẽ; tách lớp thân, tóc, áo để sau này đổi được.

## 24/12/2026 · Người chơi tự tạo nhân vật (người dùng chốt)
- Có màn hình tạo nhân vật khi vào game; chỉ đổi ngoại hình, không ảnh hưởng chỉ số.
- A đề xuất mức bản đầu: đặt tên, 2 dáng (nam/nữ), 4 kiểu tóc mỗi dáng, 4 màu tóc, 3 màu da, 4 màu áo, nút ngẫu nhiên.
- Hình ghép từ các lớp thân, áo, tóc; mọi động tác phải có đủ các lớp. Thoại không phụ thuộc giới tính.

## 24/12/2026 · Tạo hình nhân vật tu tiên mới & Repo GitHub (người dùng chốt)
- **Tạo hình nhân vật mới** (`docs/tham-khao/mau-nhan-vat-tu-tien.jpg`): chuyển từ dáng thợ săn áo vải mộc sang phong cách **Nam/Nữ Tu Tiên** cổ trang thanh thoát hơn — tóc dài búi đỉnh đầu (nữ có trâm cài), áo bào vạt chéo tông đỏ thẫm – xám đen viền vàng/đồng thau, nữ có tay áo rộng và dải lụa; tách 3 lớp (`thân` gồm lông mày, `áo + giày`, `tóc`).
- **Cỡ khung nhân vật nâng lên `64×64` (người dùng chốt Hướng 1):** bản vẽ tay `48×48` quá chật làm nhân vật bị chibi/xấu hơn mẫu gốc; chuyển sang **tách trực tiếp từ ảnh mẫu `mau-nhan-vat-tu-tien.jpg` và dọn nét pixel ở cỡ `64×64`** (nhân vật cao ~54–58 px, giữ nguyên tỷ lệ cao thanh và thần thái khuôn mặt) trên nền ô `32×32`, màn hình `640×360`.
- **Repo GitHub:** chuyển sang **riêng tư (private)**. (Gói GitHub Free không bật được GitHub Pages cho repo riêng tư; bản thử web chạy qua server nội bộ trên máy hoặc xuất gói riêng khi cần.)
- **Lộ trình engine (người dùng chốt):** làm và kiểm thử trên **web (Phaser 3 + TypeScript)** trước để người dùng test sớm; khi game gần hoàn chỉnh sẽ **chuyển sang Godot**. Vì vậy mọi tài nguyên (PNG/JSON sprite, WAV, font TTF) và toàn bộ dữ liệu game (thoại, nhiệm vụ, chỉ số, vật phẩm, bản đồ JSON) phải tách độc lập khỏi Phaser để mang thẳng sang Godot không phải làm lại.
- **Hiển thị web di động cả ngang và dọc (người dùng chốt):** bản web phải chơi thoải mái ở **cả màn hình ngang lẫn màn hình dọc** — không để game co nhỏ thành dải hẹp có viền đen lớn khi cầm dọc; tự chuyển bố cục camera, HUD và cụm cần ảo/nút cảm ứng khi xoay ngang ↔ dọc mượt mà, giữ sắc nét pixel và không kẹt phím.

## 24/12/2026 · Cốt truyện mở đầu Chương 1 (người dùng chốt)
- Lâm Thanh nợ A Nghi 30 linh thạch; được khất, không tính lãi.
- Trong hang chỉ có sách thổ nạp luyện khí và nhẫn khóa. Tàn quyển Thập Nhị Chu Thiên nằm trong nhẫn, có được khi nhẫn mở ở tầng 10.

## 25/12/2026 · Vũ khí mở đầu (người dùng chốt)
- Lâm Thanh có con dao săn cũ (phẩm xám, di vật của chủ cũ) ngay từ lúc tỉnh lại, theo GDD mục 23. Quyết định này thay cho đoạn đánh tay không rồi mượn kiếm của Mộc Sinh.
