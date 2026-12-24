# Đặc tả Chương 1 — Tu Tiên Pixel RPG

Trạng thái: bản gửi A1 duyệt. Phạm vi: xuyên không đến kết chương sau Hắc Ngao. Top-down, đánh cận chiến thời gian thực, ưu tiên điện thoại. Tất cả con số dưới đây là baseline để B triển khai và D cân bằng.

## 1. Cảnh và bản đồ

| Thứ tự | Cảnh / lối nối | Tương tác | Quái |
|---|---|---|---|
| 1 | Đường hiện đại → rừng ngoại vi (cắt cảnh) | xe tải, màn hình tỉnh lại | không |
| 2 | Rừng ngoại vi → cửa hang | xác chủ cũ (quan sát), dấu chân, lối hang | chó sói hoang đơn lẻ (chỉ sau tỉnh) |
| 3 | Hang tán tu → cửa hang / ngách bí mật | hài cốt, mộ, sách thổ nạp luyện khí, nhẫn khóa, vách đá/đèn soi | dơi hang; ngách có 2 dơi |
| 4 | Làng, bốn trạng thái dùng chung bản đồ: ngày đầu; hỏi thăm; chuẩn bị; sẵn sàng rời làng. Lối rừng mở ở trạng thái 4 | nhà nhân vật, quán, giếng, bảng tin, NPC, cửa hàng | không |
| 5 | Đường biên giới → bìa rừng → khu rừng sâu → bãi đấu Hắc Ngao; có lối quay làng | dấu chân, rương, điểm thiền linh khí, linh dược hộ mạch, dấu tàn quyển | sói rừng, linh khuyển non, Hắc Ngao |
| 6 | Bãi đấu → màn hình kết chương; quay lại rừng trước khi kết thúc | nhẫn mở, tàn quyển, điểm lưu | không |

Không dùng chuyển vùng ngoài danh sách này. Trên điện thoại, cổng chuyển cảnh phải có vùng tương tác rộng tối thiểu 1 ô nhân vật; tương tác hiện nút ngữ cảnh.

## 2. NPC

| Tên | Vai trò / tính cách | Quan hệ với chủ cũ |
|---|---|---|
| Lâm Thanh | Chủ cũ, thợ săn mồ côi; kín đáo, tốt bụng | nhân vật người chơi nhập xác |
| Bà Từ | trưởng làng, thực tế, thương người | nuôi dạy Lâm Thanh, đã cho mượn tiền thuốc |
| A Nghi | người bán hàng, lanh lợi, hay mặc cả | chủ cũ nợ tiền thuốc/băng vải |
| Mộc Sinh | thợ săn lớn tuổi, cộc nhưng công bằng | dạy Lâm Thanh săn bắn; coi như em út |
| Tiểu Vân | người hái thuốc, tò mò, gan dạ | từng được chủ cũ cứu khỏi thú rừng |
| Kình địch (đề xuất mới): Trác Dã | thợ săn trẻ, tự tin, cạnh tranh có luật | bạn thuở nhỏ; khó chịu vì Thanh được khen, nhưng không thù hận |

Kình địch cài gọn: ở làng thách thi săn dấu chân (không đấu PvP); tại bìa rừng cứu người chơi khỏi mai phục, rồi đấu giao hữu ngắn, dừng khi một bên yếu; cuối chương hẹn gặp lại. Không có trận tử chiến hay khóa nhiệm vụ nếu bỏ qua lời mời.

## 3. Nhiệm vụ

