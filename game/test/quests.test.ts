import assert from 'node:assert/strict';
import { test } from 'node:test';
import { realmName, statsAt } from '../src/core/cultivation.ts';
import { QuestLog } from '../src/core/QuestLog.ts';
import { nextRoom, roomFor, roomWithQi } from '../src/core/route.ts';
import {
  checkQuest, checkRoom, CULTIVATION, interactionsOf, isCollect, isStory, ITEMS, PLAYER, QUEST_ROOMS, QUESTS, ROOMS, type CollectQuest, type QuestId, type Room,
} from '../src/data/index.ts';

const HUNT = 'C1-06';

test('việc của Mộc Sinh: nhận, nhặt đủ ba phần thịt, trả một lần', () => {
  const log = new QuestLog();
  assert.equal(log.state(HUNT), 'locked');
  assert.ok(!log.accept(HUNT));
  log.skipTo(HUNT);
  const linhKhi = log.linhKhi;
  assert.equal(log.state(HUNT), 'available');
  assert.equal(log.tracker, null);
  assert.ok(!log.turnIn(HUNT));

  assert.ok(log.accept(HUNT));
  assert.ok(!log.accept(HUNT));
  assert.equal(log.tracker?.goal, 'Thịt sói 0/3');
  log.addItem('thit_soi');
  log.addItem('thit_soi');
  assert.ok(!log.turnIn(HUNT));
  log.addItem('thit_soi');
  assert.deepEqual(log.tracker, { title: 'Việc của người săn', goal: 'Về gặp Mộc Sinh', ready: true });

  assert.ok(log.turnIn(HUNT));
  assert.equal(log.state(HUNT), 'done');
  assert.equal(log.count('thit_soi'), 0);
  // Thưởng theo docs/DAC_TA_CHUONG_1.md, mục 3.
  assert.deepEqual([log.linhThach, log.linhKhi - linhKhi], [40, 25]);
  assert.ok(!log.turnIn(HUNT) && !log.accept(HUNT));
  assert.equal(log.linhThach, 40);
  assert.equal(log.tracker, null);
});

test('mở đầu Chương 1: từ lúc tỉnh lại tới khi về làng', () => {
  const log = new QuestLog();
  assert.equal(log.current?.id, 'C1-01');
  assert.equal(log.tier, 0);
  assert.equal(log.count('dao_san'), 1);
  // Chưa tới lượt thì không làm được.
  assert.equal(log.mark('C1-01', 'hang'), null);
  assert.ok(log.mark('C1-01', 'he_thong'));
  assert.ok(log.mark('C1-01', 'ky_uc'));
  assert.deepEqual(log.mark('C1-01', 'hang'), { done: ['C1-01'], started: ['C1-02'] });
  assert.equal(log.linhKhi, 10);

  log.mark('C1-02', 'soi');
  assert.equal(log.mark('C1-02', 'nhan'), null);
  log.mark('C1-02', 'an_tang');
  // Hai di vật nhặt theo thứ tự nào cũng được.
  log.mark('C1-02', 'nhan');
  assert.equal(log.tracker?.goal, 'Nhặt di vật 1/2');
  assert.deepEqual(log.mark('C1-02', 'sach')?.started, ['C1-03']);
  assert.deepEqual([log.count('sach_tho_nap'), log.count('nhan_khoa')], [1, 1]);

  // Linh khí trong hang phải đủ để đột phá, nếu không sẽ kẹt lại ở đó.
  assert.ok(!log.breakThrough() && !log.knows('linh_chuong'));
  const spot = ROOMS.hang_tan_tu!.objects.flatMap(interactionsOf).find((i) => i.action === 'meditate');
  assert.ok(spot?.action === 'meditate');
  while (log.hasQiAt(spot.spot, spot.pool)) assert.ok(log.absorb(spot.spot, spot.perSec, spot.pool) > 0);
  assert.equal(log.linhKhi, 10 + spot.pool);
  assert.deepEqual(log.breakThrough(), { done: ['C1-03'], started: ['C1-04'] });
  assert.deepEqual([log.tier, log.count('thuoc_hoi_khi')], [1, 1]);
  assert.ok(log.knows('linh_chuong'));

  assert.deepEqual(log.mark('C1-04', 'ba_tu')?.done, ['C1-04']);
  assert.equal(log.state(HUNT), 'available');
});

