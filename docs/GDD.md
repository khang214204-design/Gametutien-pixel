# Tài liệu thiết kế game (GDD): Tu Tiên Pixel RPG

## 1. Tổng quan & định hướng thiết kế

Tài liệu này tổng hợp mô-típ bối cảnh, cốt truyện, hệ thống cảnh giới, trang bị/vật phẩm và bản đồ từ hàng chục nguồn — từ các bộ truyện/game tu tiên (xianxia) lớn, kinh điển đến các game indie, truyện mạng nhỏ, ít người biết — để làm nền tảng cho một game nhập vai (RPG) tu tiên pixel. Mục tiêu là giữ lại "chất" tu tiên quen thuộc (cảnh giới, linh căn, pháp bảo, tông môn, thiên kiếp...) nhưng tránh sao chép y nguyên công thức của vài bộ truyện phổ biến, bằng cách chọn lọc thêm các cơ chế độc đáo từ những dự án nhỏ, ít biết đến.

Mỗi mục bên dưới đều cố gắng phân biệt rõ: ý tưởng nào đã trở thành **khuôn mẫu phổ biến** của thể loại (nên dùng làm nền tảng dễ hiểu cho người chơi) và ý tưởng nào đến từ **nguồn ít biết đến/indie** (nên cân nhắc dùng để tạo điểm khác biệt cho sản phẩm).

## 2. Bối cảnh thế giới & cốt truyện