| Mã / nhiệm vụ | Bắt đầu | Mục tiêu / bước | Xong khi | Thưởng | Bắt buộc |
|---|---|---|---|---|---|
| C1-01 Tỉnh lại | cắt cảnh xuyên không | đọc bảng hệ thống; kiểm tra ký ức; đi tới hang | chạm cửa hang | mở giao diện nhiệm vụ, 10 linh khí | Có |
| C1-02 Người nằm trong hang | vào hang | soi hài cốt; an táng; nhặt sách thổ nạp và nhẫn | hoàn tất an táng, nhặt đủ 2 vật | sách thổ nạp luyện khí, nhẫn khóa; mở thiền | Có |
| C1-03 Thổ nạp đầu tiên | xong C1-02 | theo sách thổ nạp, thiền tại điểm sáng đến tầng 1 | đạt Luyện Khí 1 | chiêu Linh Chưởng, 1 bình hồi khí | Có |
| C1-04 Trở về làng | đạt tầng 1 | đi làng, gặp Bà Từ, nhận việc | đối thoại Bà Từ xong | mở hàng, danh sách việc làng | Có |
| C1-05 Món nợ cũ | gặp A Nghi | trả 30 linh thạch hoặc xin khất; nếu khất, nhận cờ nợ | chọn một phương án | băng vải 2; trả đủ thì uy tín +1, khất thì giữ nợ | Có |
| C1-06 Việc của người săn | gặp Mộc Sinh | dọn 3 sói ở rìa, đem thịt về | giao 3 thịt | 40 linh thạch, 25 linh khí | Có |
| C1-07 Thuốc cho người | gặp Tiểu Vân | tìm 2 lá thuốc thường gần giếng/rìa làng | giao đủ | thuốc hồi 1, 20 linh khí | Có |
| C1-08 Thi đấu dấu chân (đề xuất mới) | nói với Trác Dã | tìm 3 dấu chân trước trong khu an toàn | báo kết quả | 30 linh thạch, 30 linh khí; thua vẫn thưởng 20 | Không |
| C1-09 Chuẩn bị lên rừng | xong C1-05, C1-06, C1-07 | nhận băng vải của A Nghi (mua thêm tùy ý); lấy bản đồ của Mộc Sinh; nói với Bà Từ | cổng rừng mở | 50 linh khí, bản đồ thô | Có |
| C1-10 Dấu vết tàn quyển (trong game hiện là "Dấu vết tán tu", để không lộ tàn quyển trước khi mở nhẫn) | vào rừng | kiểm tra 3 dấu vết và rương (40 linh thạch, 1 băng vải, 1 thuốc hồi khí); thiền ở điểm linh khí hiện ra cạnh mỗi dấu vết | mở nhẫn từ túi đồ ở tầng 10, hệ thống xác nhận dấu vết khớp với tàn quyển trong nhẫn | tàn quyển Thập Nhị Chu Thiên, 60 linh thạch, mảnh ngọc hộ mạch, tài nguyên | Có |
| C1-11 Ngách hang (bí ẩn) | có đèn/ánh sáng và tương tác vách đá ở hang | tìm lối nhỏ; hạ 2 dơi; đọc khắc văn | đọc xong | 80 linh khí, 40 linh thạch, 1 thuốc hồi | Không |
| C1-12 Hộ mạch | hái linh dược hàn tính trong rừng | hái 1 cây; dùng cùng mảnh ngọc hộ mạch trong nhẫn khi đột phá tầng 11 | đạt tầng 11 | tầng 11, kỹ năng ổn định nội tức | Không |
| C1-13 Chạm tầng mười hai | đạt tầng 11, đủ linh khí | thiền và đột phá; thất bại vẫn giữ thuốc đã dùng? Không: thuốc chỉ tiêu khi thành công | đạt tầng 12 | chỉ số tầng 12 | Không |
| C1-14 Hắc Ngao | tới bãi đấu, tầng 10 trở lên | né ba kiểu báo đòn; đánh boss 3 pha | Hắc Ngao bị hạ | Yêu Đan, da yêu thú, nanh, 120 linh thạch, kết chương | Có |

## 4. Tu luyện và nhịp tiến độ

Thiền giữ nút 3 giây ở điểm an toàn; nhận linh khí mỗi giây theo cảnh. Kẻ địch không tự cho kinh nghiệm; nhiệm vụ/khám phá cho linh khí để tránh farm. Tầng 1–10 lần lượt cần 20, 30, 45, 60, 80, 105, 135, 170, 210, 255 linh khí (tổng 1110). Mỗi đột phá hồi đầy sinh lực. Tầng 11 cần 300, tầng 12 cần 1110; tổng tầng 11–12 tương đương tầng 1–10. Vì vậy điểm linh khí đậm đặc, thưởng nhiệm vụ và khám phá rừng cung cấp gói 1110 linh khí đủ cho tầng 12 mà không cày quái; tầng 12 là đường tùy chọn.

Đột phá tầng 1–10: thiền đủ ngưỡng, tỷ lệ thành công 100%. Tầng 11: bắt buộc có linh dược hộ mạch và mảnh ngọc hộ mạch, thành công 100%; thiếu một trong hai thì không hiện nút thử. Tầng 12: không cần thuốc, thành công 100% khi đủ ngưỡng. Phản phệ chỉ là hiệu ứng hình/âm khi thiếu điều kiện và xác nhận đột phá: mất 15% sinh lực, không tụt tầng, không mất linh khí; nút cảnh báo rõ. Nhẫn mở sau khi đạt tầng 10 và quay lại tương tác; trong nhẫn có 60 linh thạch, tàn quyển Thập Nhị Chu Thiên (ghi đường vận khí tầng 11 và 12) và mảnh ngọc hộ mạch (phẩm lục). Trước đó không ai nhắc tên tàn quyển. Không khóa boss sau tầng 10.

