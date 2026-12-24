# Kế hoạch & phân công: Tu Tiên Pixel RPG

Trạng thái: **đã duyệt** (24/12/2026). Đang làm Đợt 1.
Nguồn: GDD do bạn soạn (15 mục). File gốc được giữ nguyên, mọi bổ sung nằm ở file riêng.

## 1. Mục tiêu bản chơi thử đầu tiên

Làm trọn **Chương 1**, từ đầu đến hết trận Hắc Ngao (GDD Mục 2, 7, 8, 9):

xuyên không → hang động → làng (4 giai đoạn) → Khu Rừng Biên Giới → mở nhẫn, tàn quyển → boss Hắc Ngao → màn hình kết chương.

**Có trong bản này:** tạo nhân vật (tên, dáng, tóc, màu), di chuyển và đánh cận chiến, một chiêu linh khí, thiền định/đột phá Luyện Khí 1–12, bảng hệ thống, nhiệm vụ, hội thoại, túi đồ, mua bán đơn giản, lưu game.

**Để sau:** Vùng Thương Nguyên (Mục 10–15), tông môn, luyện đan, đấu giá, pháp bảo và affix, linh thú, bay kiếm, kế thừa đệ tử, Trúc Cơ trở lên.

Lý do: Chương 1 đã đụng đến mọi hệ thống lõi. Nếu đánh nhau và tu luyện chưa vui thì làm thêm bản đồ cũng không cứu được.

## 2. Những chỗ GDD cần chốt hoặc bổ sung

| # | Vấn đề | Đề xuất tạm dùng |
|---|---|---|
| 1 | Mục 9 cho phép vào boss khi "đi thẳng lên Trúc Cơ"; Mục 10 lại nói chưa lên Trúc Cơ trong map này | Trong Chương 1 và Thương Nguyên chỉ có hai trường hợp: tầng 10 hoặc tầng 12. Không có Trúc Cơ |
| 2 | Mục 10 cho đổi đồ "khởi đầu phù hợp Trúc Cơ", ngược với trần tầng 12 | Đổi thành đồ cho Luyện Khí hậu kỳ |
| 3 | Tầng 12 tốn linh khí bằng cả tầng 1–10 cộng lại, nhưng phải đạt ngay trong khu rừng | Đặt điểm linh khí đậm đặc và nhiệm vụ riêng trong rừng; tầng 11–12 là tùy chọn |
| 4 | Tầng 11 bắt buộc có thuốc hộ mạch nhưng chưa nói lấy ở đâu | Nhặt linh dược hàn tính trong rừng |
| 5 | "4 tông môn khởi điểm" được nhắc nhiều lần nhưng chưa có tên, vị trí, thời điểm gia nhập | Chưa cần cho Chương 1; E đề xuất trước khi làm Thương Nguyên |
| 6 | Chưa chọn điểm nhấn khác biệt: kế thừa đệ tử hay kình địch không chết | Kình địch: hợp cốt truyện tuyến tính và rẻ hơn nhiều |
| 7 | Mục 13 dẫn hệ thống (system) về Mục 8, đúng ra là Mục 2 | Lỗi dẫn chiếu, chỉ cần sửa |
| 8 | Chưa có: nền tảng, công nghệ, góc nhìn, độ phân giải, điều khiển, công thức chỉ số, giao diện, âm thanh | Xem Mục 3; phần còn lại do E và B viết ở Đợt 1 |

## 3. Hướng kỹ thuật đề xuất

- **Phaser 3 + TypeScript, chạy trên trình duyệt**, ưu tiên điện thoại, đóng gói Android sau. Máy này có Node nhưng không có Godot và Java, nên đây là cách để nhóm tự build và để bạn mở thử ngay.
- Góc nhìn từ trên xuống, 4 hướng; ô 32×32; màn hình ngang 640×360 phóng to theo số nguyên.
- Điều khiển: cần ảo + nút đánh, né, chiêu, tương tác; có bàn phím trên máy tính.
- Nội dung (thoại, nhiệm vụ, quái, chỉ số) nằm trong file JSON, để E chỉnh mà không phải sửa code.

## 4. Phân công

| Thành viên | Phụ trách chính | Sản phẩm |
|---|---|---|
| **A · Trưởng nhóm** | Giữ phạm vi, giao việc, chốt mâu thuẫn GDD, nghiệm thu | Kế hoạch, nhật ký quyết định |
| **B · Lập trình viên** | Khung game, combat, tu luyện, nhiệm vụ, lưu game, boss; ghép hình và tiếng vào game | Mã nguồn, bản chơi được |
| **C · Nghiên cứu viên** | Kiểm chứng công nghệ; tìm font tiếng Việt, tài nguyên hình và tiếng có giấy phép dùng được; tham khảo combat | Báo cáo ngắn, bảng tài nguyên kèm giấy phép |
| **E · Người viết** | Đặc tả Chương 1, thoại, nhiệm vụ, tên và mô tả vật phẩm, bảng chỉ số bản đầu | Đặc tả, file nội dung JSON |
| **D · Kiểm thử viên** | Kịch bản kiểm thử, chạy thử từng bản, kiểm tra cân bằng tầng 10 so với tầng 12 | Danh sách lỗi, báo cáo |
| **A1 · Người đánh giá** | Duyệt đặc tả, mã nguồn và chất lượng trải nghiệm trước khi qua đợt mới | Đạt / cần sửa, kèm lý do |
| **artpixel · Hoạ sĩ pixel** | Bảng màu và phong cách chung, nhân vật, quái, bản đồ, giao diện, hiệu ứng | Hướng dẫn phong cách, sprite sheet, tileset |
| **music-plx · Âm thanh** | Tiếng đánh, giao diện, môi trường; nhạc nền từng khu và nhạc boss | Danh sách âm thanh, file âm thanh dùng được trong game |

