# Hướng âm thanh Chương 1 — Tu Tiên Pixel RPG

Trạng thái: **bản mẫu Đợt 1.6 chờ người dùng nghe thử và chốt hướng**.  
Trang nghe thử tự chứa (mở thẳng trên trình duyệt điện thoại): `docs/xem-thu/nghe-thu.html`  
Mã nguồn tổng hợp: `tools/audio/generate.py` · Bộ file xuất: `assets/audio/` · Thông số đo: `assets/audio/metrics.json`

---

## 1. Định hướng âm thanh Chương 1

1. **Màu sắc Á Đông, hợp pixel, nghe lâu không mệt**
   - Dùng thang âm **ngũ cung Á Đông** làm trục chính:
     - **Làng yên bình (`village.wav`)**: ngũ cung D trưởng (D–E–F#–A–B), nhịp khoan thai 80 BPM; phối cổ tranh rải hợp âm, sáo trúc có khoảng thở, bass ấm và mõ gỗ nhẹ, cắt cao tần trên 6,8 kHz để lặp lâu vẫn êm tai.
     - **Trận Hắc Ngao (`boss.wav`)**: ngũ cung D thứ pha bán cung kịch tính (Bb, C# dẫn về D), nhịp dồn 125 BPM; phối trống đại cổ (taiko), bass móc đơn chắc nhịp, tỳ bà gảy dồn và giai điệu kéo dây kiểu nhị hồ.
   - Các hiệu ứng tu luyện/giao diện (`breakthrough`, `qi_skill`, `pickup`, `ui_button`, `dialogue`) bám cùng thang ngũ cung D với sắc chuông đồng, khánh ngọc và tiếng gõ mộc để toàn bộ game có một chất âm thống nhất.

2. **Tiếng đánh có lực, nghe rõ trên loa điện thoại**
   - Loa điện thoại yếu dưới ~180 Hz, nên mọi tiếng cần lực (đánh trúng, bị thương, trống đại cổ, bass boss, báo đòn boss) đều bổ sung hài bậc 2–3 trong vùng **180–4.500 Hz** và cắt hạ âm dưới 45 Hz tránh ù rè.
   - `swing_1..3` và `impact_1..3` có 3 biến thể cao độ, độ dài và sắc gió/lực tăng nhẹ theo nhịp combo 3 đòn để tránh cảm giác lặp máy móc.
   - Tách rõ 3 tín hiệu chiến đấu quan trọng: **đánh trúng** (`impact`, đanh gọn), **bị thương** (`hurt`, trầm nặng + quãng nghịch hạ giọng), và **báo đòn boss** (`boss_warn`, gầm trầm + 2 nhát chiêng báo nguy dải 850–2.800 Hz cắt thẳng qua nhạc boss).

3. **Chuẩn kỹ thuật, âm lượng & bản quyền**
   - **Định dạng**: WAV mono, 16-bit PCM, 22.050 Hz (~44 KB/s), gọn nhẹ cho web di động và không phụ thuộc `ffmpeg`.
   - **Chuẩn âm lượng**: không clip, DC offset = 0; SFX đạt peak `-1,1` đến `-2,7 dBFS`, fade đầu/cuối cosine mượt tránh tiếng tạch; nhạc nền peak `-2,0` đến `-2,5 dBFS`, RMS `-13,9` đến `-15,6 dBFS`. Khi ghép vào Phaser, khuyến nghị đặt âm lượng nhạc nền khoảng `0.55–0.70` so với SFX `1.0` để tiếng đánh và báo đòn boss luôn nổi rõ.
   - **Lặp liền mạch**: cả hai đoạn nhạc dùng kỹ thuật bọc vòng (*circular wrap*) cho toàn bộ đuôi nốt và vang, bảo đảm điểm nối cuối→đầu không khựng hay tạch (độ lệch mẫu tại mối nối < 0,3 lần bước mẫu trung vị).
   - **Giấy phép**: 100% file trong đợt này do mã nguồn dự án tự tổng hợp (`tools/audio/generate.py`), không dùng mẫu bên ngoài chưa rõ bản quyền. Nếu về sau bổ sung nhạc ngoài (như Suno) sẽ chốt riêng theo điều kiện thương mại trong `docs/NHAT_KY_QUYET_DINH.md`.

---

## 2. Danh sách bộ mẫu (Đợt 1.6: 14 SFX + 2 nhạc nền; thêm sau: `truck`, `night`)

### Nhóm Chiến đấu (10 hiệu ứng)
| File | Vai trò trong Chương 1 | Đặc trưng âm sắc | Thời lượng |
|---|---|---|---:|
| `swing_1.wav` | Chém nhát 1 (mở combo) | Gió vút nhanh, gọn, sáng nhẹ | 0,19 s |
| `swing_2.wav` | Chém nhát 2 (ngang) | Biến thể trầm hơn nhẹ, khác hạt nhiễu | 0,21 s |
| `swing_3.wav` | Chém nhát 3 (kết combo) | Gió dày hơn, thêm ánh thép nhẹ | 0,25 s |
| `impact_1.wav` | Trúng đòn nhát 1 | Thân trầm + hài trung + điểm chạm sắc | 0,20 s |
| `impact_2.wav` | Trúng đòn nhát 2 | Biến thể lực đánh, trầm hơn nhẹ | 0,22 s |
| `impact_3.wav` | Trúng đòn nhát 3 (nặng) | Lực dày, có dư âm gọn tạo cảm giác đã tay | 0,28 s |
| `dodge.wav` | Né đòn / khinh công | Bước bật đất nhỏ + gió lướt thanh thoát | 0,22 s |
| `hurt.wav` | Người chơi bị thương | Va đập trầm + âm hạ giọng bất hòa, dễ nhận ra ngay | 0,30 s |
| `qi_skill.wav` | Chiêu Linh Chưởng | Tụ khí chớp nhoáng → bùng chưởng lực → dư âm ngũ cung | 0,58 s |
| `boss_warn.wav` | Báo đòn boss Hắc Ngao | Gầm trầm + 2 nhát báo nguy dải trung-cao, nổi bật trên nhạc boss | 0,62 s |

### Nhóm Tu luyện & Giao diện (4 hiệu ứng)
| File | Vai trò trong Chương 1 | Đặc trưng âm sắc | Thời lượng |
|---|---|---|---:|
| `breakthrough.wav` | Đột phá cảnh giới Luyện Khí | Cổ tranh ngũ cung dâng lên → chuông đồng ngân trang trọng | 1,25 s |
| `ui_button.wav` | Chạm nút menu / HUD | Tiếng gõ ngọc/mộc siêu gọn, bấm nhiều không chói | 0,07 s |
| `dialogue.wav` | Hiện thoại NPC / hệ thống | Gảy mộc ấm dịu, thân thiện | 0,10 s |
| `pickup.wav` | Nhặt linh dược / linh thạch / rương | 3 nốt chuông ngọc ngũ cung đi lên trong trẻo | 0,36 s |

### Cảnh mở đầu
| File | Vai trò trong Chương 1 | Đặc trưng âm sắc |
|---|---|---|
| `truck.wav` | Xe tải lao tới lúc xuyên không | Còi xe, phanh rít, va chạm ngắn |

### Nhóm Nhạc nền lặp mượt (3 đoạn)
| File | Cảnh áp dụng | Đặc trưng âm nhạc | Thời lượng |
|---|---|---|---:|
| `village.wav` | Làng (giai đoạn 1–3, nghỉ ngơi) | Ngũ cung D trưởng, 80 BPM (8 ô nhịp): cổ tranh, sáo trúc, bass ấm, mõ gỗ nhẹ | 24,00 s |
| `boss.wav` | Trận boss Hắc Ngao (3 pha) | Ngũ cung D thứ kịch tính, 125 BPM (12 ô nhịp): trống đại cổ, bass dồn, tỳ bà, nhị hồ | 23,04 s |
| `night.wav` | Rừng ngoại vi lúc trời tối, hang tán tu | Ngũ cung A thứ: gió trầm, giọt nước vang, cổ tranh thưa, sáo xa | 24,00 s |

---

## 3. Nghe thử & mục cần chốt trước khi sang việc 1.7

1. Mở `docs/xem-thu/nghe-thu.html` trên điện thoại (bật loa ngoài mức nghe chơi game bình thường).
2. Kiểm tra nhanh bằng 2 nút thử tổng hợp sẵn trên trang:
   - **Thử chuỗi combo 3 đòn** (nghe độ liền mạch và lực đánh).
   - **Thử báo đòn Hắc Ngao trên nền nhạc boss** (kiểm tra `boss_warn` có đủ rõ để kịp phản xạ né không).
   - **Thử nối vòng (3s cuối)** ở `village` và `boss` (kiểm tra điểm lặp mượt không khựng).
3. Chốt 3 điểm: (a) tông ngũ cung & nhịp của nhạc làng/boss đã hợp không khí Chương 1 chưa, (b) lực đánh và âm UI có bị quá sắc hay quá mềm trên loa điện thoại không, (c) có cần chỉnh lại sắc thái riêng nào trước khi lập **1.7 Danh sách âm thanh đầy đủ theo cảnh Chương 1**.

---

## 4. Đã ghép vào game

Âm lượng và file của từng tiếng nằm ở `game/src/data/sounds.json`.

| Tiếng | Phát khi |
|---|---|
| `swing_1..3` | ra đòn, theo thế 1, 2, 3 của combo |
| `impact_1..3` | đòn trúng quái hoặc vật, theo cùng thế; `impact_3` cũng dùng khi Linh Chưởng trúng |
| `dodge`, `qi_skill`, `hurt` | né, tung Linh Chưởng, bị cắn |
| `boss_warn` phát nhanh 1,35 lần, nhỏ hơn | sói hoang báo đòn (dùng tạm; bản gốc để dành cho Hắc Ngao) |
| `dialogue`, `ui_button` | hiện mỗi câu thoại; chạm nút bắt đầu, toàn màn hình, loa |
| `pickup` | nhặt thịt sói, nhận thưởng nhiệm vụ |
| `breakthrough` | lên một tầng tu luyện |
| `truck` | cảnh mở đầu |
| `impact_1` phát chậm 0,6 lần, nhỏ hơn | đào đất lúc an táng |
| `village` | màn tiêu đề, bìa làng, rừng ngoại vi buổi sáng, phòng thử |
| `night` | rừng ngoại vi lúc trời tối, hang tán tu |

Đã khai báo nhưng chưa có cảnh để dùng: `boss`, `boss_warn` (bản gốc).