test('món nợ cũ: trả ngay, hoặc khất rồi trả sau', () => {
  const DEBT = 'C1-05';
  const rich = new QuestLog();
  assert.equal(rich.payDebt(DEBT), null);
  rich.skipTo(DEBT);
  // Chưa đủ tiền thì chỉ khất được.
  assert.equal(rich.payDebt(DEBT), null);
  rich.linhThach = 35;
  assert.deepEqual(rich.payDebt(DEBT)?.done, [DEBT]);
  assert.deepEqual([rich.linhThach, rich.uyTin, rich.count('bang_vai'), rich.owed(DEBT)], [5, 1, 2, 0]);
  assert.equal(rich.payDebt(DEBT), null);
  assert.equal(rich.deferDebt(DEBT), null);

  const poor = new QuestLog();
  poor.skipTo(DEBT);
  assert.deepEqual(poor.deferDebt(DEBT)?.done, [DEBT]);
  assert.deepEqual([poor.linhThach, poor.uyTin, poor.count('bang_vai'), poor.owed(DEBT)], [0, 0, 2, 30]);
  assert.equal(poor.deferDebt(DEBT), null);
  // Khất không khóa việc khác; tiền công săn sói đủ trả, và không có lãi.
  poor.accept(HUNT);
  poor.addItem('thit_soi', 3);
  poor.turnIn(HUNT);
  assert.ok(poor.payDebt(DEBT));
  assert.deepEqual([poor.linhThach, poor.uyTin, poor.count('bang_vai'), poor.owed(DEBT)], [10, 1, 2, 0]);
});

test('thuốc cho người: hái đủ hai lá, mỗi chỗ một lần, làm song song với việc săn sói', () => {
  const HERBS = 'C1-07';
  const log = new QuestLog();
  log.skipTo(HUNT);
  assert.ok(!log.gather(HERBS, 'a'));
  assert.ok(log.accept(HUNT) && log.accept(HERBS));
  // Nhận cả hai thì sói vẫn rơi thịt và lá vẫn hái được.
  assert.deepEqual(log.wanted.map(({ item }) => item), ['thit_soi', 'la_thuoc']);
  assert.ok(log.gather(HERBS, 'a'));
  assert.ok(!log.gather(HERBS, 'a'));
  assert.ok(log.gather(HERBS, 'b'));
  // Đủ rồi thì thôi, để cây lại.
  assert.ok(!log.gather(HERBS, 'c') && !log.has('c'));
  assert.deepEqual(log.wanted.map(({ item }) => item), ['thit_soi']);
  assert.equal(log.trackerOf(HERBS)?.goal, 'Về gặp Tiểu Vân');
  const { linhKhi } = log;
  assert.deepEqual(log.turnIn(HERBS), { done: [HERBS], started: [] });
  assert.deepEqual([log.linhKhi - linhKhi, log.count('la_thuoc'), log.count('thuoc_hoi_khi')], [20, 0, 2]);
});