Nhịp mục tiêu: hang tầng 1; làng sau việc chính tầng 4; rời làng tầng 6; vào rừng tầng 8; nhiệm vụ rừng đưa lên tầng 10; quay lại thiền thêm để đạt tầng 12 nếu muốn. Không bắt buộc chờ thời gian thực.

## 5. Chỉ số bản đầu

HP và sát thương cơ bản. Sát thương nhận/gây sau phòng thủ: `max(1, ATK - DEF) × hệ số chiêu`; người chơi né thành công thì 0. Đòn báo trước tối thiểu 0,7 giây; đánh thường hồi 0,45 giây; Linh Chưởng tốn 20 linh khí, hệ số 1,5, hồi 4 giây.

| Đối tượng | HP | ATK | DEF | Tốc độ / ghi chú |
|---|---:|---:|---:|---|
| Người chơi tầng 1 | 100 | 12 | 2 | né 0,25 giây bất tử |
| Mỗi tầng | +8 | +2 | +1 mỗi 2 tầng | Linh khí tối đa +5/tầng |
| Sói hoang | 45 | 8 | 1 | nhanh, lao thẳng |
| Dơi hang | 30 | 7 | 0 | bay vòng, bổ xuống |
| Linh khuyển non | 90 | 12 | 3 | lao có báo trước |
| Hắc Ngao P1 | 900 | 18 | 5 | cắn, lao; 100–60% HP |
| Hắc Ngao P2 | 900 | 22 | 7 | gọi bóng xám (chỉ 1), quét ngang; 60–25% |
| Hắc Ngao P3 | 900 | 26 | 8 | 2 đòn liên tiếp, hở sườn sau lao hụt; dưới 25% |

Boss có tổng HP 900, không cộng HP giữa pha. Tầng 10: HP 172, ATK 30, DEF 7; tầng 12: HP 188, ATK 34, DEF 8. Tầng 12 giảm số lượt cần đánh, nhưng boss gây sát thương đủ để vẫn phải né. Điểm yếu sau lao hụt cho cửa sổ 1,2 giây. Hắc Ngao chết khi hết HP, rơi Yêu Đan và da yêu thú (GDD Mục 9).

## 6. Vật phẩm và kinh tế

| Vật phẩm | Giá bán/mua | Dùng |
|---|---:|---|
| Linh thạch hạ phẩm | tiền chung | nhiệm vụ, mua đồ |
| Băng vải | mua 20; bán 8 | hồi 35 HP, 1 lần dùng |
| Thuốc hồi khí | mua 25; bán 10 | +30 linh khí |
| Yêu Đan | chưa định giá | Hắc Ngao rơi; để dành đổi trang bị ở Thương Nguyên Thành (GDD Mục 10, 23) |
| Da yêu thú | chưa định giá | Hắc Ngao rơi; để dành rèn đao săn cường hóa (GDD Mục 23) |
| Lá thuốc thường | bán 5 | giao C1-07 |
| Linh dược hộ mạch | không bán | hái trong rừng; điều kiện tầng 11, dùng cùng mảnh ngọc hộ mạch |
| Nanh Hắc Ngao | bán 60 | chứng cứ chiến thắng, không chế tạo |
| Sách thổ nạp luyện khí | không bán | nhặt ở hang, mở thiền (C1-02) |
| Dao săn cũ (phẩm xám) | không bán | di vật của chủ cũ, có từ lúc tỉnh lại (GDD mục 23) |
| Tàn quyển Thập Nhị Chu Thiên | không bán | trong nhẫn trữ vật, có khi nhẫn mở ở tầng 10 |

Nợ: chủ cũ nợ A Nghi 30 linh thạch. Người chơi trả ngay hoặc khất; khất ghi nợ cố định, không phạt lãi và không khóa kết chương. Đã khất thì lúc nào đủ tiền cũng quay lại trả được, và cũng được +1 uy tín. Tiền thưởng nhiệm vụ chính đủ cho lựa chọn trả nợ và mua tối thiểu 2 băng vải.

## 7. Hình và âm thanh theo cảnh

