# Khuyến nghị

Dùng **Phaser 3.90.0 + TypeScript + Vite** cho bản Chương 1. Dù Phaser 4 đã có bản ổn định mới (4.3.0, tháng 12/2026), 3.90 được xem là nhánh cuối ổn định và giảm rủi ro cho đội đang theo tài liệu/API Phaser 3; nếu chọn Phaser 4 thì cần khóa đúng tài liệu và kiểm chứng lại mọi ví dụ. Phaser có Scale FIT/RESIZE, input pointer đa điểm, tilemap và Web Audio; 480×270 là canvas logic phù hợp, nhưng thiết bị có tỉ lệ màn hình khác sẽ có dải trống hoặc phải dùng camera crop. Bật `pixelArt`, `roundPixels`, `antialias:false`, CSS `image-rendering:pixelated`; giữ kích thước hiển thị là bội số nguyên của 480×270 khi có thể.

## Công nghệ và rủi ro

- **Phaser 3.90.0 / TypeScript / Vite**: pin phiên bản chính xác trong lockfile, không dùng `latest`. Pointer events hỗ trợ nhiều pointer; cần ảo tự triển khai bằng pointer IDs, tránh một pointer bị nút đánh chiếm. Tilemap hỗ trợ JSON/Tiled; dùng tile 16×16 và bản đồ Tiled JSON/CSV.
- Âm thanh di động thường cần tương tác người dùng đầu tiên để mở AudioContext; nút “Chạm để bắt đầu”, điều chỉnh âm lượng và fallback khi WebAudio bị chặn. Kiểm tra Safari iOS/Chrome Android thực tế.
- **Android ARM64**: mục tiêu thiết bị là Android arm64, không Linux arm64. Phaser chạy trong trình duyệt/WebView; đóng gói APK bằng Capacitor cần Android SDK/JDK/Gradle. Các ghi chú npm/esbuild linux-arm64 không mô tả nền tảng đích Android và cần đánh giá lại khi đóng gói native.
- So sánh: **Godot 4** có editor và export Android tốt nhưng nặng; **PixiJS** render 2D nhẹ, nhưng thiếu game framework tích hợp (scene/physics/input/audio), tăng lượng tự viết. Phaser phù hợp hơn tốc độ bản thử.

## Tài nguyên tham khảo

| Loại | Gói/link cụ thể | Tác giả | Giấy phép; thương mại; ghi công | Kết quả kiểm tra |
|---|---|---|---|---|
| Font pixel tiếng Việt | Xem phần kiểm tra font bên dưới | — | SIL OFL 1.1; thương mại được; giữ license | VT323 và Tiny5: 146/146 cmap theo kết quả kiểm tra của A. |
| Tiếng đánh/va chạm | [Meta Open Sound — Oculus Audio Pack 1](https://github.com/facebookincubator/Meta-open-sound/tree/main/corpora/oculus-audio-pack) | Meta Creative Audio team | CC BY 4.0 theo LICENSE bộ; thương mại được; phải ghi công theo ATTRIBUTION.md | Có game/VR SFX, nhưng chưa xác nhận cụ thể cue đánh/va chạm trong catalog. |
| Tiếng giao diện | [Meta Open Sound — Oculus Audio Pack 1](https://github.com/facebookincubator/Meta-open-sound/tree/main/corpora/oculus-audio-pack) | Meta Creative Audio team | CC BY 4.0 theo LICENSE bộ; thương mại được; phải ghi công theo ATTRIBUTION.md | README liệt kê themed UI sets. |
| Nhạc màu sắc Á Đông (yên bình/căng thẳng/boss) | không tìm được | không tìm được | không tìm được | Không tìm được ba track cụ thể trong một lượt tìm. |
| Tileset rừng 16×16, thú sói 4 hướng | Ngoài phạm vi; họa sĩ sẽ vẽ | — | — | — |

Kenney Tiny Town và Tiny Dungeon: **chưa xác minh tại nguồn** trong lượt này; không dựa vào ghi chú CC0 cũ làm căn cứ cấp phép.

## Tham khảo combat điện thoại

- [The Swords of Ditto](https://www.devolverdigital.com/games/the-swords-of-ditto): top-down action; áp dụng đòn quét có telegraph rõ bằng vùng sáng/hướng chém, né có khoảng bất tử ngắn và cooldown dễ đọc.
- [Hyper Light Drifter](https://www.heartmachine.com/hld/): nhịp đánh/né nhanh; giữ khoảng nghỉ giữa telegraph và va chạm, kẻ địch có silhouette/hướng nhìn dễ đọc trên màn hình nhỏ.
- [Wayward Souls](https://www.noodlecake.com/games/wayward-souls/): thiết kế cho mobile; cụm điều khiển ảo ở hai góc, nút hành động cách nhau và đủ lớn; né gắn một nút riêng, tránh đặt sát vùng joystick.

Đây là suy luận thiết kế từ gameplay/trang giới thiệu, không phải đo usability.

## Font pixel tiếng Việt (A kiểm tra, 24/12/2026)

Đọc bảng ký tự (cmap) trong file font: cả ba có đủ 146/146 chữ tiếng Việt có dấu và không dấu được kiểm tra. Nguồn: kho Google Fonts trên GitHub (`ofl/`), giấy phép SIL OFL 1.1, dùng thương mại được, phải giữ file giấy phép kèm font. Ảnh mẫu ở `docs/font-mau/`.

| Font | Nhận xét từ ảnh mẫu (vẽ không khử răng cưa) | Đề xuất |
|---|---|---|
| VT323 | Dễ đọc nhất ở cỡ 16; vài nét chưa đều. Câu mẫu 73 ký tự rộng 475 px | Thoại, nhiệm vụ: cỡ 16 |
| Tiny5 | Nét đều ở cỡ 8 và 16; méo ở 10, 12, 20. Dấu cao, cần chừa thêm dòng | Nhãn nhỏ, số: cỡ 8 |
| Handjet | Hẹp, nét không đều ở các cỡ đã thử | Dự phòng |

Font thay cho đề xuất Noto Sans Mono ở trên. File: `assets/fonts/`. Chưa thử trong trình duyệt; B cần kiểm tra lại khi dựng khung game, vì trình duyệt có thể làm mờ nét.
