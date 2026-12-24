# Nguồn bên ngoài đang dùng trong game

| Nguồn | Giấy phép | Dùng ở đâu | Cách tạo lại |
|---|---|---|---|
| [pixelfx](https://github.com/patch-gg/pixelfx) (`5294518`) | MIT, giữ file `assets/fx/LICENSE-pixelfx.txt` khi phát hành | Vệt chém 4 hướng, tia lửa trúng đòn, vòng trận, cầu linh khí và vụ nổ của Linh Chưởng | `node tools/art/pixelfx_bake.mjs <thư mục pixelfx>` |
| [nb3-pixel-character-craft](https://github.com/cayden970207/nb3-pixel-character-craft) (`519beae`) | Hình CC0, mã MIT | Kiếm Khách đi bộ 4 hướng × 8 khung | `python3 tools/art/kiem_khach_walk.py <thư mục nb3>` |

- Hiệu ứng đã đổi sang bảng màu của game. Đổi màu hay thêm hiệu ứng: sửa `JOBS` trong `pixelfx_bake.mjs`, chạy lại, rồi gọi `playEffect(...)`.
- PNG và JSON không phụ thuộc Phaser nên mang thẳng sang Godot được.
- Ảnh và video chụp game của người khác chỉ dùng để học cách làm: nắng chiều theo mảng, bóng đổ dài, đèn đá. Game không chứa hình nào lấy từ đó.

## Hoạt hình đi bộ cho Nam/Nữ Tu Tiên

nb3 không tự vẽ được nhân vật mới. Nó cần ảnh do Nano Banana (Gemini) tạo từ ảnh nhân vật và khung xương mẫu, sau đó mới cắt, lật và ghép thành sprite sheet. Bốn hướng cần 3 ảnh cho mỗi nhân vật: xuống, phải, lên; hướng trái lật từ hướng phải.
