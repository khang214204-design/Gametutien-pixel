# Nguồn bên ngoài đang dùng trong game

| Nguồn | Giấy phép | Dùng ở đâu | Cách tạo lại |
|---|---|---|---|
| [pixelfx](https://github.com/patch-gg/pixelfx) (`5294518`) | MIT, giữ file `assets/fx/LICENSE-pixelfx.txt` khi phát hành | Vệt chém 4 hướng, tia lửa trúng đòn, vòng trận, cầu linh khí và vụ nổ của Linh Chưởng | `node tools/art/pixelfx_bake.mjs <thư mục pixelfx>` |
| [nb3-pixel-character-craft](https://github.com/cayden970207/nb3-pixel-character-craft) (`519beae`) | Hình CC0, mã MIT | Kiếm Khách đi bộ 4 hướng × 8 khung | `python3 tools/art/kiem_khach_walk.py <thư mục nb3>` |
| Kho `Du-an-1` của Khang (`b789e83`) | Tự vẽ, CC0; Kiếm Khách, sói, Tiểu Vân dựng từ nb3 (hình CC0, mã MIT) | Mặt đất, cây, nhà, đạo cụ trong `assets/world`; động tác Kiếm Khách, sói hoang, Tiểu Vân, Bà Từ (hình tạm, đổi màu từ Tiểu Vân), A Nghi (hình tạm, đổi màu từ dáng trinh sát); biểu tượng nút, linh thạch, linh khí | `python3 tools/art/nhap_du_an_1.py <thư mục Du-an-1>` |
| Vẽ bằng mã trong kho này | Của dự án | Cây đổ, đá khắc, đá bị chém, trại cũ, rương, cây thuốc và món đồ của Rừng biên giới trong `assets/world/forest_props`; linh khuyển non (hình tạm, đổi màu từ sói hoang của nb3) | `python3 tools/art/rung_bien_gioi.py` |
| Ảnh Khang tạo bằng Gemini (Nano Banana) | Của dự án, không đưa ảnh gốc lên kho | Mộc Sinh đứng thở 8 khung | `python3 tools/art/nhan_vat_gemini.py <ảnh gốc> moc_sinh` |

- Hình từ Du-an-1 vốn vẽ cho cảnh đêm, đã đổi từng màu sang `palette.json`. Muốn chỉnh màu: sửa bảng `GROUND`, `PROPS` trong script rồi chạy lại.
- Chỉ lấy phần hợp cốt truyện Chương 1 (làng nghèo ở bìa rừng). Còn để lại bên Du-an-1: đền, trận pháp, bia linh quang, sân đá, heo rừng, Lang Vương, sương mù, khung HUD, các biểu tượng vật phẩm khác, bộ gạch trong nhà.
- Hiệu ứng đã đổi sang bảng màu của game. Đổi màu hay thêm hiệu ứng: sửa `JOBS` trong `pixelfx_bake.mjs`, chạy lại, rồi gọi `playEffect(...)`.
- PNG và JSON không phụ thuộc Phaser nên mang thẳng sang Godot được.
- Ảnh và video chụp game của người khác chỉ dùng để học cách làm: nắng chiều theo mảng, bóng đổ dài, đèn đá. Game không chứa hình nào lấy từ đó.

## Hoạt hình đi bộ cho Nam/Nữ Tu Tiên

`assets/sprites/hero_male_walk.png` và `hero_female_walk.png`, mỗi hướng 8 khung, thông số ở `hero_walk.json`.

- Hướng xuống của Nam và phần thân dưới khi đi ngang của cả hai lấy từ ảnh Khang tạo bằng công cụ AI (ảnh nhân vật kèm dáng đi mẫu của nb3), đã đưa màu về đúng màu nhân vật.
- Hướng lên của cả hai và hướng xuống của Nữ dựng thẳng từ hình đứng: nhấc từng chân, đung đưa vạt áo và tóc. Hướng trái lật từ hướng phải.
- Đầu, tóc khi đi ngang giữ nguyên hình gốc để mặt không đổi. Hình vẽ liền một lớp; khi làm tạo nhân vật (đổi tóc, đổi áo) sẽ phải tách lớp.

## Tranh nền tiêu đề

`assets/title/thung_lung.png` (672x378) lấy từ ảnh Khang tạo bằng Gemini, đưa về đúng pixel gốc bằng `tools/art/title_background.py`. Màn hình ngang hiện gần trọn tranh; màn hình dọc phóng 2 lần và lấy phần làng. Vị trí nhân vật và đèn nằm ở `FRAMING`, `LIGHTS` trong `TitleScene.ts`. Ở màn hình ngang, một bụi cây đặt ở mép phải che phần dấu Gemini còn lọt vào khung.
