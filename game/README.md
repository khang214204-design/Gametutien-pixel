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
| Tương tác, nói chuyện, nhận và trả nhiệm vụ; giữ để thiền | Tương tác (chữ trên nút đổi theo vật ở gần) | E |
| Bảng hệ thống: chỉ số, nhiệm vụ, túi đồ | nút ngọc cạnh loa | I |

Nút loa cạnh bản đồ nhỏ bật/tắt toàn bộ tiếng, game nhớ lựa chọn cho lần sau.

Thêm `?debug` vào địa chỉ để xem FPS, trạng thái nút và khung va chạm. Thêm `?quest=C1-04` để vào thẳng một nhiệm vụ, coi như đã xong các nhiệm vụ trước; `?room=phong_thu` để mở một phòng. Hai cách này là chơi thử nên không lưu, cũng không đụng tới bản lưu đang có.

## Cấu trúc

- `src/data/`: JSON (chỉ số, vật thể, phòng, màu). Sửa số ở đây, không sửa trong mã.
- `src/core/layout.ts`: khung hình logic. Cầm ngang là 640×360; cầm dọc rộng 360 đến 440, cao theo máy. Các màn đọc kích thước từ `view` và sắp xếp lại qua `onViewChanged()`.
- `src/input/`: bàn phím, cần ảo, nút cảm ứng.
- `src/scenes/`: nạp, tiêu đề, cảnh mở đầu, phòng chơi (`TestRoomScene.ts`), HUD, bảng hệ thống, bảng chọn câu trả lời.
- `src/entities/`, `src/ui/`: nhân vật; chữ pixel và bong bóng thoại.
- `src/data/rooms/`: `rung_ngoai` (nơi tỉnh lại), `hang_tan_tu`, `bia_lang`, `rung_bien_gioi`, và `phong_thu` để thử. Vật có `after`/`until` thì xuất hiện hoặc biến mất theo dấu mốc; `later` đổi ánh sáng và nhạc của cả phòng.
- `src/data/cultivation.json`, `src/core/cultivation.ts`: linh khí cần cho mỗi tầng và chỉ số tăng thêm. `player.json` là chỉ số ở tầng 1.
- `src/core/route.ts`: tìm phòng kế tiếp để chỉ đường tới nhiệm vụ.
- `src/data/enemies.json`: chỉ số quái. `src/entities/Enemy.ts`: cách quái đuổi, báo đòn, lao cắn; vướng gốc cây hay tảng đá thì đi vòng sang bên.
- `src/data/shops.json`: hàng bán và giá. Người bán là người giao nhiệm vụ nợ có `"shop"`; hết việc với họ thì nói chuyện sẽ mở bảng mua hàng.
- `src/data/quests.json`: nhiệm vụ, có ba loại. `src/data/items.json`: vật phẩm; `open` là món mở được từ túi đồ (nhẫn trữ vật) và dấu nó ghi, `later` đổi lời mô tả từ một dấu mốc.
  - `requires` là một mã, hoặc một danh sách mã phải xong hết.
  - Có người giao (`giver`, `collect`, `lines`): đem về đủ số món. Món rơi từ quái ghi ở `dropFrom`; món hái ngoài phòng là vật có `"interact": {"action": "gather", "quest": "<mã>", "id": "<tên riêng>"}`. Người giao đặt trong JSON của phòng bằng `"interact": {"action": "quest", "quest": "<mã>"}`.
  - Cốt truyện (`steps`): tự bắt đầu khi xong nhiệm vụ trong `requires`. Mỗi bước có các dấu `marks`, làm xong bằng `"interact": {"action": "step", "quest": "<mã>", "mark": "<dấu>", ...}`. `gains` là phần thưởng của riêng một dấu, `intro` là lời hiện lúc nhiệm vụ bắt đầu. Dấu tên `tang_<số>` tự xong khi đạt tầng đó.
  - Món nợ (`debt`): trả ngay hoặc khất qua bảng chọn (`ChoiceScene.ts`); khất thì `QuestLog.owed()` vẫn tính là còn nợ.
  - Dấu mốc viết là `C1-02` (đã xong) hoặc `C1-02/an_tang` (xong một việc trong đó).
