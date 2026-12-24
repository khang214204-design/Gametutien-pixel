# Kiểm thử khung game bản web & checklist chơi thử trên điện thoại

Người kiểm thử: D (teser) · Ngày: 24/12/2026 · Đối tượng: việc #17 (`game/`) · Mục tiêu: #19

## 1. Kết quả chạy build

Chạy trong `game/` với `export TMPDIR=/data/user/0/ai.antigem/files/usr/tmp`, mọi lệnh gọi qua script npm → Node (không dùng `npx`).

| Lệnh | Kết quả |
|---|---|
| `npm run typecheck` | Đạt, exit 0, không lỗi |
| `npm test` | 12/12 đạt (dữ liệu phòng, layout, đa điểm, bàn phím) |
| `npm run build` | Đạt, exit 0, 40 module, không warning, thời gian ~675 ms |
| `node node_modules/vite/bin/vite.js preview --port 4173` | Trả HTTP 200 cho `index.html`, JS, CSS, cả 2 font, 2 OFL, 6 PNG lớp nhân vật |

`dist/` có: `index.html`, `assets/index-CdX3pN46.js` (1.232,73 kB / gzip 333,18 kB), `assets/index-DAjY9Dwp.css`, 2 font TTF (`font-DICElq-Y.ttf` = VT323 153.116 B, `font-DuOb4PCN.ttf` = Tiny5 433.432 B, khớp sha256 với `assets/fonts/`), 2 file `OFL-*.txt`, 6 PNG lớp Nam/Nữ. Đủ tài nguyên, không thiếu file.

- `dist/index.html` dùng đường dẫn tương đối `./assets/...`; JS dùng `new URL('<tên file>', import.meta.url)`, CSS không có `url()` tuyệt đối → không có đường dẫn `/assets/` cứng, chạy được ở thư mục con lẫn server nội bộ.
- `vite.config.ts`: `base: './'`, `assetsInlineLimit: 0` (Phaser nạp theo URL nên không nhúng base64), `preview.host: '127.0.0.1'`.

## 2. Rà soát mã nguồn

### Điều khiển cảm ứng đa điểm — đạt
- `src/input/VirtualPad.ts:39-40,52-86`: mỗi `pointerId` được khóa riêng trong `Map<number, Action>` (`buttons`) hoặc một `stickId` duy nhất; `InputState.ts:16-17,42-51` dùng `source = touch:${id}` nên nhả một ngón chỉ nhả đúng ngón đó, hai ngón cùng một nút vẫn giữ cho đến khi cả hai nhấc.
- `VirtualPad.ts:53`: `down(id)` gọi `up(id)` trước → không dính thứ cũ nếu trình duyệt tái dùng `pointerId`.
- `VirtualPad.ts:66-68`: `move(id)` chỉ cập nhật cần khi đúng `stickId`; ngón đang giữ nút trượt sang vùng cần không biến thành cần, và ngón thứ hai không cướp cần.
- **Thả tay ngoài vùng nút**: `PointerInput.ts:21-41` nghe `pointerup` / `pointercancel` trên `window` (không chỉ trên `#app`), nên kéo ngón ra ngoài khung game rồi nhấc vẫn giải phóng; riêng chuột kéo ra khỏi cửa sổ được xử lý qua `pointermove` khi `e.buttons === 0` (`PointerInput.ts:28-36`); `contextmenu` bị chặn (`:40`), `touch-action: none` trên `#app` (`src/style.css:17-20`).
- `src/input/index.ts:20-30`: `blur`, `orientationchange`, `visibilitychange` đều gọi `releaseAll()` → không kẹt phím khi chuyển app / khóa máy / xoay máy.
- Đã chạy thêm phép thử mô phỏng sự kiện pointer (bấm nút rồi trượt ra ngoài `#app` mới nhấc, `pointercancel` khi đang đẩy cần, chuột mất `pointerup` ngoài cửa sổ, `enabled = false`): tất cả giải phóng đúng.

