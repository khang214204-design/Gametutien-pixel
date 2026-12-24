# Tu Tiên Pixel: bản web

Phaser 3.90.0 · Vite 8.4.6 · TypeScript 7.1.2 (ghim đúng phiên bản). Cần Node 22.12 trở lên.

## Chạy thử

```sh
cd game
npm install          # lần đầu
npm run build        # kiểm tra kiểu rồi build ra dist/
npm run preview      # giữ cửa sổ này mở
```

- **Trên chính điện thoại đang chạy server:** mở Chrome, vào <http://127.0.0.1:4173>, cầm dọc hay ngang đều được, rồi chạm để bắt đầu.
- **Từ máy khác cùng Wi-Fi:** chạy `npm run preview -- --host <IP Wi-Fi của máy này>`, rồi mở `http://<IP đó>:4173`. Đừng dùng `0.0.0.0` vì sẽ mở cả qua mạng di động.
- Khi đang sửa mã: `npm run dev`, mở <http://127.0.0.1:5173>.
- Nếu báo lỗi ghi vào `/tmp`: chạy `export TMPDIR=/data/user/0/ai.antigem/files/usr/tmp` trước.

Không mở thẳng `dist/index.html` bằng trình quản lý file, vì trình duyệt sẽ chặn.

## Điều khiển

| | Cảm ứng | Bàn phím |
|---|---|---|
| Đi | cần ảo, bên trái màn hình | WASD / mũi tên |
| Đánh (giữ để đánh liên tục) | nút lớn | J / Space |
| Né | Né | K / Shift |
| Linh Chưởng, tốn 20 linh lực | Chiêu | L |
| Tương tác, nói chuyện, nhận và trả nhiệm vụ | Tương tác | E |

Nút loa cạnh bản đồ nhỏ bật/tắt toàn bộ tiếng, game nhớ lựa chọn cho lần sau.

Thêm `?debug` vào địa chỉ để xem FPS, trạng thái nút và khung va chạm.

## Cấu trúc

- `src/data/`: JSON (chỉ số, vật thể, phòng, màu). Sửa số ở đây, không sửa trong mã.
- `src/core/layout.ts`: khung hình logic. Cầm ngang là 640×360; cầm dọc rộng 360 đến 440, cao theo máy. Các màn đọc kích thước từ `view` và sắp xếp lại qua `onViewChanged()`.
- `src/input/`: bàn phím, cần ảo, nút cảm ứng.
- `src/scenes/`: nạp, tiêu đề, phòng thử, HUD.
- `src/entities/`, `src/ui/`: nhân vật; chữ pixel và bong bóng thoại.
- `src/data/rooms/bia_lang.json`: phòng mở đầu; `phong_thu.json` là phòng thử, mở bằng `?room=phong_thu`.
- `src/data/enemies.json`: chỉ số quái.
- `src/data/quests.json`: nhiệm vụ, gồm lời thoại, đồ cần nhặt và phần thưởng. Người giao đặt trong JSON của phòng bằng `"interact": {"action": "quest", "quest": "<mã>"}`. `src/data/items.json`: vật phẩm.
- `src/core/QuestLog.ts`: nhiệm vụ đang làm, đồ và tiền của người chơi. Chưa lưu lại: tải lại trang là chơi từ đầu.
- `src/audio/GameAudio.ts`: phát tiếng và nhạc. `src/data/sounds.json`: tiếng nào dùng file nào, to nhỏ ra sao; nhạc của phòng là `"music"` trong JSON của phòng.
- `src/gfx/world.ts`: cây, nhà, cầu từ `assets/world`; ô va chạm của mặt đất.
- `src/gfx/ground.ts`: vẽ mặt đất của phòng có `"terrain"` thành một tấm liền, mép đường và bờ nước uốn tự nhiên. Loại ô dùng trong `legend`: `grass`, `meadow`, `needles`, `forest`, `dirt`, `water`, `bridge`, `cliff` (vách đá, nên cao 2 ô), `stairs` (bậc đá đi qua vách), `fall` (thác nước chảy trên vách).
- `src/gfx/ambience.ts`: cảnh sống động, tự bật ở phòng có `"light": "sunset"`: cỏ hoa và cây lay theo gió, lá rơi, bướm, chim, nước lấp lánh, thác, khói bếp, viền nắng trên nhân vật. Hình nhỏ vẽ ở `nature.ts`. Cửa sổ sáng và khói bếp của nhà khai báo bằng `windows`, `smoke` trong `objects.json`.
- `src/gfx/lens.ts`: tia nắng, mờ hai mép trên dưới, tối góc (WebGL). Máy chạy dưới 42 FPS liền 4 giây thì tự tắt lớp này.
- `src/gfx/placeholders.ts`: hình tạm vẽ bằng code, thay dần bằng PNG của hoạ sĩ.
- `src/gfx/effects.ts`: phát hiệu ứng trong `../assets/fx`. `src/gfx/light.ts`: nắng chiều, bóng đổ, quầng đèn (bật bằng `"light": "sunset"` trong JSON của phòng).
- Nguồn và giấy phép hình lấy từ bên ngoài: `../docs/NGUON_BEN_NGOAI.md`.
- Hình và font lấy từ `../assets`. Giấy phép OFL của font được chép kèm vào `dist/`.

`src/data` và `src/input` không được import Phaser, để sau này chuyển sang Godot.
`src/data/palette.json` xuất từ `tools/art/palette.py`; bảng màu đổi thì xuất lại.

Chữ: VT323 dùng cỡ 25 hoặc 50, Tiny5 dùng cỡ 8 hoặc 16. Cỡ khác bị méo nét.

## Kiểm tra

`npm run typecheck`, `npm test`, `npm run build`. Thư mục `node_modules/` và `dist/` không đưa vào git.
