# Sổ tay hình ảnh và cảm giác đánh

Dùng chung cho artpixel, B và music-plx trong Đợt 1–2. Đây là mốc khởi đầu để làm mẫu và tinh chỉnh khi chơi thử.

## Hình ảnh

| Hạng mục | Quy ước thực hiện |
|---|---|
| Khung game | Canvas logic **640×360** khi cầm ngang; cầm dọc rộng **360–440**, cao theo máy, pixel art sắc nét, phóng theo bội số nguyên khi có thể. Ô bản đồ **32×32**; ưu tiên mặt phẳng ngang/dọc, không dựng isometric. |
| Góc nhìn | Từ trên xuống hơi nghiêng: thấy mái và mặt trước nhà, tán cây, mặt đất và vách đá. Cảnh có lớp gần/trung/xa, nhưng silhouette nhân vật và đường đi phải rõ. |
| Tỷ lệ | Khung nhân vật **64×64 px**, dáng cao thanh với phần hình vẽ cao khoảng **54–58 px**; giữ tỷ lệ và thần thái khuôn mặt theo mẫu tu tiên. Cây thường cao 2–3 ô; nhà cao 2–3 ô và rộng 3–5 ô, cửa/cửa sổ vừa tầm nhân vật. Giữ quy mô nhất quán trong cùng cảnh. |
| Tách nhân vật | Xếp lớp cố định theo cùng gốc chân và tâm: **thân → áo + giày → tóc**. Mỗi lớp dùng canvas **64×64 px**, cùng tọa độ neo; không tự cắt/đổi kích thước từng lựa chọn. Thân gồm mặt, tai, lông mày; áo gồm tay áo và giày; tóc nằm lớp trên cùng. Vẽ/dọn nét pixel trực tiếp ở cỡ 64×64 từ ảnh mẫu tu tiên. Giữ bảng khung hình/điểm neo giống nhau cho mọi hướng và động tác để đổi lớp không xô lệch. |
| Tương phản | Nhân vật có viền/sáng tối tách khỏi cỏ và đất: tránh dùng cùng sắc xanh/nâu ở đường biên. Khi đứng trên nền rối, dùng viền tối 1 px hoặc mảng sáng nhỏ phía sau. Quái và vùng đánh cần khác nền rõ ở kích thước điện thoại. |
| Ánh sáng | Ánh ấm vàng cam theo mảng lớn, nhất quán hướng chiếu trong cảnh. Bóng đổ dưới chân/đồ vật lệch khỏi nguồn sáng, mềm bằng màu tối hơn nền (không blur); bóng chân nhỏ giúp nhân vật bám đất. |
| UI | Khung túi đồ/thoại dùng gỗ nâu làm viền chính, điểm kim loại đồng/xám ở góc và chốt. Giữ độ dày viền 2–3 px, tương phản chữ cao, không phủ quá nhiều chi tiết lên vùng chơi. |

Ảnh trong `docs/tham-khao/` chỉ dùng học nguyên lý bố cục, lớp cảnh, ánh sáng và cách đặt UI; **không sao chép** tài sản, nhân vật hay giao diện của game khác. Vẽ tài sản riêng theo bảng màu dự án.

## Cảm giác đánh và điều khiển cảm ứng (Đợt 2)

Thông số dưới đây là mốc ban đầu để B cấu hình, rồi tinh chỉnh sau phòng thử.

| Thành phần | Mốc áp dụng |
|---|---|
| Báo trước đòn | Quái thường **0,35–0,5 s**; quái mạnh/boss **≥0,7 s**. Vùng nguy hiểm phải hiện rõ trước khi trúng. |
| Hitstop | Đòn thường **40–60 ms**; đòn nặng/chiêu **70–100 ms**. Dừng nhân vật/đối thủ bị đánh, không khóa input lâu. |
| Rung màn hình | Nhẹ: **2–3 px trong 80–120 ms** cho đòn thường; tối đa **4 px/150 ms** cho đòn nặng. Boss cảnh báo dùng nhịp riêng, tránh rung liên tục. |
| Knockback | Đòn thường đẩy **8–16 px trong 100–160 ms**; đòn nặng **16–24 px trong 150–220 ms**. Chặn đẩy xuyên tường/địa hình. |
| Né / i-frames | **180–250 ms** bất tử trong cú né; cooldown khởi điểm **450–600 ms**. Hiệu ứng né và tiếng né chỉ phát khi né thực sự bắt đầu. |
| Input buffer | Giữ lệnh đánh/né/chiêu chạm trước lúc hành động kết thúc **100–150 ms**; chỉ nhận tối đa một lệnh kế tiếp, tránh tự lặp khi giữ nút. |
| Nút bên phải | Nút đánh đường kính chạm **64–72 px**; nút né/chiêu **52–60 px**. Giữa mép các vùng chạm đặt ít nhất **12 px**; cách mép màn hình **16 px**. Tránh chồng vùng chạm, kiểm tra trên màn 6 inch. |

### Đồng bộ hình và tiếng

- **Đòn trúng:** vệt chém/flash xuất hiện đúng frame va chạm; tiếng impact ngắn cùng thời điểm, hitstop ngay sau đó. Dùng âm riêng cho đánh trúng và đánh hụt.
- **Đòn né:** bụi/afterimage ngắn trong lúc lướt; tiếng whoosh nhẹ bắt đầu cùng cú né. Tránh tiếng hit khi i-frame đã tránh đòn.
- **Cảnh báo boss:** telegraph có hình dạng/màu riêng và nhịp âm cảnh báo dễ phân biệt; tiếng báo bắt đầu cùng lúc vùng nguy hiểm hiện ra, cú đánh nổ đúng lúc vùng đó hoạt hóa. Không chỉ dựa vào màu; dùng thêm hình dạng/nhịp.
- Giữ hiệu ứng ngắn, không che nhân vật hay vùng nguy hiểm. Artpixel và music-plx dùng chung mốc **bắt đầu báo trước → va chạm → hồi phục** của B để căn frame hình và tiếng.