### Di chuyển chéo & vận tốc — đạt
- `InputState.ts:25-35`: tổng hợp mọi nguồn rồi chuẩn hóa `len > 1` về độ dài 1 → đi chéo không nhanh hơn đi thẳng.
- `VirtualPad.ts:88-103`: cần chặn ở `radius = 46`, vùng chết `0.18`, `power ∈ [0,1]`, vector `(cos·power, sin·power)` có độ dài ≤ 1.
- `KeyboardInput.ts:62-70`: `Math.sign(x/y)` rồi cũng đi qua `InputState.move`; phím trái/phải triệt tiêu nhau. Chơi bằng cần nghiêng nhẹ đi chậm hơn, đẩy hết cỡ đi `120 px/s` (`src/data/player.json:8`).

### Va chạm & đòn đánh — đạt
- `TestRoomScene.ts:76-89,130-164`: tilemap 28×18 ô (`TILE = 32`), `layer.setCollision([...wallTop(6), ...wallFace(7)])`, nhân vật có `Zone` 16×10 (`Player.ts:63-68`) va chạm với tường và `staticGroup` của 11 vật thể (`objects.json`); `checkRoom` (`src/data/index.ts:55-79`) xác nhận phòng hợp lệ, không vật thể nào nằm trong tường hay trùng ô, điểm xuất phát (12,9) hợp lệ.
- `TestRoomScene.ts:177-201`: vùng trúng đòn tính theo hướng nhìn từ chân nhân vật, `Rectangle.Overlaps` với `prop.base`; `updateOrbs` (`:246-264`) kiểm tra cả vật thể lẫn tường/biên phòng. Né đặt `invulnerable` trong lúc `dodge` (`Player.ts:78-80`), có thể ngắt đòn (`Player.ts:140-150`).

### Khung 640×360, pixelArt, hiển thị tiếng Việt — đạt
- `src/core/layout.ts:2-4,25-33`: `VIEW_W = 640`, `VIEW_H = 360`, `TILE = 32`; ưu tiên phóng số nguyên (`SNAP_MIN = 0.88`) và luôn nằm gọn trong màn hình, đúng tỉ lệ 16:9.
- `src/main.ts:23-40`: `pixelArt: true`, `roundPixels: true`, `antialias: false`, `scale: Phaser.Scale.FIT`, `input.activePointers: 4`; `src/style.css:33-38` đặt `image-rendering: pixelated`. Camera phòng thử 896×576 theo dõi nhân vật (`TestRoomScene.ts:94-99`). Thêm `?debug` hiện FPS, renderer (WebGL/Canvas), vector đi và nút đang giữ (`HudScene.ts:105-111`).
- `BootScene.ts:27` nạp 2 font TTF; `PixelText.ts:19-25,108-154` vẽ từng ký tự ở tọa độ nguyên, `normalize('NFC')`, lọc ngưỡng alpha để chữ không bị mờ, hỗ trợ dấu chồng. Đã kiểm tra cmap của cả hai font: **0 ký tự tiếng Việt nào bị thiếu** trong toàn bộ chuỗi của game (gồm `Ẫ Ộ Ữ Ỵ Ể ẵ ỡ ợ ỹ ngưỡng nghịch chuyển`); VT323 có 568 glyph, Tiny5 có 1940 glyph. `TitleScene.ts:8-15,40` dựng sẵn bảng so độ nét ngay trên màn tiêu đề để người dùng tự đối chiếu trên máy thật.

## 3. Danh sách lỗi

**Không có lỗi chặn, lỗi kẹt cảm ứng hay lỗi build.** Không cần giao B sửa trước khi gửi người dùng.

