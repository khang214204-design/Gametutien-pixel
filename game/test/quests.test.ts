import assert from 'node:assert/strict';
import { test } from 'node:test';
import { realmName, statsAt } from '../src/core/cultivation.ts';
import { QuestLog } from '../src/core/QuestLog.ts';
import { nextRoom, roomFor } from '../src/core/route.ts';
import {
  checkQuest, checkRoom, CULTIVATION, interactionsOf, isCollect, isStory, PLAYER, QUEST_ROOMS, QUESTS, ROOMS, type CollectQuest, type QuestId, type Room,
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

  assert.ok(!log.armed);
  assert.ok(log.accept(HUNT));
  // Mộc Sinh cho mượn kiếm, giữ lại sau khi trả việc.
  assert.ok(log.armed);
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
  assert.ok(log.armed);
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
    // Bảng hệ thống và đột phá không gắn với vật nào trong phòng.
    const marks = isStory(quest) ? quest.steps.flatMap((s) => s.marks).filter((m) => !['he_thong', 'tang_1'].includes(m)).map((m) => `${id}/${m}`) : [id];
    for (const flag of marks) {
      const room = roomFor(flag);
      assert.ok(room, flag);
      assert.ok(room === 'rung_ngoai' || nextRoom('rung_ngoai', room), flag);
    }
  }
  assert.equal(nextRoom('hang_tan_tu', 'bia_lang'), 'rung_ngoai');
  assert.equal(nextRoom('bia_lang', 'bia_lang'), null);
});

test('mỗi nhiệm vụ hợp lệ, có người giao và đủ quái để làm xong', () => {
  for (const [id, quest] of Object.entries(QUESTS)) {
    assert.deepEqual(checkQuest(quest), [], id);
    if (isStory(quest)) continue;
    const givers = Object.values(ROOMS).flatMap((room) => room.objects).flatMap(interactionsOf).filter((i) => i.action === 'quest' && i.quest === id);
    assert.equal(givers.length, 1, id);
    if (!isCollect(quest)) continue;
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