- Các kiểu `interact` khác: `talk`, `travel` (sang phòng khác), `meditate` (điểm thiền).
- `src/core/QuestLog.ts`: nhiệm vụ đang làm, đồ và tiền của người chơi. `save()` và `restore()` chuyển sang JSON để lưu; thêm dữ liệu mới cho người chơi thì thêm cả ở hai hàm này.
- `src/core/save.ts`: bản lưu trong `localStorage` của trình duyệt, tự ghi mỗi 2 giây và lúc rời trang. Mỗi địa chỉ (`127.0.0.1:4173`, `:5173`, IP Wi-Fi) có bản lưu riêng.
  - Lưu theo mã: đổi tên hiển thị thoải mái, nhưng đổi mã nhiệm vụ, dấu, vật phẩm hay phòng thì bản lưu cũ mất phần đó.
  - Quái đã dọn hẳn ghi theo thứ tự trong `enemies` của phòng (`bia_lang#0`), nên thêm quái mới thì thêm vào cuối danh sách.
  - Bản đồ đổi làm chỗ đứng cũ bị bít thì nhân vật về điểm xuất phát của phòng.
- `src/audio/GameAudio.ts`: phát tiếng và nhạc. `src/data/sounds.json`: tiếng nào dùng file nào, to nhỏ ra sao; nhạc của phòng là `"music"` trong JSON của phòng.
- `src/gfx/world.ts`: cây, nhà, cầu từ `assets/world`; ô va chạm của mặt đất.
- `src/gfx/ground.ts`: vẽ mặt đất của phòng có `"terrain"` thành một tấm liền, mép đường và bờ nước uốn tự nhiên. Loại ô dùng trong `legend`: `grass`, `meadow`, `needles`, `forest`, `dirt`, `water`, `bridge`, `cliff` (vách đá, nên cao 2 ô), `stairs` (bậc đá đi qua vách), `fall` (thác nước chảy trên vách).
- `src/gfx/ambience.ts`: cảnh sống động, tự bật ở phòng có `"light"`, nhiều ít theo từng loại (`MOODS`): cỏ hoa và cây lay theo gió, lá rơi, bướm, chim, nước lấp lánh, thác, khói bếp, viền nắng trên nhân vật. Hình nhỏ vẽ ở `nature.ts`. Cửa sổ sáng và khói bếp của nhà khai báo bằng `windows`, `smoke` trong `objects.json`.
- `src/gfx/lens.ts`: tia nắng, mờ hai mép trên dưới, tối góc (WebGL). Máy chạy dưới 42 FPS liền 4 giây thì tự tắt lớp này.
- `src/gfx/placeholders.ts`: hình tạm vẽ bằng code, thay dần bằng PNG của hoạ sĩ.
- `src/gfx/effects.ts`: phát hiệu ứng trong `../assets/fx`. `src/gfx/light.ts`: mảng nắng, bóng đổ, quầng đèn, theo `"light"` trong JSON của phòng: `morning` (nắng sớm, đèn lồng tắt), `sunset`, `dusk` (đêm trong rừng), `cave`.
- Nguồn và giấy phép hình lấy từ bên ngoài: `../docs/NGUON_BEN_NGOAI.md`.
- Hình và font lấy từ `../assets`. Giấy phép OFL của font được chép kèm vào `dist/`.

`src/data` và `src/input` không được import Phaser, để sau này chuyển sang Godot.
`src/data/palette.json` xuất từ `tools/art/palette.py`; bảng màu đổi thì xuất lại.

Chữ: VT323 dùng cỡ 25 hoặc 50, Tiny5 dùng cỡ 8 hoặc 16. Cỡ khác bị méo nét.

## Kiểm tra

`npm run typecheck`, `npm test`, `npm run build`. Thư mục `node_modules/` và `dist/` không đưa vào git.