## 5. Các đợt làm việc

Mỗi đợt chỉ mở khi đợt trước đạt.

### Đợt 1 · Chốt nền
| Việc | Ai | Cần xong trước | Đạt khi |
|---|---|---|---|
| 1.1 Kiểm chứng công nghệ, danh sách tài nguyên | C | – | Có khuyến nghị rõ; mỗi tài nguyên có link và giấy phép |
| 1.2 Đặc tả Chương 1: cảnh, NPC, nhiệm vụ, chỉ số | E | – | Mọi nhiệm vụ có điều kiện bắt đầu, mục tiêu, thưởng; xử lý điểm 1–4 ở Mục 2 |
| 1.3 Duyệt đặc tả | A1 | 1.2 | Không còn mâu thuẫn với GDD |
| 1.5 Bảng màu, phong cách, nhân vật chính mẫu (đi, đánh, né) | artpixel | – | Bạn duyệt phong cách trước khi vẽ hàng loạt |
| 1.6 Hướng âm thanh, bộ tiếng mẫu, 2 đoạn nhạc | music-plx | – | Bạn nghe thử và chọn hướng |
| 1.7 Danh sách âm thanh đầy đủ theo cảnh | music-plx | 1.3, 1.6 | Phủ đủ các cảnh Chương 1 |
| 1.4 Khung dự án và cấu trúc dữ liệu | B | 1.1, 1.3 | Mở được trên trình duyệt, nhân vật đi lại và va chạm |

### Đợt 2 · Thử độ vui của combat
| Việc | Ai | Cần xong trước | Đạt khi |
|---|---|---|---|
| 2.1 Đánh, né, chiêu linh khí, một loại quái | B | 1.4 | Một phòng thử đánh được trọn vòng |
| 2.4 Hình quái thử nghiệm, hiệu ứng đánh; tiếng đánh, trúng, né | artpixel, music-plx | 1.5, 1.6 | Đã ghép vào phòng thử trước khi làm 2.3 |
| 2.2 Kịch bản kiểm thử | D | 1.3 | Phủ toàn bộ luồng Chương 1 |
| 2.3 Chạy thử và đánh giá cảm giác đánh | D, A1 | 2.1, 2.4 | Không còn lỗi chặn |
| **Bạn chơi thử và quyết định đi tiếp** | Bạn | 2.3 | Bạn thấy đánh "đã tay" |

### Đợt 3 · Mở đầu và làng
| Việc | Ai | Cần xong trước | Đạt khi |
|---|---|---|---|
| 3.1 Toàn bộ thoại và dữ liệu nhiệm vụ | E | 1.3 | JSON hợp lệ, nạp được vào game |
| 3.2 Hội thoại, nhiệm vụ, túi đồ, tu luyện, lưu game | B | 2.3 | Chơi được từ xuyên không đến lúc rời làng |
| 3.4 Hình hang, làng, NPC, giao diện; nhạc và tiếng môi trường | artpixel, music-plx | 2.3 | Đúng phong cách đã duyệt, đã ghép vào game |
| 3.5 Các lớp ngoại hình: 2 dáng, 4 kiểu tóc mỗi dáng, đủ động tác | artpixel | 2.3 | Ghép mọi lựa chọn không lệch lớp |
| 3.6 Màn hình tạo nhân vật, đặt tên có dấu tiếng Việt | B | 3.5 | Nhân vật tạo ra hiện đúng trong game và sau khi tải lại |
| 3.3 Kiểm thử và duyệt | D, A1 | 3.1, 3.2, 3.4, 3.6 | Đi hết không kẹt; lưu và tải đúng |

### Đợt 4 · Rừng và Hắc Ngao
| Việc | Ai | Cần xong trước | Đạt khi |
|---|---|---|---|
| 4.1 Khu rừng, nhẫn, tàn quyển, tầng 11–12 | B | 3.3 | Cả hai lối tầng 10 và 12 đều tới được boss |
| 4.2 Boss 3 pha | B | 4.1 | Đủ các đòn và điểm yếu theo Mục 9 |
| 4.5 Hình khu rừng, Hắc Ngao; nhạc và tiếng boss | artpixel, music-plx | 3.3 | Đòn báo trước nhìn và nghe đều nhận ra được |
| 4.3 Cân bằng và kiểm thử toàn chương | D | 4.2, 4.5 | Thắng được ở cả hai lối; tầng 12 dễ hơn nhưng không áp đảo |
| 4.4 Duyệt cuối, giao bản chơi thử | A1, A | 4.3 | Bạn chơi trọn chương |

Sau đó mới lập kế hoạch cho Vùng Thương Nguyên, theo thứ tự: thành → Đồng Cỏ → Mỏ → Bến Sông Lam → Phế Tích.

## 6. Cách làm việc

- Mỗi việc có một người chịu trách nhiệm. B không tự duyệt mã của mình.
- Thay đổi so với GDD phải ghi vào nhật ký quyết định; thay đổi cốt truyện phải hỏi bạn.
- Đăng tải, phát hành hoặc mua tài nguyên luôn cần bạn đồng ý.

## 7. Rủi ro chính

1. **Phạm vi phình to**: GDD lớn hơn nhiều so với một bản đầu. Cách giữ: khóa danh sách "để sau".
2. **Combat không vui**: phát hiện sớm bằng Đợt 2.
3. **Đồ họa chắp vá** từ nhiều nguồn: họa sĩ giữ một bảng màu chung, mọi hình đều theo đó.
4. **Thử nghiệm hạn chế**: máy này không có sẵn Chromium, nên cảm giác chơi phải nhờ bạn thử trên trình duyệt điện thoại.