test('chuẩn bị lên rừng: chỉ bắt đầu khi xong cả ba việc trong làng', () => {
  const log = new QuestLog();
  log.skipTo(HUNT);
  for (const [id, item, count] of [[HUNT, 'thit_soi', 3], ['C1-07', 'la_thuoc', 2]] as const) {
    log.accept(id);
    log.addItem(item, count);
    log.turnIn(id);
  }
  assert.equal(log.state('C1-09'), 'active');
  // Còn chuyện nợ chưa nói tới thì chưa.
  const early = new QuestLog();
  early.skipTo('C1-05');
  early.accept(HUNT);
  early.addItem('thit_soi', 3);
  assert.deepEqual(early.turnIn(HUNT)?.started, []);
  assert.equal(early.state('C1-09'), 'locked');

  assert.equal(log.mark('C1-09', 'ba_tu'), null);
  log.mark('C1-09', 'moc_sinh');
  log.mark('C1-09', 'a_nghi');
  assert.deepEqual([log.count('ban_do'), log.count('bang_vai')], [1, 3]);
  assert.deepEqual(log.mark('C1-09', 'ba_tu'), { done: ['C1-09'], started: ['C1-10'] });
});

/** Hút cạn một phòng và đột phá mỗi khi đủ, như người chơi giữ nút thiền. */
function drain(log: QuestLog, room: Room): void {
  for (const use of room.objects.flatMap(interactionsOf)) {
    if (use.action !== 'meditate') continue;
    while (log.absorb(use.spot, use.perSec, use.pool) > 0) while (log.breakThrough());
  }
}

test('dấu vết tán tu: linh khí trong rừng đủ lên tầng 10, rồi mở nhẫn', () => {
  const forest = ROOMS.rung_bien_gioi!;
  const log = new QuestLog();
  log.skipTo('C1-10');
  const { linhThach } = log;
  log.mark('C1-10', 'vao_rung');
  // Chưa từng thiền ở làng vẫn phải đủ, nếu không sẽ kẹt.
  assert.ok(log.tier < 10);
  for (const mark of ['dau_1', 'dau_2', 'dau_3']) log.mark('C1-10', mark);
  assert.equal(log.tracker?.goal, 'Tìm dấu vết trong rừng 3/4');
  assert.equal(log.mark('C1-10', 'mo_nhan'), null);
  drain(log, forest);
  assert.equal(log.tier, 10);
  // Đã tới tầng 10 trước khi xem hết dấu vết thì bước thiền tự xong.
  log.mark('C1-10', 'ruong');
  assert.deepEqual(log.pending('C1-10'), ['mo_nhan']);
  assert.equal(log.linhThach - linhThach, 40);
  assert.deepEqual(log.mark('C1-10', 'mo_nhan'), { done: ['C1-10'], started: [] });
  assert.deepEqual([log.linhThach - linhThach, log.count('tan_quyen'), log.count('ngoc_ho_mach')], [100, 1, 1]);
  assert.equal(log.breakThrough(), null);

  // Xem hết dấu vết trước rồi mới lên tầng 10 cũng được.
  const other = new QuestLog();
  other.skipTo('C1-10');
  for (const mark of ['vao_rung', 'dau_1', 'dau_2', 'dau_3', 'ruong']) other.mark('C1-10', mark);
  assert.deepEqual(other.pending('C1-10'), ['tang_10']);
  assert.equal(roomWithQi('hang_tan_tu', (spot, pool) => other.hasQiAt(spot, pool)), 'hang_tan_tu');
  drain(other, forest);
  assert.deepEqual(other.pending('C1-10'), ['mo_nhan']);
  assert.equal(roomWithQi('rung_bien_gioi', (spot) => spot === 'lang'), 'bia_lang');
  assert.equal(roomWithQi('rung_bien_gioi', () => false), null);
});

test('cửa hàng A Nghi: đủ tiền mới mua được', () => {
  const log = new QuestLog();
  log.linhThach = 44;
  assert.ok(log.buy('a_nghi', 'bang_vai'));
  assert.ok(!log.buy('a_nghi', 'thuoc_hoi_khi'));
  assert.ok(!log.buy('a_nghi', 'dao_san'));
  assert.deepEqual([log.linhThach, log.count('bang_vai'), log.count('thuoc_hoi_khi')], [24, 1, 0]);
});