**Mô-típ nền tảng phổ biến.** Phần lớn truyện/game tu tiên dùng mô-típ "phàm nhân nghịch tập": nhân vật chính xuất thân bình thường, không thiên phú, dựa vào cơ duyên và sự cẩn trọng để từng bước tiến lên, tiêu biểu là Hàn Lập trong *Phàm Nhân Tu Tiên* [[1](https://xtruyen.vn/truyen/pham-nhan-tu-tien/)]. Cốt truyện thường mở ra bằng việc nhân vật chính biết đến sự tồn tại của "tiên giới" qua di thư hoặc bí mật của một sư phụ/người thân phản bội [[2](https://thetvdb.com/series/384640-)]. *Tru Tiên* của Tiêu Đỉnh đại diện cho dòng bối cảnh "chính-tà đối lập", nơi nhân vật chính dao động giữa hai môn phái thù địch và một mối tình bi kịch [[3](https://xtruyen.vn/truyen/tru-tien/)]. Những mô-típ này đã được dùng rất rộng rãi nên nếu áp dụng trực tiếp sẽ khiến game thiếu bản sắc riêng.

**Góc nhìn khác biệt từ nguồn ít biết đến.** Một số game/tiểu thuyết nhỏ đưa ra cách tiếp cận khác hẳn, rất đáng tham khảo cho một game pixel:
- *Myriad Immortal Sect* kết hợp "idle progression" (thiền định, hấp thụ linh khí khi offline) với thế giới mở thời gian thực để cưỡi kiếm bay khắp nơi săn yêu thú, hái linh thảo [[4](https://idlecultivation.itch.io/immortal-sect)] — đồng thời game này dùng cơ chế lão hóa thực: nhân vật già theo lịch thực, khi hết tuổi thọ một đệ tử sẽ kế thừa toàn bộ di sản và tiếp tục dưới danh nghĩa người chơi, tạo cảm giác "dòng dõi" xuyên thế hệ thay vì nhân vật bất tử một mạch. Game còn đi kèm một tiểu thuyết dài mở khóa theo cảnh giới đạt được, để câu chuyện tiến triển song song với tiến độ chơi thay vì spoil trước.
- *Threshold Seeker* biến tu tiên thành một roguelike dựa trên logic dò mìn (minesweeper), với lập luận rằng bản thân thể loại xianxia vốn có cấu trúc tiến triển tự nhiên (phàm nhân → đệ tử → đại sư → tiên nhân) nên về bản chất mọi tiểu thuyết tu tiên đều là một dạng roguelike [[5](https://lanttoz.itch.io/threshold-seeker/devlog/1537829/from-minesweeper-to-cultivation-how-threshold-seeker-began)].
- *Great Expanse: Road to Immortality* là một xianxia life-sim dạng văn bản, mỗi lượt "Continue" trôi qua một năm trong đời nhân vật, trải dài từ võ sĩ tầm thường đến bậc cai trị cả cõi trời [[6](https://vegros101.itch.io/great-expanse-road-to-immortality)]. Game này còn có cơ chế "kình địch" (rival) nhân văn hơn: người chơi có thể nói chuyện và đấu giao hữu với kình địch nhưng không bao giờ chiến đến chết — một lựa chọn khác với mô-típ "đồng môn đố kỵ dẫn đến thảm sát" thường thấy [[7](https://vegros101.itch.io/great-expanse-road-to-immortality/devlog/1820999/update-34)].
- *Incremental Cultivation Simulator* đặt chính gia tộc của nhân vật làm vật cản chính thay vì môn phái tà ác bên ngoài — một biến tấu hiếm gặp, có thể làm cốt truyện gần gũi và bi kịch hơn theo hướng gia đình/nội bộ [[8](https://gracianogodoy.itch.io/incremental-cultivation-simulator)].
- *Cradle* (Will Wight) — tuy là tiểu thuyết phương Tây nên ít phổ biến với độc giả tu tiên Việt — xây dựng thế giới nơi người tu luyện ("sacred arts") tiến qua các cấp bậc dựa trên thu thập "madra" (năng lượng sự sống), với nhân vật chính khởi đầu là "Unsouled" — người duy nhất trong thung lũng hoàn toàn không có khả năng tu luyện, một biến thể cực đoan của mô-típ "phế vật nghịch tập" [[9](https://gotbookseriesinorder.com/series/cradle-series)].

**Đề xuất cho GDD:** kết hợp khung thế giới quan quen thuộc (tam giới Nhân-Linh-Tiên, tông môn chính-tà, thiên kiếp diệt thế) làm nền dễ tiếp cận, nhưng chọn một hoặc hai cơ chế "lạ" ở trên (ví dụ: kế thừa đệ tử xuyên thế hệ, hoặc kình địch không chết) làm điểm nhấn khác biệt cho cốt truyện game pixel. Về mở đầu cụ thể, game dùng mô-típ xuyên không kèm hệ thống (system): nhân vật chính đang đi trên đường ở thế giới hiện đại thì bất ngờ bị một chiếc xe tải mất lái tông trúng; ngay khoảnh khắc đó, linh hồn xuyên không đến thế giới tu tiên, nhập vào thân xác của chủ cũ — một người vừa bị yêu thú đánh chết trong một khu rừng gần một ngôi làng nhỏ. Khi tỉnh lại, nhân vật chính phát hiện mình "thức tỉnh" một hệ thống (system) hiển thị bảng thuộc tính, nhiệm vụ và các chỉ số theo dõi hành trình tu luyện. Qua ký ức chắp vá của chủ cũ, nhân vật chính biết được thân phận của mình: một đứa trẻ mồ côi lớn lên ở ngôi làng gần đó, sống qua ngày chủ yếu bằng nghề săn bắt thú rừng.

Trời gần tối, nhân vật chính tìm thấy một hang động nhỏ bị bỏ hoang và quyết định vào trú qua đêm. Bên trong hang, bất ngờ phát hiện một bộ hài cốt không rõ danh tính; hệ thống quét thấy gần đó có một quyển sách cũ nát ghi chép cách "thổ nạp luyện khí", cùng một chiếc nhẫn trữ vật cấp thấp — nhưng chưa thể mở nhẫn ngay vì cảnh giới còn quá non. Nghi đây là di cốt của một tán tu đã qua đời tại đây từ nhiều năm trước, nhân vật chính an táng hài cốt cẩn thận như một sự tôn trọng, rồi thử luyện tập theo quyển sách — và đó chính là bước chân đầu tiên trên con đường tu tiên. Sáng hôm sau, nhân vật chính trở về ngôi làng nhỏ, bắt đầu dần tìm hiểu các mối quan hệ và món nợ ân oán của "chủ cũ" tại đây, làm nền cho các nhiệm vụ mở đầu, trước khi rời làng khám phá thế giới rộng lớn hơn (xem tiếp diễn biến ở Mục 8).

## 3. Hệ thống cảnh giới tu luyện

**Khung cảnh giới chuẩn (phổ biến nhất).** Hầu hết game/truyện tu tiên dùng chuỗi: Luyện Khí → Trúc Cơ → Kim Đan → Nguyên Anh → Hóa Thần → Luyện Hư → Hợp Thể → Đại Thừa → Độ Kiếp, sau đó bước vào Tiên giới với Tán Tiên/Chân Tiên → Kim Tiên → Thái Ất (Kim Tiên) → Đại La Kim Tiên → Đạo Tổ [[10](https://mortalsjourney.com/en/realms)]. Mỗi đại cảnh giới thường chia thành 10 tiểu tầng (sơ kỳ 1-3, trung kỳ 4-6, hậu kỳ 7-9, viên mãn tầng 10) [[11](https://www.taptap.io/app/175611)]. Cơ chế đột phá gắn với Thiên Kiếp (lôi kiếp) — bài kiểm tra của "Trời" để xác định tu sĩ có xứng đáng phi thăng hay không, càng lên cao thiên kiếp càng nguy hiểm và có chu kỳ lặp lại [[10](https://mortalsjourney.com/en/realms), [12](https://pathtoimmortal.com/)]. Một dạng kiếp nạn đặc biệt khác là Tâm Ma Kiếp — tu sĩ phải đối mặt với tâm ma biến hóa theo điểm yếu của chính mình, thất bại có thể dẫn đến tẩu hỏa nhập ma hoặc tử vong [[13](https://cultivation-chat-group.fandom.com/wiki/Heart_Demon_Tribulation)]. Linh căn ngũ hành (Kim-Mộc-Thủy-Hỏa-Thổ) quyết định tốc độ tu luyện: Thiên Linh Căn (đơn hệ thuần) tu nhanh hơn gấp nhiều lần Ngũ Linh Căn hỗn tạp [[14](https://www.webnovel.com/ask/q4687552508543035)]. Công pháp/pháp bảo phân cấp theo thang Hoàng-Huyền-Địa-Thiên hoặc Hạ-Trung-Thượng-Cực phẩm [[15](https://battle-through-the-heavens.fandom.com/wiki/Dou_Techniques)].

**Phân biệt Xianxia vs Xuanhuan:** Xianxia (tu tiên thuần túy) hướng tới mục tiêu trường sinh bất tử/phi thăng, chịu ảnh hưởng Đạo giáo; Xuanhuan (huyền huyễn, ví dụ *Đấu Phá Thương Khung* với hệ "Đấu Khí → Đấu Giả → ... → Đấu Đế") là thể loại rộng hơn, không nhất thiết hướng tới bất tử mà hướng tới sức mạnh chiến đấu thuần túy, mỗi bộ có thang bậc riêng [[16](https://www.wuxiaworld.com/page/general-glossary-of-terms), [17](https://lionzone.com.vn/en/battle-through-the-heavens-cultivation-levels/)]. Vì game hướng pixel tu tiên, nên ưu tiên khung cảnh giới + thiên kiếp + linh căn ngũ hành chuẩn làm nền tảng dễ hiểu.

**Biến thể độc đáo từ nguồn ít biết đến** — đáng cân nhắc phối hợp vào game:
- Hệ thống chỉ 5 cấp bậc triết lý (Thân Thể → Thần Thông → Trường Sinh → Thành Tiên → Vĩnh Sinh) thay vì 9-13 cảnh giới, giảm cảm giác "cày cấp" vụn vặt [[18](https://novel.locator.vn/vinh-sinh/)].
- "Nghịch Đạo Ngũ Kiếp" — một tuyến tu luyện song song hoàn toàn trái quy tắc thông thường, thu thập vật nghịch thiên để mở khóa sức mạnh thay thế ngang cảnh giới chính đạo nhưng theo luật chơi khác hẳn — gợi ý cho một "nhánh tà đạo" thực sự khác biệt về luật chơi, không chỉ khác màu sắc [[19](https://fanqienovel.com/page/7609319454878469182)].
- Cơ chế "đổi hẳn hệ thống tu luyện" giữa chừng truyện (5 hệ phái với triết lý sức mạnh khác nhau) — gợi ý cơ chế "chuyển hệ phái/respec" trong game [[20](https://fanqienovel.com/page/7522717865812692030)].
- Mô hình roguelike-dungeon: tiến trình đo bằng "số tầng mê cung đã xuống" và "số lần vượt Thiên Kiếp" trong một lượt chơi, với di sản tông môn mang sang lượt sau [[21](https://store.steampowered.com/app/5841880/?curator_clanid=4777282)].
- Tách "tăng cảnh giới" (trục dọc) khỏi "khai thông kinh mạch" (trục ngang, tùy biến build) trong một game idle desktop-companion pixel [[22](https://store.steampowered.com/sub/1783731/?curator_clanid=4777282)].
- Mỗi hệ phái (Kiếm tu/Ma tu/Thể tu/Yêu tu) tạo ra công thức chiến đấu lõi hoàn toàn khác nhau (diện rộng/bạo kích/phản sát thương/hút máu) chứ không chỉ khác tên gọi [[23](https://steamcommunity.com/app/3119180)].

## 4. Trang bị, pháp bảo & vật phẩm

**Phân loại pháp bảo (法宝) chuẩn:** phi kiếm, ấn, chuông, cờ/phướn, mặt nạ/giáp hộ thân, đàn/pháp khí phụ trợ — mỗi loại có kỹ năng chủ động và bộ affix riêng khi triệu hồi vào trận, như trong game sandbox nổi tiếng *Tale of Immortal* [[24](https://tale-of-immortal.fandom.com/wiki/Forge)]. Pháp bảo được phân cấp kép song song: "phẩm chất/độ hiếm" theo thang màu xám→lục→lam→tím→cam→đỏ cố định vĩnh viễn lúc chế tạo thành công, và "cảnh giới" của pháp bảo có thể cường hóa dần về sau mà không đổi độ hiếm gốc — một cách phổ biến ở game mobile/pixel để vừa giữ giá trị đồ hiếm vừa cho phép cày cuốc dài hạn [Tale Of Immortal Wiki – Forge]. Phẩm cấp công pháp cũng dùng song song hai thang Hoàng-Huyền-Địa-Thiên và Hạ-Trung-Thượng-Cực phẩm tùy game [[25](https://www.wuxiaworld.com/novel/talisman-emperor/te-chapter-152)].

**Hệ thống đan dược (丹药):** được chế tạo qua minigame luyện đan — bỏ linh thảo mang thuộc tính ngũ hành/âm dương vào lò, bấm đúng nhịp để tăng "độ tinh khiết" và tránh "tạp chất"; độ tinh khiết quyết định phẩm cấp đan dược ra lò [[26](https://tale-of-immortal.fandom.com/wiki/Alchemy)]. Đan dược đột phá cảnh giới (Breakthrough Elixir) là nhóm vật phẩm riêng biệt với đan hồi phục/tăng chỉ số tạm thời: mỗi cảnh giới có một loại đan tên riêng, độ hiếm chỉ ảnh hưởng tỉ lệ đột phá thành công chứ không phải mức thưởng [Tale Of Immortal Wiki – Alchemy]. Đan "tẩy tủy/tăng tư chất" (Body Reconstruction Elixir) chia 4 cấp tương ứng cảnh giới mục tiêu, nguyên liệu luôn lấy từ vùng nguy hiểm cao hơn vùng tương ứng [Tale Of Immortal Wiki – Alchemy]. Linh thảo được phân vùng theo thuộc tính ngũ hành/âm dương, mỗi vùng bản đồ có bộ linh thảo đặc trưng, buộc người chơi phải di chuyển qua nhiều vùng để thu thập đủ nguyên liệu cho công thức cấp cao [Tale Of Immortal Wiki – Alchemy].

**Tiền tệ & vật phẩm đa năng:** Linh thạch (Spirit Stones) phân theo phẩm cấp Hạ-Trung-Thượng với tỉ giá quy đổi cấp số nhân (1 trung phẩm = 100 hạ phẩm, 1 thượng phẩm = 10.000 hạ phẩm) [[27](https://i-shall-seal-the-heavens.fandom.com/wiki/Spirit_Stones)], vừa dùng để tu luyện trực tiếp, vừa là tiền tệ, vừa là nguyên liệu chế tạo/cấp năng lượng trận pháp [[28](https://scumvillain.fandom.com/wiki/Spirit_Stones)]. Nhẫn/túi trữ vật (không gian túi càn khôn) gần như vật phẩm bắt buộc của mọi tu sĩ [[29](https://www.wattpad.com/1319460843-chinese-terms-honorifics-and-mythologies-glossary)]. Linh thú/yêu thú làm "thú cưng hợp đồng" — tông môn nuôi dưỡng từ nhỏ, cấp linh thạch hàng tháng, hoặc tu sĩ ký khế ước với yêu thú hoang để biến thành thú cưỡi/chiến thú, sức mạnh tỉ lệ thuận với tu vi chủ nhân [[30](https://www.webnovel.com/book/immortal-through-beast-taming_32786373600350305/chapter-4-pet-beast_89631016041381071)].

**Ý tưởng độc đáo từ nguồn ít biết đến** đáng tham khảo cho crafting hệ thống pixel:
- Sở hữu sẵn "sách công thức" trong túi đồ là điều kiện duy nhất để mở khóa chế tạo [[31](https://idlecultivation.itch.io/immortal-sect/devlog/1672809/the-recipe-in-your-bag-is-the-key-for-all-fifty-two-crafts)].
- Chợ đấu giá tính thuế giao dịch minh bạch 10%, và có "ô hàng cao cấp" giá gấp đôi trần giá bình thường cho vật phẩm hiếm [Myriad Immortal Sect devlog].
- Danh sách công thức chỉ hiện những món thực sự chế được ngay lúc đó, nguyên liệu rút thẳng từ Nhẫn Trữ Vật khi chế tạo [[32](https://creator-lin.itch.io/world-of-ascension)].
- "Luyện tiền" (coin forging): tiền tệ không nhặt được mà do chính nhân vật chế tạo ra từ Linh Ngọc thô với tỉ lệ thành công thấp, và việc tự đúc tiền là phạm pháp vì tông môn/ngân hàng độc quyền — biến tiền tệ tu tiên thành công cụ quyền lực chính trị [[33](https://www.royalroad.com/fiction/112549/a-modern-miners-cultivation-manual/chapter/2241343/chapter-22-money-laundering)].
- Pháp bảo dạng "thẻ bài sống" có thể tiến hóa hoặc tha hóa theo thời gian sử dụng, biến thể yếu nhất thành vũ khí vượt ngoài thiết kế gốc [A Modern Miner's Cultivation Manual].
- Vòng lặp tài nguyên 3 trục song song (Qi từ thiền định, Đạo từ chiêm nghiệm triết lý, Huyết Tinh từ thu hoạch) thay vì một thanh kinh nghiệm duy nhất [[34](https://nivrael.itch.io/nivrael-idle-path-of-cultivation)].
- Khảm nạm/tinh luyện pháp bảo để reroll affix phụ thuộc hoàn toàn RNG, chỉ được giữ 1 trong 2 kết quả mới mỗi lần [Tale Of Immortal Wiki – Forge].

## 5. Bản đồ thế giới & hệ thống tông môn

**Mô hình phổ biến:** nhiều tông môn khởi điểm, mỗi tông có cổng + khuôn viên riêng trên world map, kèm điều kiện gia nhập, nhiệm vụ chính, cửa hàng và đồng minh riêng — như *Awakening: Wuxia Pixel RPG* [[35](https://steamcommunity.com/sharedfiles/filedetails/?id=3039529031&amp;l=french)]. Game này còn cân bằng giữa lối chơi chủ động (combat) và auto-idle khi offline, phù hợp tham khảo cho nhịp độ game pixel nhẹ nhàng [[36](https://playmods.net/game/awakening-wuxia-pixel-rpg/gg.com.standegg.wulin)]. Di chuyển trên bản đồ thường thay đổi theo cảnh giới: đi bộ ở cảnh giới thấp, bay bằng phi kiếm xuyên bản đồ từ Trúc Cơ trở lên [[37](https://idlecultivation.itch.io/)].

**Ý tưởng độc đáo từ nguồn ít biết đến:**
- Bản đồ chia theo 5 vùng lớn (Trung Châu/Đông Hải/Tây Hoang/Nam Cương/Bắc Nguyên) với phe người/tiên/ma/yêu/vu cùng tồn tại, cho phép xây tông môn tự do và cử đệ tử đi thám hiểm [[38](https://www.taptap.io/app/203652)].
- Phân cấp nội bộ tông môn theo lương bổng linh thạch chia theo chức vụ (Chưởng môn 40%/Trưởng lão 30%/Nội môn đệ tử 20%/Ngoại môn đệ tử 10%), sĩ số giới hạn theo Tier (100 người/Tier, +100 mỗi lần nâng cấp) — một game mô phỏng quản lý tông môn pixel art tên *Xianxia Sect Simulator* [[39](https://just-a-random-dev.itch.io/xiaxia-sect-simulator/devlog/1314020/the-refactor-update)].
- Lập tông môn ngay từ đầu bằng cách tự chọn tham số khởi tạo (vùng đất, công pháp, đệ tử) hoặc để ngẫu nhiên; mỗi vùng có chỉ số "Mật độ Linh khí" (hệ số nhân toàn cục) ảnh hưởng tốc độ chiêu mộ đệ tử [Xianxia Sect Simulator devlog].
- Bốn tông môn khởi điểm được dựng thành khuôn viên có đặc trưng địa hình riêng ngay trên world map pixel [[40](https://idlecultivation.itch.io/immortal-sect/devlog/1719852/four-sect-compounds-rebuilt-and-you-start-at-your-own-front-gate)].
- Thế giới được mô phỏng "ngầm" hàng trăm năm lịch sử trước khi người chơi sinh ra, khiến mỗi màn chơi có bản đồ chính trị/tông môn độc nhất [[41](https://timany19.itch.io/cultivation-stories)].
- Bản đồ 2 lớp: bản đồ toàn cục hiển thị vùng có tông môn bằng ô vuông đỏ, bản đồ khu vực hiện vị trí chính xác dạng chùa/tháp trong vòng tròn xanh, buộc người chơi đi bộ tìm thay vì fast-travel trực tiếp [Cultivation Stories by Timany19].
- Chiến đấu nhắm theo bộ phận cơ thể với vết thương tồn tại lâu dài, quái vật chiến đấu đúng hình dạng loài — game *Ascension Sandbox* [[42](https://ascensionsandbox.itch.io/ascension-sandbox)]. Game này còn có cơ chế "nối đời": khi nhân vật chết, người chơi tiếp tục với con/đệ tử kế thừa tài sản và di sản phong ấn.
- Cộng đồng người chơi *Ascension Sandbox* phản ánh vấn đề bản đồ bị "rác" vì đầy phế tích tông môn đã diệt vong sau nhiều năm mô phỏng, đề xuất giới hạn số vùng hoặc làm phế tích mờ dần theo thời gian — một bài học thiết kế quan trọng cho game muốn mô phỏng thế giới sống động dài hơi [Ascension Sandbox].
- Hệ thống chiến đấu chia 3 con đường song song cùng tồn tại trên một bản đồ (Khí tu, Thể tu, Hồn tu), mỗi đường có cảnh giới và cơ chế đột phá khác nhau [Ascension Sandbox].

## 6. Tổng hợp đề xuất thiết kế cho game pixel

Kết hợp các phát hiện trên, GDD đề xuất một khung tổng thể như sau cho game tu tiên pixel RPG:

**Cốt truyện & bối cảnh:** game mở đầu bằng mô-típ xuyên không kèm hệ thống: nhân vật chính đang đi trên đường thì bị xe tải mất lái tông chết, linh hồn lập tức xuyên đến thế giới tu tiên, nhập vào cơ thể vừa bị yêu thú giết chết trong một khu rừng gần một ngôi làng nhỏ — nơi chủ nhân cũ của thân xác, một đứa trẻ mồ côi sống bằng nghề săn thú rừng, từng sinh sống. Tỉnh dậy trong thân xác xa lạ, nhân vật chính phát hiện một hệ thống (system) đi kèm, hiển thị bảng thuộc tính và nhiệm vụ để dẫn dắt hành trình. Trời gần tối, nhân vật chính trú tạm trong một hang động bỏ hoang và tình cờ phát hiện một bộ hài cốt cùng một quyển sách cũ nát ghi phép "thổ nạp luyện khí" và một chiếc nhẫn trữ vật cấp thấp chưa thể mở — di vật của một tán tu đã khuất nhiều năm trước. Sau khi an táng hài cốt cẩn thận, nhân vật chính thử luyện theo quyển sách, chính thức bước chân vào con đường tu tiên, rồi sáng hôm sau trở về ngôi làng nhỏ để bắt đầu tìm hiểu thân phận, các mối quan hệ của chủ cũ — làm nền cho chuỗi nhiệm vụ mở đầu — trước khi rời làng, xuyên qua một khu rừng lớn để tiến sang bản đồ kế tiếp và dần gia nhập một trong các tông môn (xem tiếp diễn biến ở Mục 8). Thế giới chia thành nhiều vùng lớn với các chủng tộc/thế lực (người, ma, yêu, vu) cùng tồn tại. Để tạo khác biệt, nên cài thêm một yếu tố "phi tuyến tính" — ví dụ cơ chế kế thừa đệ tử khi nhân vật già/chết, hoặc một kình địch đồng hành không chiến đến chết — thay vì mô-típ thù hận một chiều quen thuộc.

**Cảnh giới:** dùng khung chuẩn Luyện Khí → Trúc Cơ → Kim Đan → Nguyên Anh → Hóa Thần → Luyện Hư → Hợp Thể → Đại Thừa → Độ Kiếp làm trục chính (mỗi đại cảnh giới 10 tiểu tầng), kèm Thiên Kiếp và Tâm Ma Kiếp làm thử thách đột phá — có thể thiết kế Tâm Ma Kiếp như một minigame tâm lý gắn với điểm yếu tích lũy của nhân vật qua cốt truyện, tạo chiều sâu nhân vật hơn là chỉ đấu DPS. Bổ sung trục ngang "khai thông kinh mạch" tách biệt khỏi cấp bậc chính để người chơi tùy biến build.

**Trang bị & vật phẩm:** pháp bảo phân loại theo chủng (phi kiếm/ấn/chuông/cờ/giáp), phẩm chất cố định theo màu khi chế tạo + cảnh giới có thể cường hóa riêng. Đan dược chế tạo qua minigame luyện đan (bấm nhịp, quản lý tạp chất), đan đột phá cảnh giới tách biệt đan hồi phục thường. Linh thạch là tiền tệ chính kiêm nguyên liệu tu luyện/trận pháp.

**Bản đồ & tông môn:** world map pixel chia vùng theo mật độ linh khí, đi bộ ở cảnh giới thấp và bay kiếm ở cảnh giới cao; tông môn có phân cấp chức vụ rõ ràng với giới hạn sĩ số theo Tier, lãnh thổ ảnh hưởng hiển thị trực quan trên bản đồ (có thể bật/tắt lớp hiển thị) để tránh bản đồ bị "rác" theo thời gian.

## 7. Thiết kế chuỗi nhiệm vụ mở đầu tại ngôi làng nhỏ

Tiếp nối cảnh mở đầu (xuyên không → hang động → luyện thử quyển sách tu luyện), chuỗi nhiệm vụ khi nhân vật chính quay về làng vào sáng hôm sau nên được chia thành 4 giai đoạn, vừa dạy người chơi các cơ chế cốt lõi (hệ thống, chiến đấu, đối thoại, thu thập), vừa cài cắm bí ẩn dẫn ra thế giới rộng lớn hơn:

**Giai đoạn 1 — Thích nghi thân phận (Tutorial xã hội):** Ngay khi về đến làng, dân làng phát hiện nhân vật chính có vài biểu hiện "khác lạ" so với "chủ cũ" (nói năng chững chạc hơn, quên vài chuyện quen thuộc). Đây là lúc hệ thống hiện nhiệm vụ đầu tiên: "Xác minh thân phận" — người chơi trò chuyện với vài NPC mấu chốt để lấp khoảng trống ký ức: (1) một người hàng xóm lớn tuổi từng cưu mang "chủ cũ" từ nhỏ, đóng vai trò người dẫn chuyện/NPC nhiệm vụ chính; (2) một người bạn thời thơ ấu, tạo tuyến quan hệ đồng hành/tình cảm về sau; (3) một chủ thu mua lông thú/dược liệu trong làng — nơi "chủ cũ" đang mắc nợ, mở ra nhánh nhiệm vụ trả nợ bằng cách săn bắt hoặc thu thập nguyên liệu, đồng thời dạy người chơi cơ chế chiến đấu cơ bản và giao dịch/vật phẩm.

**Giai đoạn 2 — Trả nợ & chứng tỏ năng lực:** Nhiệm vụ nhánh chính là giúp "chủ cũ" trả món nợ cũ bằng vài lượt săn thú rừng quanh làng (tái sử dụng bối cảnh "sống bằng nghề săn thú" của chủ cũ một cách tự nhiên), qua đó giới thiệu dần cơ chế tu luyện mới học được từ quyển sách trong hang (thổ nạp luyện khí): tốc độ hồi phục nội lực, một chiêu thức tấn công sơ khai dùng linh khí. Đây là lúc hệ thống trao nhiệm vụ phụ đầu tiên liên quan tu luyện: "Hoàn thành chu kỳ thổ nạp đầu tiên", dạy người chơi vòng lặp tu luyện (thiền định → tích lũy linh khí → thử đột phá tiểu tầng).

**Giai đoạn 3 — Bí ẩn hang động & tán tu đã khuất:** Song song với các nhiệm vụ ở làng, nhân vật chính bắt đầu nghi vấn về thân thế thật của bộ hài cốt đã an táng: tán tu ấy là ai, vì sao chết trong một hang động hẻo lánh gần một ngôi làng phàm nhân, và quyển sách "thổ nạp luyện khí" có phải di sản duy nhất của họ hay còn thứ gì khác chưa tìm thấy (ví dụ một mảnh ngọc bài, một phần công pháp còn thiếu, hoặc dấu vết cho thấy họ bị truy sát đến đây). Nhánh nhiệm vụ này nên được thiết kế dưới dạng khám phá môi trường + đối thoại suy luận, không ép buộc phải làm ngay, để người chơi có thể quay lại sau khi mạnh hơn — đồng thời gieo mầm cho một tuyến cốt truyện dài hơi (ví dụ thù địch/môn phái từng truy sát vị tán tu đó) kết nối sang các chương sau của game.

**Giai đoạn 4 — Sự kiện bước ngoặt rời làng:** Chuỗi nhiệm vụ mở đầu kết thúc bằng một sự kiện buộc nhân vật chính phải bộc lộ sức mạnh mới: ví dụ một đợt yêu thú mạnh hơn bất ngờ tấn công làng (có thể là "họ hàng" của con yêu thú đã giết chủ cũ trong rừng, tạo cảm giác nhân-quả khép vòng), và nhân vật chính dùng chút tu vi mới luyện được để bảo vệ dân làng/người thân quen. Sự kiện này vừa là màn "thử lửa" chiến đấu đầu tiên có ý nghĩa cốt truyện, vừa là lý do chính đáng để dân làng nhận ra nhân vật chính đã khác xưa, từ đó tiễn nhân vật chính rời làng lên đường tìm tông môn — khép lại chương mở đầu và chuyển tiếp tự nhiên sang hệ thống tông môn/bản đồ thế giới đã nêu ở Mục 5.

## 8. Cốt truyện tiếp nối: rời làng, khu rừng lớn & tàn quyển "Thập Nhị Chu Thiên"

**Mở nhẫn trữ vật trên đường rời làng.** Sau khi khép lại chuỗi nhiệm vụ ở làng (Mục 7), nhân vật chính lên đường rời khỏi làng, phải xuyên qua một khu rừng lớn (tạm gọi "Khu Rừng Biên Giới") để đến bản đồ tiếp theo. Ngay trên đường đi, nhờ tích lũy tu vi từ các trận chiến và nhiệm vụ trước đó, nhân vật chính đột phá đủ tầng Luyện Khí tiêu chuẩn (tầng 10) — và đúng lúc đó, chiếc nhẫn trữ vật cấp thấp nhặt được trong hang động (Mục 2/7) bỗng mở ra được. Bên trong nhẫn chỉ có hai thứ: một ít linh thạch, và một **tàn quyển** — mảnh còn sót lại của một công pháp đã thất truyền.

**Tàn quyển "Thập Nhị Chu Thiên Tàn Thiên".** Đây là di vật thứ hai của vị tán tu đã khuất trong hang, bổ sung cho quyển sách thổ nạp luyện khí cơ bản đã học trước đó:
- **Xuất xứ:** một mảnh ngọc giản hoặc da thú cháy sém còn sót lại từ thời thượng cổ, khi tu sĩ chưa vội dùng Trúc Cơ Đan mà ép linh khí đi hết cả 12 chính kinh thay vì dừng ở tầng 10 như pháp môn đời sau.
- **Lý do thất truyền:** pháp môn đời sau cắt bỏ hai tầng cuối vì tỉ lệ đứt kinh mạch quá cao và tốn linh thạch gấp nhiều lần, đổi lại giúp tu sĩ lên Trúc Cơ nhanh hơn và an toàn hơn — vô tình khiến lối tu "thập nhị tầng" rơi vào quên lãng.
- **Trích đoạn trong tàn quyển:** *"Thế nhân chỉ biết thập tầng viên mãn, vội đúc đạo cơ mà bỏ hai mạch cuối. Khí chưa đầy thập nhị, nền sao chịu nổi lôi kiếp? Kẻ đi tiếp hai bước, mạch nứt như dao cắt, sống sót mới thấy trời ngoài giếng."*
- **Phần bị khuyết:** tàn quyển chỉ ghi rõ đường vận khí của tầng 11 và tầng 12; đoạn mô tả cách chuyển thẳng sang Trúc Cơ đã bị xé mất — để lại một móc cốt truyện mở, dẫn nhân vật chính đi tìm phần còn thiếu hoặc tự mình mò đường đột phá về sau.

**Lộ trình và điều kiện đột phá tầng 11–12.** Nối tiếp khung cảnh giới chuẩn đã nêu ở Mục 3 (Luyện Khí 10 tầng là mốc đỉnh phổ thông), tàn quyển mở thêm hai tầng ẩn, đi theo hướng ép nén linh khí tới cực hạn của 12 kinh mạch chính:
1. **Tầng 11 — Phá Quan (Thông Mạch):** dẫn linh khí đang bão hòa ở tầng 10 đánh thông kinh mạch thứ 11 đang bị phong bế; bắt buộc phải dùng thuốc hộ mạch (hoặc linh dược hàn tính) để chịu được phản phệ rách mạch trong quá trình phá quan.
2. **Tầng 12 — Thập Nhị Viên Mãn (Khí Hải Tụ Sương):** khóa kín vòng tuần hoàn 12 kinh mạch, ép linh khí dày đặc thành dạng "sương nặng" (chưa hóa lỏng như Trúc Cơ), tiêu hao lượng linh khí tương đương cả chặng từ tầng 1 lên tầng 10 cộng lại.

**Sức mạnh và giới hạn của Luyện Khí tầng 12.** Lối tu thất truyền này đủ mạnh để áp đảo người cùng cảnh giới, nhưng vẫn thua Trúc Cơ về "chất" — giữ đúng tinh thần một biến thể cảnh giới độc đáo mà không phá vỡ cân bằng chung của hệ thống (đối chiếu các biến thể cảnh giới khác ở Mục 3):
- **Trữ lượng linh lực dày ngang Trúc Cơ sơ kỳ:** đánh dây dưa cực khỏe, tung liên tiếp nhiều pháp thuật bậc thấp mà không hụt hơi như tu sĩ tầng 10 thông thường.
- **Hồi khí tự động theo chu thiên:** khi đứng yên hoặc di chuyển chậm, vòng 12 kinh mạch tự hút linh khí xung quanh nhanh hơn hẳn tầng 10 — trong game có thể lượng hóa thành +25% đến +35% tốc độ hồi linh lực và -15% tiêu hao chiêu thức.
- **Kháng áp chế cảnh giới:** không bị uy áp của Trúc Cơ sơ kỳ khóa cứng thân pháp, đủ sức đỡ đòn trực diện hoặc rút lui an toàn.
- **Lợi thế lớn khi lên Trúc Cơ:** tăng mạnh tỉ lệ thành công khi đột phá (ví dụ +20% đến +30%, hoặc giảm nhu cầu Trúc Cơ Đan phẩm cao), đồng thời đạo cơ sau khi đúc bền hơn người thường.
- **Giới hạn bắt buộc để không phá cân bằng:** linh lực mới ở dạng sương chứ chưa hóa lỏng, nên chưa thể ngự kiếm phi hành đường dài, thần thức vẫn ngắn hơn Trúc Cơ, và uy lực một đòn dứt điểm vẫn kém pháp bảo Trúc Cơ. Các con số trên chỉ là mốc tạm thời, cần cân chỉnh hợp lý hơn trong quá trình cân bằng game về sau.

**Boss cuối Khu Rừng Biên Giới.** Ngay trước khi ra khỏi khu rừng để sang bản đồ tiếp theo, nhân vật chính — lúc này đã sở hữu sức mạnh Luyện Khí tầng 12 vừa đột phá — chạm trán một con boss trấn giữ lối ra (có thể là chúa tể của khu rừng, hoặc liên quan đến con yêu thú từng giết "chủ cũ" ở Mục 2, tạo thêm một lớp nhân-quả khép vòng). Trận đánh này đóng vai trò màn thử lửa đầu tiên có quy mô "boss" thực sự của game, vừa kiểm chứng sức mạnh mới học được từ tàn quyển, vừa là cột mốc chuyển cảnh mở ra bản đồ kế tiếp.

## 9. Thiết kế trận chiến boss cuối Khu Rừng Biên Giới

**Danh xưng & cốt truyện gắn kèm:** boss được đặt tên **"Hắc Ngao — Lão Yêu Trấn Rừng"**, một con mãnh thú đã tu luyện lâu năm trong Khu Rừng Biên Giới, được ngầm xác nhận (qua một chi tiết môi trường, ví dụ vết móng vuốt trùng khớp hoặc mùi hương quen thuộc) là cùng loài/cùng đàn với con yêu thú từng giết chết "chủ cũ" ở Mục 2 — khép vòng nhân-quả mà không cần phải là chính xác con thú đó, tránh gượng ép. Đây là trận đánh có ý nghĩa cốt truyện: nhân vật chính không chỉ vượt qua một con quái mạnh để mở đường, mà còn đối diện gián tiếp với nguyên nhân khiến mình có mặt ở thế giới này.

**Bối cảnh đấu trường:** một khoảng rừng thưa ngay trước cổng ra, có vài tảng đá lớn và một vũng nước đọng làm vật cản/che chắn — tạo không gian pixel vừa đủ rộng để né đòn mà không quá trống trải.

**Lưu ý thiết kế:** game dùng lối chiến đấu hành động cận chiến trực tiếp ("đánh tay") thay vì chọn chiêu theo lượt, nên cấu trúc pha bên dưới chỉ là bản phác thảo tạm thời để hình dung nhịp trận đấu — có thể đơn giản hóa, gộp pha hoặc bỏ bớt khi vào giai đoạn làm chi tiết combat thực tế sau này. Thiết kế cũng cần tính đến cả hai trường hợp người chơi bước vào trận này ở Luyện Khí tầng 10 (đi thẳng lên Trúc Cơ) lẫn tầng 12 (đã rẽ qua tàn quyển trước), để độ khó không chênh lệch quá lớn giữa hai lựa chọn.

**Cấu trúc 3 pha (placeholder), thiết kế quanh sức mạnh vừa đột phá (Luyện Khí tầng 12, có thể lược bớt nếu nhân vật chính chọn đi thẳng lên Trúc Cơ):**
1. **Pha 1 — Thăm dò (100%–70% máu):** Hắc Ngao chủ yếu dùng đòn cận chiến cơ bản (vồ, húc) có telegraph rõ ràng (gầm lên + ánh mắt đỏ trước khi ra đòn ~0.5 giây) để người chơi làm quen nhịp né đòn. Đây là lúc tận dụng ưu điểm "trữ lượng linh lực dày ngang Trúc Cơ sơ kỳ" của tầng 12 — người chơi có thể tung liên tiếp vài chiêu bậc thấp mà không sợ hụt khí giữa chừng.
2. **Pha 2 — Bạo hóa (70%–35% máu):** Hắc Ngao gầm lên một lần nữa, lông chuyển màu sậm hơn, bắt đầu xen thêm đòn tầm xa (hú gió tạo một vệt sát thương quét ngang) buộc người chơi phải di chuyển vòng quanh vật cản thay vì đứng yên — đây là lúc cơ chế "hồi khí tự động theo chu thiên" của tầng 12 phát huy tác dụng: nếu người chơi biết tranh thủ những khoảng di chuyển chậm giữa các đợt tấn công để đứng yên dù chỉ 1–2 giây, linh lực hồi nhanh hơn hẳn so với một tu sĩ tầng 10 thông thường, giúp duy trì nhịp độ chiêu thức liên tục.
3. **Pha 3 — Dồn sức tuyệt vọng (dưới 35% máu):** Hắc Ngao lộ ra một "điểm yếu" tạm thời sau mỗi lần thực hiện đòn hú gió (hở sườn ~1.5 giây) — đúng lúc này, nhờ "kháng áp chế cảnh giới" của tầng 12, nhân vật chính có thể tiến sát để tung đòn dứt điểm mà không bị uy áp của boss (vốn ngang Trúc Cơ sơ kỳ) khóa cứng thân pháp như một tu sĩ tầng 10 bình thường sẽ gặp phải — đây chính là khoảnh khắc "chơi được" làm nổi bật giá trị của lối tu thất truyền vừa học.

**Giới hạn được tôn trọng trong thiết kế:** vì linh lực tầng 12 còn ở dạng "sương" chưa hóa lỏng, nhân vật chính KHÔNG được thiết kế có chiêu thức bay/dịch chuyển xa để né toàn bộ đòn tầm xa của boss — buộc người chơi phải dùng địa hình (đá, vũng nước) để chắn, giữ đúng tinh thần "chưa thể ngự kiếm phi hành đường dài" đã nêu ở Mục 8. Uy lực một đòn dứt điểm của nhân vật chính cũng được cân bằng ở mức "đủ để hạ Hắc Ngao sau nhiều lượt khai thác điểm yếu" chứ không "một đòn kết liễu", giữ đúng nguyên tắc tầng 12 vẫn kém pháp bảo Trúc Cơ về uy lực tối đa.

**Phần thưởng sau trận:** ngoài kinh nghiệm/linh thạch tiêu chuẩn, Hắc Ngao rơi ra một **Yêu Đan** (nội đan cấp thấp, dùng làm nguyên liệu luyện đan hoặc bán lấy linh thạch — xem hệ thống đan dược ở Mục 4) và một mảnh **da yêu thú phẩm chất tốt**, đủ để tông môn đầu tiên nhân vật chính sắp gia nhập (Mục 5) nhận ra tiềm năng và chủ động chiêu mộ — tạo cầu nối tự nhiên sang bản đồ/chương tiếp theo mà không cần đoạn hội thoại giải thích dài dòng.

## 10. Mở khóa bản đồ tiếp theo: Vùng tầm trung & các khu vực nhiệm vụ

**Định vị vùng mới trong cấu trúc bản đồ tổng thể.** Sau khi vượt qua Khu Rừng Biên Giới (Mục 8–9), nhân vật chính bước vào một vùng bản đồ rộng hơn hẳn — tạm gọi **"Vùng Thương Nguyên"** — nhưng đây chỉ là khu vực **tầm trung**: nơi tập trung các thành trì buôn bán và tông môn ở mức tầm trung trở xuống, phù hợp dải cảnh giới từ Luyện Khí đến **tối đa Luyện Khí tầng 12** (mốc đã mở khóa qua tàn quyển ở Mục 8) — nhân vật chính CHƯA lên Trúc Cơ trong phạm vi map này; việc đột phá Trúc Cơ được để dành cho map/chương kế tiếp. Các map tông môn cao cấp, thế lực lớn, bí cảnh nguy hiểm hơn, cũng như danh tính thế lực từng truy sát nhóm tán tu ở Phế Tích Tán Tu (Mục 13) đều được để dành phát triển ở những vùng bản đồ xa hơn nữa về sau — giữ đúng nguyên tắc phân tầng độ khó theo khu vực đã nêu ở Mục 5 (mỗi vùng map gắn với một dải cảnh giới nhất định, mật độ linh khí tăng dần khi đi xa trung tâm an toàn).

**Cấu trúc tổng thể Vùng Thương Nguyên** nên gồm một thành trì trung tâm đóng vai trò hub, bao quanh bởi vài khu vực nhiệm vụ/quái vật vệ tinh, để người chơi có thể quay lại hub bổ sung đồ nghề giữa các lượt đi nhiệm vụ:

- **Thương Nguyên Thành (hub trung tâm):** thành trì buôn bán tầm trung, nơi đặt chợ đấu giá linh thạch/pháp bảo (xem cơ chế đấu giá có thuế giao dịch ở Mục 4), vài cửa hàng nguyên liệu luyện đan, và bảng nhiệm vụ của 2–3 thế lực/tông môn tầm trung đóng quanh vùng (khác với 4 tông môn khởi điểm ở Mục 5 — đây là các thế lực "lớn hơn một chút", gợi ý hướng phát triển nhân vật lên cảnh giới cao hơn). Thành trì cũng là nơi tiếp nhận yêu đan và da yêu thú thu được từ boss Hắc Ngao (Mục 9) để đổi lấy trang bị/đan dược khởi đầu phù hợp Trúc Cơ.
- **Đồng Cỏ Vong Hồn (khu vực nhiệm vụ/quái vật 1):** một vùng đồng cỏ rộng có tàn tích chiến trường cũ, quái vật chủ lực là yêu thú cấp thấp-trung theo bầy (sói hoang, cổ trùng) — phù hợp farm kinh nghiệm và nguyên liệu luyện đan phổ thông, dùng để dạy người chơi cơ chế combat đánh tay với số đông kẻ địch.
- **Mỏ Linh Thạch Hoang (khu vực nhiệm vụ/quái vật 2):** hang mỏ bỏ hoang, nơi khai thác linh thạch hạ-trung phẩm nhưng có quái vật thạch/khoáng thú trấn giữ từng mạch khoáng — thiết kế dạng nhiệm vụ "hộ tống/khai thác có giới hạn thời gian" để tạo nhịp độ khác với combat thuần túy.
- **Bến Sông Lam (khu vực nhiệm vụ/quái vật 3):** một thôn chài nhỏ ven sông chịu ảnh hưởng của yêu thú dưới nước, là nơi cài cắm nhiệm vụ chuỗi đầu tiên liên quan đến một thế lực tầm trung (ví dụ một môn phái Thủy hệ) ngỏ ý chiêu mộ nhân vật chính sau khi giúp thôn chài giải quyết mối họa — nối tiếp gợi ý "tông môn chủ động chiêu mộ" đã đặt nền từ trận boss Hắc Ngao.
- **Phế Tích Tán Tu (khu vực nhiệm vụ/quái vật 4, gắn cốt truyện dài hơi):** một cụm phế tích nhỏ nằm sâu trong Vùng Thương Nguyên, nơi có thể tìm thấy đầu mối đầu tiên về phần "bị xé mất" của tàn quyển Thập Nhị Chu Thiên (Mục 8) — khu vực này nên khó hơn hẳn phần còn lại của vùng, đóng vai trò "điểm ngắm trước" cho việc nhân vật chính sẽ còn quay lại khi mạnh hơn, thay vì giải quyết trọn vẹn ngay ở giai đoạn tầm trung này.

**Nguyên tắc thiết kế nhiệm vụ/quái vật cho vùng này:** mỗi khu vực vệ tinh nên có 1 chuỗi nhiệm vụ chính (3–5 nhiệm vụ) dẫn tới một phần thưởng hoặc mối liên hệ thế lực cụ thể, cộng thêm nhiệm vụ phụ dạng thu thập/diệt quái lặp lại để phục vụ cày cấp — tránh làm toàn bộ vùng chỉ gồm nhiệm vụ một lần. Độ khó quái vật nên tăng dần từ Đồng Cỏ Vong Hồn (dễ nhất, gần hub) đến Phế Tích Tán Tu (khó nhất, xa hub và gắn cốt truyện dài hơi), để người chơi tự nhiên học được "càng xa trung tâm an toàn, quái càng mạnh" mà không cần chỉ dẫn trực tiếp.

## 11. Chi tiết chuỗi nhiệm vụ khu vực: Bến Sông Lam

Theo nguyên tắc đã đặt ra ở Mục 10 (mỗi khu vực vệ tinh có 1 chuỗi nhiệm vụ chính 3–5 nhiệm vụ dẫn tới một mối liên hệ thế lực cụ thể, cộng nhiệm vụ phụ lặp lại), Bến Sông Lam được chọn triển khai chi tiết trước vì đây là nơi đặt nền cho "tông môn chủ động chiêu mộ" — một cơ chế đã gieo mầm từ trận boss Hắc Ngao (Mục 9).

**Bối cảnh khu vực:** một thôn chài nhỏ ven sông trong Vùng Thương Nguyên, sống chủ yếu bằng nghề đánh bắt cá và thu mua ngọc trai/rong biển làm nguyên liệu luyện đan. Gần đây, một loài yêu thú dưới nước bắt đầu quấy nhiễu, khiến thuyền chài không dám ra xa bờ.

**Chuỗi nhiệm vụ chính (5 nhiệm vụ):**
1. **"Chuyện Lạ Dưới Sông"** — nhiệm vụ mở màn, kích hoạt khi nhân vật chính đến gần bến: trưởng thôn (NPC mấu chốt) kể về việc cá chết hàng loạt và vài ngư dân mất tích, nhờ nhân vật chính dò la quanh bờ sông. Mục tiêu: thu thập 3 dấu vết môi trường (vảy cá lạ, lưới rách, một mẩu rong biển phát quang bất thường) — dạy cơ chế khám phá/thu thập nhẹ nhàng, không ép chiến đấu ngay.
2. **"Dọn Sạch Luồng Cá"** — sau khi báo cáo dấu vết, trưởng thôn nhờ dọn bớt một bầy cá dữ nhỏ (yêu thú cấp thấp hệ Thủy) đang chặn luồng cá tự nhiên của thôn. Đây là nhiệm vụ diệt quái theo số lượng đầu tiên ở khu vực này, giới thiệu điểm yếu/kháng của hệ Thủy để người chơi làm quen tương khắc ngũ hành (đối chiếu Mục 3) trước khi gặp boss khu vực.
3. **"Lời Kể Của Ngư Dân Sống Sót"** — một ngư dân may mắn thoát nạn kể lại đã thấy một "bóng đen khổng lồ" di chuyển dưới đáy sông vào ban đêm; nhiệm vụ yêu cầu nhân vật chính phục kích ban đêm tại một khúc sông cụ thể để tận mắt xác nhận, mở ra việc chạm trán thủ lĩnh thực sự (không chiến đấu toàn lực ngay, chỉ "lộ diện rồi rút" để tạo kịch tính).
4. **"Trận Chiến Bến Sông"** — nhiệm vụ cao trào: đối đầu trực diện với thủ lĩnh bầy yêu thú dưới nước (một con boss khu vực cấp thấp hơn Hắc Ngao một bậc nhưng thiên về đòn kéo/khống chế dưới nước, buộc người chơi tận dụng địa hình bờ sông thay vì lội nước đấu trực diện). Thắng trận này giải trừ mối họa cho thôn chài.
5. **"Lời Mời Từ Xa"** — sau khi tin tức lan ra, một đệ tử của một môn phái tầm trung theo hệ Thủy (đóng tại Thương Nguyên Thành hoặc vùng lân cận) tìm đến bến sông, ngỏ ý mời nhân vật chính ghé thăm tông môn của họ — chính thức mở khóa tuyến nhiệm vụ "gia nhập thế lực tầm trung" được nhắc ở Mục 10, mà không cần nhân vật chính phải chủ động tìm kiếm.

**Nhiệm vụ phụ lặp lại (song song chuỗi chính):** thu mua cá quý hiếm/ngọc trai cho một thương nhân trong thôn (đổi linh thạch hoặc nguyên liệu luyện đan phổ thông — liên kết hệ thống chế tạo ở Mục 4), và một bảng "treo thưởng diệt quái" tái xuất hiện theo chu kỳ để farm kinh nghiệm sau khi đã hoàn thành chuỗi chính.

**Lưu ý cân bằng:** vì chuỗi nhiệm vụ này là nơi đầu tiên giới thiệu một thế lực có thể gia nhập ngoài 4 tông môn khởi điểm, nên tránh thiết kế phần thưởng chuỗi chính mạnh hơn hẳn các tông môn gốc — mục tiêu là mở thêm lựa chọn phong phú cho lối chơi, không phải ép người chơi đổi hướng xây dựng nhân vật đã chọn từ đầu game.

## 12. Thiết kế boss khu vực: Bến Sông Lam

Tiếp nối nhiệm vụ "Trận Chiến Bến Sông" (Mục 11), boss khu vực được thiết kế theo cùng tinh thần đặt ra ở Mục 9: lối chiến đấu hành động cận chiến trực tiếp, cấu trúc pha chỉ là bản phác thảo để hình dung nhịp trận đấu và có thể đơn giản hóa khi làm combat thực tế.

**Danh xưng & hình tượng:** **"Giao Ảnh — Thủy Yêu Đầu Lĩnh"**, một con yêu thú dạng rắn nước/giao long non, thân dài ẩn hiện dưới mặt sông, được dân chài đồn là nguyên nhân khiến cá chết hàng loạt và ngư dân mất tích. Vì đây là boss khu vực đầu tiên thiên hẳn về cơ chế khống chế thay vì sát thương thuần túy, nó đóng vai trò dạy người chơi một dạng thử thách khác với Hắc Ngao (Mục 9) — không chỉ né đòn mà còn phải quản lý vị trí đứng (bờ sông an toàn vs. vùng nước nguy hiểm).

**Bối cảnh đấu trường:** một đoạn bờ sông cong, chia làm ba loại địa hình: bờ cát (an toàn, Giao Ảnh không vươn tới được đòn mạnh), vùng nước nông ven bờ (Giao Ảnh có thể tấn công nhưng người chơi vẫn né được), và lòng sông sâu ở giữa (nếu bị kéo vào đây, sát thương nhận vào tăng đáng kể và tốc độ di chuyển của người chơi giảm).

**Cơ chế cốt lõi — đòn kéo/khống chế (placeholder, tinh chỉnh khi làm combat thật):**
- **Đòn quật đuôi tầm gần:** gây sát thương vừa phải, có telegraph rõ (nước bắn tung trước khi quật) — dễ né nếu đứng trên bờ cát.
- **Đòn cuốn/kéo (cơ chế đặc trưng):** Giao Ảnh thè ra một "xúc tu nước" bắt lấy nhân vật chính nếu đứng quá gần mép nước, kéo giật về phía lòng sông sâu — người chơi cần bấm liên tục hoặc né đúng nhịp để thoát trước khi bị kéo hẳn vào vùng nguy hiểm. Đây là điểm nhấn gameplay riêng của boss này, khác hẳn lối "chỉ né đòn" của Hắc Ngao.
- **Lặn trốn & phục kích:** sau một khoảng thời gian chịu đòn, Giao Ảnh lặn mất dạng, chỉ để lại vài gợn sóng di chuyển trên mặt nước — người chơi phải đoán hướng để né đòn trồi lên bất ngờ, thay vì có thể khóa mục tiêu liên tục như boss trên cạn.

**Điểm yếu/cách khai thác:** sau mỗi lần trồi lên tấn công hụt (đặc biệt sau đòn cuốn/kéo thất bại), Giao Ảnh mắc cạn tạm thời ở vùng nước nông vài giây — đây là khoảng hở để tung đòn mạnh, tương tự tinh thần "điểm yếu tạm thời" đã dùng ở Mục 9 nhưng gắn với một hành vi khác (mắc cạn thay vì hở sườn sau chiêu).

**Phần thưởng (tạm thời, sẽ cân chỉnh sau):** một **Giao Đan** (nội đan hệ Thủy, nguyên liệu luyện đan quý hơn Yêu Đan thường — dùng được cho công thức đan dược hệ Thủy ở Mục 4), cùng một ít linh thạch và danh vọng với thôn chài — đủ để kích hoạt nhiệm vụ "Lời Mời Từ Xa" ngay sau đó mà không cần phần thưởng phải mạnh vượt trội, giữ đúng nguyên tắc cân bằng đã nêu ở Mục 11 (không để chuỗi nhiệm vụ Bến Sông Lam lấn át giá trị của 4 tông môn khởi điểm).

## 13. Chi tiết khu vực: Phế Tích Tán Tu

Theo đúng vai trò đã đặt ra ở Mục 10 (khu vực khó nhất Vùng Thương Nguyên, đóng vai trò "điểm ngắm trước" chứ không giải quyết trọn vẹn ngay), Phế Tích Tán Tu được thiết kế để tạo cảm giác choáng ngợp/vượt sức nhẹ, khuyến khích người chơi quay lại sau khi mạnh hơn, thay vì một khu vực cày cấp thông thường.

**Bối cảnh khu vực:** tàn tích của một nhóm tán tu (tu sĩ không thuộc tông môn nào) từng tụ tập ẩn cư tại đây nhiều năm trước — các mái nhà đá đổ nát, bàn thờ luyện đan vỡ nát, và rải rác vài bộ hài cốt khác ngoài vị tán tu đã gặp ở hang động mở đầu (Mục 2/8), gợi ý rằng nơi này từng xảy ra một biến cố tập thể chứ không phải cái chết đơn lẻ. Không khí nên tương phản rõ với Thương Nguyên Thành sầm uất: vắng lặng, đổ nát, ánh sáng yếu.

**Kể chuyện qua môi trường (không cần thoại dài dòng):** rải các "điểm tương tác quan sát" quanh phế tích — một bàn thờ luyện đan cháy sém, vài vũ khí gãy cắm trên mặt đất theo hướng như đang phòng thủ một hướng duy nhất, và một tấm bia đá mờ chữ chỉ còn đọc được vài từ liên quan đến "chu thiên" — đủ để người chơi tự suy luận: nhóm tán tu này có thể đã bị một thế lực nào đó truy sát vì sở hữu/nghiên cứu lối tu "Thập Nhị Chu Thiên" (Mục 8), và phần tàn quyển bị xé mất có thể do chính kẻ truy sát lấy đi.

**Quái vật trấn giữ:** thay vì yêu thú hoang dã như các khu vực khác, Phế Tích Tán Tu nên có quái vật đặc thù — **"U Hồn Tán Tu"**: oán khí của những người đã chết tại đây, tấn công bằng đòn hư ảo (sát thương xuyên giáp nhẹ, khó né bằng phản xạ thường vì không có hình khối rõ ràng) và có thể hợp lại thành một "Oán Linh Tập Hợp" số lượng đông nếu người chơi ở lại quá lâu một chỗ — cơ chế này tạo áp lực buộc người chơi di chuyển liên tục thay vì đứng yên cày quái, phù hợp vai trò "vùng nguy hiểm vượt sức" hơn là vùng farm.

**Chuỗi nhiệm vụ (ngắn, thiên về khám phá hơn chiến đấu, 3 nhiệm vụ):**
1. **"Dấu Tích Mộ Phần"** — kích hoạt khi đến gần phế tích lần đầu, chỉ yêu cầu quan sát 3 điểm tương tác môi trường nêu trên, không ép chiến đấu — dành cho người chơi muốn khám phá cốt truyện sớm dù chưa đủ mạnh để chiến đấu sâu trong khu vực.
2. **"Mảnh Ký Ức Còn Sót"** — sau khi quan sát đủ, hệ thống (Mục 8) phân tích tấm bia đá và phục hồi được một đoạn ngắn còn thiếu trong trích đoạn tàn quyển, nhưng KHÔNG đưa ra lời giải đầy đủ — chỉ xác nhận "phần tàn quyển bị xé mất không mất đi, mà đang ở trong tay một kẻ khác", đủ để đóng mạch truyện hiện tại mà vẫn để ngỏ cho các chương sau.
3. **"Nấm Mồ Thứ Hai"** (nhiệm vụ ẩn, không bắt buộc) — nếu người chơi lục soát kỹ hơn, có thể tìm thấy một bộ hài cốt mang theo một vật phẩm nhỏ (ví dụ một mảnh ngọc bội khắc tên môn phái đã bị xóa một nửa) — gợi ý kín đáo về danh tính thế lực từng truy sát nhóm tán tu, dùng làm manh mối cho cốt truyện dài hơi mà không cần giải thích trực tiếp ngay lúc này.

**Lưu ý thiết kế độ khó:** nên đặt mức quái vật/boss tiềm năng ở đây nhỉnh hơn hẳn Đồng Cỏ Vong Hồn và Mỏ Linh Thạch Hoang, tương đương hoặc nhỉnh hơn Giao Ảnh (Mục 12), để người chơi cảm nhận rõ "đây chưa phải lúc", nhưng không khóa hẳn khu vực — chỉ cần quái đủ nguy hiểm để khuyến khích rút lui tự nhiên là đủ, tránh gây ức chế bằng tường vô hình hay giới hạn cấp độ cứng. Vì trần cảnh giới của cả Vùng Thương Nguyên dừng ở Luyện Khí tầng 12 (không có Trúc Cơ trong map này), độ khó ở đây nên được tính toán quanh mốc tầng 12 là kịch trần, chứ không cần dự trù cho một nhân vật đã lên Trúc Cơ; danh tính thế lực truy sát nhóm tán tu cũng chưa cần làm rõ ở giai đoạn này, để dành phát triển khi nhân vật chính bước sang map kế tiếp.

## 14. Chi tiết khu vực: Đồng Cỏ Vong Hồn

Đúng vai trò "dễ nhất, gần hub" đã nêu ở Mục 10, Đồng Cỏ Vong Hồn tập trung vào combat đánh tay với số đông kẻ địch và farm tài nguyên cơ bản, cốt truyện nhẹ nhàng hơn hẳn Phế Tích Tán Tu.

**Bối cảnh khu vực:** một cánh đồng cỏ rộng từng là chiến trường của một trận đánh nhỏ giữa hai nhóm tu sĩ vô danh nhiều năm trước — còn sót lại vài bộ xương quái vật, vũ khí gỉ sét cắm rải rác, nhưng không có bí ẩn lớn nào cần giải quyết (khác hẳn Phế Tích Tán Tu), giữ đúng vai trò một vùng farm thuần túy.

**Quái vật chủ lực:**
- **Sói Hoang Vong Linh:** di chuyển theo bầy 3–5 con, tấn công bao vây — dạy người chơi cơ chế quan sát hướng và né đòn từ nhiều phía cùng lúc, nền tảng cho combat đánh tay đông địch về sau.
- **Cổ Trùng Ăn Xác:** sinh sống quanh các bộ xương cũ, di chuyển chậm nhưng nổ tung gây sát thương diện hẹp khi bị hạ — dạy thói quen giữ khoảng cách khi tung đòn kết liễu.

**Chuỗi nhiệm vụ chính (3 nhiệm vụ, ngắn gọn vì là vùng dễ):**
1. **"Dọn Bầy Sói"** — thợ săn ở Thương Nguyên Thành treo thưởng dọn bớt một bầy Sói Hoang Vong Linh đang lấn vào gần đường buôn bán. Nhiệm vụ diệt quái theo số lượng đầu tiên của map này.
2. **"Xương Cũ Chuyện Xưa"** — một NPC sử gia nghiệp dư ở Thương Nguyên Thành nhờ nhân vật chính nhặt vài mảnh vũ khí gỉ sét làm "hiện vật", hé lộ sơ lược về trận chiến cũ (chỉ mang tính làm nền, không gắn cốt truyện dài hơi) — đổi lại một ít linh thạch và danh vọng.
3. **"Trùng Hoạn"** — dọn một tổ Cổ Trùng Ăn Xác đang lan rộng bất thường, cao trào nhẹ của khu vực, phần thưởng là nguyên liệu luyện đan phổ thông dùng được ở Mục 4.

**Nhiệm vụ phụ lặp lại:** bảng treo thưởng diệt quái tái xuất hiện theo chu kỳ tại Thương Nguyên Thành, dùng để farm kinh nghiệm/nguyên liệu sau khi hoàn thành chuỗi chính — đúng vai trò khu vực cày cấp cơ bản của Vùng Thương Nguyên.

## 15. Chi tiết khu vực: Mỏ Linh Thạch Hoang

Khác với Đồng Cỏ Vong Hồn thiên về combat, Mỏ Linh Thạch Hoang thiên về nhịp độ "khai thác có rủi ro" để tạo sự đa dạng giữa các khu vực vệ tinh trong Vùng Thương Nguyên.

**Bối cảnh khu vực:** một hang mỏ bỏ hoang từng được khai thác linh thạch hạ-trung phẩm, bị bỏ lại sau một vụ sập hầm; vẫn còn vài mạch khoáng chưa khai thác hết, nhưng có quái vật thạch/khoáng thú trấn giữ và nguy cơ sập hầm tiếp diễn.

**Quái vật chủ lực:**
- **Thạch Giáp Trùng:** quái vật phòng thủ cao, di chuyển chậm, thường đứng chắn ngay trước mạch khoáng — buộc người chơi phải hạ gục hoặc dụ đi trước khi khai thác, dạy cơ chế ưu tiên mục tiêu thay vì né tránh đơn thuần.
- **Khoáng Thú (biến thể lớn hơn, bán-boss khu vực):** xuất hiện nếu người chơi khai thác quá nhiều mạch khoáng trong một lượt, đóng vai trò "hình phạt" nhẹ cho việc tham lam — gắn trực tiếp với thiết kế nhiệm vụ bên dưới.

**Chuỗi nhiệm vụ chính (3 nhiệm vụ):**
1. **"Mở Lại Hầm Mỏ"** — một thương nhân khoáng sản ở Thương Nguyên Thành nhờ nhân vật chính dọn đường vào hầm mỏ đã bỏ hoang, dạy cơ chế di chuyển/chiến đấu trong không gian hang hẹp.
2. **"Khai Thác Có Giới Hạn"** — nhiệm vụ cốt lõi của khu vực: khai thác đủ số lượng linh thạch trong một khoảng thời gian giới hạn trước khi một đợt rung chấn nhỏ (báo hiệu nguy cơ sập hầm) buộc phải rút ra — nếu khai thác quá tham lam, tăng khả năng Khoáng Thú xuất hiện giữa chừng, tạo lựa chọn đánh đổi giữa an toàn và lợi nhuận.
3. **"Khoáng Thú Nổi Giận"** — nếu người chơi từng kích hoạt Khoáng Thú ở nhiệm vụ trước (hoặc chủ động tìm đến), đây là trận đánh bán-boss khép lại khu vực, phần thưởng là một lượng linh thạch trung phẩm đáng kể — phù hợp vai trò khu vực cung cấp tiền tệ/nguyên liệu chế tạo cho Vùng Thương Nguyên.

**Nhiệm vụ phụ lặp lại:** sau khi hoàn thành chuỗi chính, hầm mỏ mở cửa tự do để người chơi quay lại khai thác linh thạch bất cứ lúc nào — vẫn giữ cơ chế rung chấn/giới hạn thời gian như một dạng mini-game rủi ro-phần thưởng lặp lại, khác hẳn kiểu "bảng treo thưởng diệt quái" của Đồng Cỏ Vong Hồn để hai khu vực không bị trùng lặp cảm giác chơi.


## Tài liệu tham khảo

\[1\] [https://xtruyen.vn/truyen/pham-nhan-tu-tien/](https://xtruyen.vn/truyen/pham-nhan-tu-tien/)

\[2\] [https://thetvdb.com/series/384640-](https://thetvdb.com/series/384640-)

\[3\] [https://xtruyen.vn/truyen/tru-tien/](https://xtruyen.vn/truyen/tru-tien/)

\[4\] [https://idlecultivation.itch.io/immortal-sect](https://idlecultivation.itch.io/immortal-sect)

\[5\] [https://lanttoz.itch.io/threshold-seeker/devlog/1537829/from-minesweeper-to-cultivation-how-threshold-seeker-began](https://lanttoz.itch.io/threshold-seeker/devlog/1537829/from-minesweeper-to-cultivation-how-threshold-seeker-began)

\[6\] [https://vegros101.itch.io/great-expanse-road-to-immortality](https://vegros101.itch.io/great-expanse-road-to-immortality)

\[7\] [https://vegros101.itch.io/great-expanse-road-to-immortality/devlog/1820999/update-34](https://vegros101.itch.io/great-expanse-road-to-immortality/devlog/1820999/update-34)

\[8\] [https://gracianogodoy.itch.io/incremental-cultivation-simulator](https://gracianogodoy.itch.io/incremental-cultivation-simulator)

\[9\] [https://gotbookseriesinorder.com/series/cradle-series](https://gotbookseriesinorder.com/series/cradle-series)

\[10\] [https://mortalsjourney.com/en/realms](https://mortalsjourney.com/en/realms)

\[11\] [https://www.taptap.io/app/175611](https://www.taptap.io/app/175611)

\[12\] [https://pathtoimmortal.com/](https://pathtoimmortal.com/)

\[13\] [https://cultivation-chat-group.fandom.com/wiki/Heart\_Demon\_Tribulation](https://cultivation-chat-group.fandom.com/wiki/Heart_Demon_Tribulation)

\[14\] [https://www.webnovel.com/ask/q4687552508543035](https://www.webnovel.com/ask/q4687552508543035)

\[15\] [https://battle-through-the-heavens.fandom.com/wiki/Dou\_Techniques](https://battle-through-the-heavens.fandom.com/wiki/Dou_Techniques)

\[16\] [https://www.wuxiaworld.com/page/general-glossary-of-terms](https://www.wuxiaworld.com/page/general-glossary-of-terms)

\[17\] [https://lionzone.com.vn/en/battle-through-the-heavens-cultivation-levels/](https://lionzone.com.vn/en/battle-through-the-heavens-cultivation-levels/)

\[18\] [https://novel.locator.vn/vinh-sinh/](https://novel.locator.vn/vinh-sinh/)

\[19\] [https://fanqienovel.com/page/7609319454878469182](https://fanqienovel.com/page/7609319454878469182)

\[20\] [https://fanqienovel.com/page/7522717865812692030](https://fanqienovel.com/page/7522717865812692030)

\[21\] [https://store.steampowered.com/app/5841880/?curator\_clanid=4777282](https://store.steampowered.com/app/5841880/?curator_clanid=4777282)

\[22\] [https://store.steampowered.com/sub/1783731/?curator\_clanid=4777282](https://store.steampowered.com/sub/1783731/?curator_clanid=4777282)

\[23\] [https://steamcommunity.com/app/3119180](https://steamcommunity.com/app/3119180)

\[24\] [https://tale-of-immortal.fandom.com/wiki/Forge](https://tale-of-immortal.fandom.com/wiki/Forge)

\[25\] [https://www.wuxiaworld.com/novel/talisman-emperor/te-chapter-152](https://www.wuxiaworld.com/novel/talisman-emperor/te-chapter-152)

\[26\] [https://tale-of-immortal.fandom.com/wiki/Alchemy](https://tale-of-immortal.fandom.com/wiki/Alchemy)

\[27\] [https://i-shall-seal-the-heavens.fandom.com/wiki/Spirit\_Stones](https://i-shall-seal-the-heavens.fandom.com/wiki/Spirit_Stones)

\[28\] [https://scumvillain.fandom.com/wiki/Spirit\_Stones](https://scumvillain.fandom.com/wiki/Spirit_Stones)

\[29\] [https://www.wattpad.com/1319460843-chinese-terms-honorifics-and-mythologies-glossary](https://www.wattpad.com/1319460843-chinese-terms-honorifics-and-mythologies-glossary)

\[30\] [https://www.webnovel.com/book/immortal-through-beast-taming\_32786373600350305/chapter-4-pet-beast\_89631016041381071](https://www.webnovel.com/book/immortal-through-beast-taming_32786373600350305/chapter-4-pet-beast_89631016041381071)

\[31\] [https://idlecultivation.itch.io/immortal-sect/devlog/1672809/the-recipe-in-your-bag-is-the-key-for-all-fifty-two-crafts](https://idlecultivation.itch.io/immortal-sect/devlog/1672809/the-recipe-in-your-bag-is-the-key-for-all-fifty-two-crafts)

\[32\] [https://creator-lin.itch.io/world-of-ascension](https://creator-lin.itch.io/world-of-ascension)

\[33\] [https://www.royalroad.com/fiction/112549/a-modern-miners-cultivation-manual/chapter/2241343/chapter-22-money-laundering](https://www.royalroad.com/fiction/112549/a-modern-miners-cultivation-manual/chapter/2241343/chapter-22-money-laundering)

\[34\] [https://nivrael.itch.io/nivrael-idle-path-of-cultivation](https://nivrael.itch.io/nivrael-idle-path-of-cultivation)

\[35\] [https://steamcommunity.com/sharedfiles/filedetails/?id=3039529031&amp;l=french](https://steamcommunity.com/sharedfiles/filedetails/?id=3039529031&amp;l=french)

\[36\] [https://playmods.net/game/awakening-wuxia-pixel-rpg/gg.com.standegg.wulin](https://playmods.net/game/awakening-wuxia-pixel-rpg/gg.com.standegg.wulin)

\[37\] [https://idlecultivation.itch.io/](https://idlecultivation.itch.io/)

\[38\] [https://www.taptap.io/app/203652](https://www.taptap.io/app/203652)

\[39\] [https://just-a-random-dev.itch.io/xiaxia-sect-simulator/devlog/1314020/the-refactor-update](https://just-a-random-dev.itch.io/xiaxia-sect-simulator/devlog/1314020/the-refactor-update)

\[40\] [https://idlecultivation.itch.io/immortal-sect/devlog/1719852/four-sect-compounds-rebuilt-and-you-start-at-your-own-front-gate](https://idlecultivation.itch.io/immortal-sect/devlog/1719852/four-sect-compounds-rebuilt-and-you-start-at-your-own-front-gate)

\[41\] [https://timany19.itch.io/cultivation-stories](https://timany19.itch.io/cultivation-stories)

\[42\] [https://ascensionsandbox.itch.io/ascension-sandbox](https://ascensionsandbox.itch.io/ascension-sandbox)