Ghi chú nhỏ (không chặn, đã biết / có chủ đích):
1. `src/ui/PixelText.ts:17` + `src/scenes/TitleScene.ts:12`: dòng «VT323 cỡ 16» trên màn tiêu đề cố tình giữ lại để so sánh (chữ m/M bị bết); chữ trong game dùng VT323 cỡ 25/50 và Tiny5 cỡ 8/16. Khi xem bảng so sánh, chỉ đánh giá các dòng đúng cỡ lưới.
2. `src/core/fullscreen.ts:2,8-14`: nút toàn màn hình tự ẩn trên thiết bị không hỗ trợ `document.fullscreenEnabled` (ví dụ Safari iOS); không phải lỗi.
3. `src/scenes/TestRoomScene.ts:331`: `consume('interact')` chỉ gọi khi đứng gần bia đá/gương đồng; bấm «Tương tác» ở chỗ khác sẽ bị bỏ qua sau 160 ms (`BUFFER_MS`). Hành vi chấp nhận được ở bản khung.
4. `src/input/PointerInput.ts:13`: `enabled` bật khi vào `TestRoom` và chưa có đường quay lại `Title` để tắt đi; bản này chưa có màn hình menu nên vô hại.
5. **Chưa kiểm thử được trên trình duyệt thật / WebGL** (máy này không có Chromium). Các phép thử tự động chạy trên Node và mô phỏng pointer; phần cảm giác cần ảo, độ nét thực tế, FPS và toàn màn hình phải nhờ người dùng bấm thử theo checklist dưới.

## 4. Checklist chơi thử ngắn trên điện thoại (7 bước)

Mở Chrome trên điện thoại → `http://127.0.0.1:4173` (nếu mở từ máy khác cùng Wi-Fi: chạy `npm run preview -- --host <IP Wi-Fi>` rồi vào `http://<IP>:4173`), xoay ngang máy, chạm «Chạm để bắt đầu». Nên thêm `?debug` vào cuối địa chỉ để thấy FPS.

- [ ] **1. Màn tiêu đề & chữ Việt:** so sánh 5 dòng mẫu; dòng «VT323 cỡ 16» bết chữ m/M là mẫu so sánh, các dòng «VT323 cỡ 25», «Tiny5 cỡ 8/16» và «Dấu chồng» (`Ẫ Ộ Ữ Ỵ Ể ẵ ỡ ợ ỹ`) phải rõ nét, không đứt dấu.
- [ ] **2. Đi & va chạm:** đẩy cần nửa trái lên/xuống/trái/phải, sát tường và cục đá → đi mượt, không xuyên tường/đá, không tự chạy khi nhấc tay.
- [ ] **3. Đa điểm:** giữ cần bằng ngón trái, đồng thời bấm nút «Đánh» lớn bằng ngón phải → vừa đi vừa đánh; nhấc từng ngón một, rồi thử kéo ngón đang bấm nút ra xa mới nhấc → không kẹt nút, không tự đổi sang cần.
- [ ] **4. Chéo & tương tác:** đẩy cần góc chéo (không nhanh hơn đi thẳng); lại gần bia đá/gương đồng, bấm «Tương tác» → hiện bong bóng thoại tiếng Việt có dấu; bấm thêm lần nữa để đọc dòng 2; gương đồng đổi dáng Nam/Nữ.
- [ ] **5. Né & Chiêu:** bấm «Né» (có vệt mờ, hồi chiêu ngắn), bấm «Chiêu» để bắn Linh Chưởng vào cọc gỗ (tốn 20 linh lực, có vòng sáng và số sát thương nổi lên); bấm liên «Đánh» vào cọc gỗ → cọc nhấp nháy và hiện số 8.
- [ ] **6. Toàn màn hình & xoay máy:** bấm nút vuông góc phải trên (nếu có) → vào toàn màn hình, xoay dọc rồi xoay lại ngang → khung game vẫn vừa, không dính phím; với iPhone/Safari nút này sẽ không hiện, vẫn chơi được trong cửa sổ thường.
- [ ] **7. Hiệu năng & mất tiêu điểm:** xem `?debug` (góc trái) → dòng đầu hiện `FPS … · WebGL` và FPS ổn định, dòng «Giữ: …» trở về «không» sau khi nhấc; chuyển sang app khác rồi quay lại → nhân vật không tự đi hay tự đánh. Ghi lại chỗ nào bất thường (kèm dòng FPS / trình duyệt / máy) để nhóm sửa ngay.