| Cảnh | Hình cần có | Âm thanh cần có |
|---|---|---|
| Xuyên không/rừng ngoại vi | nền đường tối, xe, nhân vật hiện đại và sprite chủ cũ, hiệu ứng chuyển cảnh | xe phanh/va chạm ngắn, ù tai, gió rừng |
| Hang | tileset đá, hài cốt, mộ, quyển, nhẫn, vách bí mật, dơi | giọt nước, gió hang, bước chân, nhặt vật, dơi |
| Làng 4 trạng thái | nhà, quán, giếng, bảng tin, 5 NPC, icon hội thoại/nợ | ambience làng, chim/gà xa, UI, tiếng giao dịch |
| Rừng | 3 lớp cây, đường mòn, dấu vết, rương, điểm linh khí, thuốc | gió lá, côn trùng, bước cỏ, nhặt thuốc |
| Combat thường | người chơi 4 hướng/đánh/né, sói, dơi, linh khuyển, hit flash | đánh trúng/trượt, trúng người, né, quái báo đòn/chết |
| Hắc Ngao | boss 4 hướng, 3 telegraph màu/hình khác nhau, bóng xám, bụi | nhạc boss, gầm 3 biến thể, cắn, lao, quét, hụt và choáng |
| Kết chương | màn hình hệ thống, nhẫn/tàn quyển, chân trời mở | sting kết chương, UI xác nhận |

Âm báo đòn phải phân biệt được khi điện thoại tắt tiếng bằng hình; hiệu ứng không che nhân vật. Danh sách âm thanh là yêu cầu sản xuất, chưa chỉ định file hay nguồn.

## 8. Bổ sung/khác GDD

| Điểm | Bổ sung/khác | Lý do |
|---|---|---|
| Nhìn top-down, điều khiển mobile, ngưỡng tương tác | Đã chốt trong kế hoạch, GDD chưa đặc tả | đủ làm bản đầu |
| Tên NPC, nợ 30, tuyến việc làng | chi tiết mới | biến quan hệ chủ cũ thành nhiệm vụ ngắn |
| Kình địch Trác Dã và thi đấu dấu chân | đề xuất mới | cài điểm nhấn không chết với chi phí nội dung thấp |
| Hắc Ngao bị hạ, rơi Yêu Đan và da yêu thú | sửa cho đúng GDD Mục 9; bản trước cho bỏ chạy và chỉ để lại nanh | GDD Mục 10 và 23 dùng hai món này để đổi trang bị ở chương sau |
| Cấp linh khí, chỉ số, giá và thưởng | số liệu mới | baseline cần chỉnh sau kiểm thử |
| Tầng 11 cần linh dược hộ mạch và mảnh ngọc hộ mạch, tầng 12 ngưỡng 1110 | linh dược theo GDD Mục 8, mảnh ngọc theo GDD Mục 23 | giải vấn đề tổng chi phí và đưa nhặt thuốc vào rừng |
| Boss 900 HP, 3 pha; ngưỡng vào tầng 10 | giản lược số hóa từ Mục 9 | boss đo được, hai lối đều khả thi |
| Hang có sách thổ nạp và nhẫn khóa; tàn quyển nằm trong nhẫn, mở ở tầng 10 | theo đúng GDD mục 2 và 8 | người dùng chốt 24/12/2026 |
| Lâm Thanh có dao săn cũ ngay từ đầu | theo đúng GDD mục 23 | người dùng chốt 25/12/2026 |
| Phản phệ không tụt tầng, đột phá chắc chắn khi đủ điều kiện | bổ sung mới | tránh softlock/độ ngẫu nhiên gây cày; cần người dùng chốt |
| Nợ khất không lãi, thưởng đủ trả nợ | bổ sung mới | nhánh lựa chọn không gây kẹt tiến trình |

## Tình trạng trong game

- Đã có: C1-01 đến C1-07, C1-09, C1-10, cửa hàng A Nghi (mới bán, chưa mua lại đồ của người chơi).
- Chờ người dùng chốt: C1-08 (Trác Dã, câu 1 ở dưới), quái tập kích làng trước khi lên rừng (GDD Mục 7).
- Chưa làm: C1-11 (ngách hang, dơi), C1-12, C1-13 (tầng 11, 12), C1-14 (Hắc Ngao). Lối lên phía bắc rừng đang bị cây đổ chặn, chừa chỗ cho khu sâu và bãi đấu.
- Linh khí của các điểm thiền trong rừng cộng lại đủ lên tầng 10: trại cũ 240, đá khắc 330, đá chém 450. Điểm ở làng nâng lên 90 để đạt tầng 3 đến 4 trước khi đi.

## 9. Câu hỏi cần người dùng quyết định

1. Duyệt tên kình địch **Trác Dã** và cách thi đấu dấu chân, hay muốn tên/cách xuất hiện khác?
2. Phản phệ có nên chỉ gây mất HP như trên, hay muốn có hình phạt linh khí/tầng? Mặc định hiện tại không tụt tầng.
3. ~~Xác nhận nợ A Nghi 30 linh thạch và khất nợ không lãi?~~ Đã chốt 24/12/2026: nợ 30, được khất, không lãi.
4. Nhẫn mở ra có 60 linh thạch và tàn quyển; có muốn vật phẩm cốt truyện khác?