test('chỉ số theo tầng khớp bảng trong đặc tả', () => {
  assert.equal(realmName(0), 'Phàm nhân');
  assert.equal(realmName(1), 'Luyện Khí tầng 1');
  assert.deepEqual(statsAt(1), { maxHp: PLAYER.maxHp, maxQi: PLAYER.maxQi, damage: PLAYER.attack.damage, skillDamage: PLAYER.skill.damage });
  assert.ok(statsAt(0).maxHp < statsAt(1).maxHp && statsAt(2).damage > statsAt(1).damage);
  assert.equal(CULTIVATION.costs.slice(0, 10).reduce((a, b) => a + b, 0), 1110);
});

test('vào thẳng từng đoạn khi chơi thử', () => {
  for (const id of Object.keys(QUESTS) as QuestId[]) {
    const log = new QuestLog();
    log.skipTo(id);
    assert.ok(['available', 'active'].includes(log.state(id)), id);
    assert.ok(ROOMS[QUEST_ROOMS[id]], id);
  }
});

test('mọi việc đều có chỗ làm và có đường đi tới', () => {
  for (const [id, quest] of Object.entries(QUESTS)) {
    // Bảng hệ thống, đột phá và đồ mở trong túi không gắn với vật nào trong phòng.
    const inBag = Object.values(ITEMS).flatMap(({ open }) => (open?.quest === id ? [open.mark] : []));
    const marks = isStory(quest) ? quest.steps.flatMap((s) => s.marks).filter((m) => !['he_thong', `tang_${quest.tier}`, ...inBag].includes(m)).map((m) => `${id}/${m}`) : [id];
    for (const flag of marks) {
      const room = roomFor(flag);
      assert.ok(room, flag);
      assert.ok(room === 'rung_ngoai' || nextRoom('rung_ngoai', room), flag);
    }
  }
  assert.equal(nextRoom('hang_tan_tu', 'bia_lang'), 'rung_ngoai');
  assert.equal(nextRoom('bia_lang', 'bia_lang'), null);
});

test('mỗi nhiệm vụ hợp lệ, có người giao và đủ quái hoặc chỗ hái để làm xong', () => {
  for (const [id, quest] of Object.entries(QUESTS)) {
    assert.deepEqual(checkQuest(quest), [], id);
    if (isStory(quest)) continue;
    const givers = Object.values(ROOMS).flatMap((room) => room.objects).flatMap(interactionsOf).filter((i) => i.action === 'quest' && i.quest === id);
    assert.equal(givers.length, 1, id);
    if (!isCollect(quest)) continue;
    if (quest.collect.dropFrom === undefined) {
      const spots = Object.values(ROOMS).flatMap((room) => room.objects).flatMap(interactionsOf).flatMap((i) => (i.action === 'gather' && i.quest === id ? [i.id] : []));
      assert.equal(new Set(spots).size, spots.length, id);
      assert.ok(spots.length >= quest.collect.count, id);
      continue;
    }
    // Quái đã rơi đồ thì không xuất hiện lại nên phải có sẵn đủ số.
    const prey = Object.values(ROOMS).flatMap((room) => room.enemies ?? []).filter((e) => e.type === quest.collect.dropFrom);
    assert.ok(prey.length >= quest.collect.count, id);
  }
});

test('dữ liệu nhiệm vụ sai thì báo lỗi', () => {
  const quest = structuredClone(QUESTS[HUNT]) as CollectQuest;
  quest.collect = { item: 'la', count: 0, dropFrom: 'la' } as unknown as CollectQuest['collect'];
  quest.lines.ready = [];
  assert.equal(checkQuest(quest).length, 4);
  const room: Room = structuredClone(ROOMS.bia_lang!);
  room.objects.find((o) => o.type === 'moc_sinh')!.interact = { action: 'quest', quest: 'la' as QuestId };
  assert.equal(checkRoom(room).length, 1);
});
