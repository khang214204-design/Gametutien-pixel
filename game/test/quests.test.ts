import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QuestLog } from '../src/core/QuestLog.ts';
import { checkQuest, checkRoom, QUESTS, ROOMS, type Quest, type QuestId, type Room } from '../src/data/index.ts';

const HUNT = 'C1-06';

test('việc của Mộc Sinh: nhận, nhặt đủ ba phần thịt, trả một lần', () => {
  const log = new QuestLog();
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
  assert.deepEqual([log.linhThach, log.linhKhi], [40, 25]);
  assert.ok(!log.turnIn(HUNT) && !log.accept(HUNT));
  assert.equal(log.linhThach, 40);
  assert.equal(log.tracker, null);
});

test('mỗi nhiệm vụ hợp lệ, có người giao và đủ quái để làm xong', () => {
  for (const [id, quest] of Object.entries(QUESTS)) {
    assert.deepEqual(checkQuest(quest), [], id);
    const givers = Object.values(ROOMS).flatMap((room) => room.objects).filter((o) => o.interact?.action === 'quest' && o.interact.quest === id);
    assert.equal(givers.length, 1, id);
    // Quái đã rơi đồ thì không xuất hiện lại nên phải có sẵn đủ số.
    const prey = Object.values(ROOMS).flatMap((room) => room.enemies ?? []).filter((e) => e.type === quest.collect.dropFrom);
    assert.ok(prey.length >= quest.collect.count, id);
  }
});

test('dữ liệu nhiệm vụ sai thì báo lỗi', () => {
  const quest = structuredClone(QUESTS[HUNT]) as Quest;
  quest.collect = { item: 'la', count: 0, dropFrom: 'la' } as unknown as Quest['collect'];
  quest.lines.ready = [];
  assert.equal(checkQuest(quest).length, 4);
  const room: Room = structuredClone(ROOMS.bia_lang!);
  room.objects.find((o) => o.type === 'moc_sinh')!.interact = { action: 'quest', quest: 'la' as QuestId };
  assert.equal(checkRoom(room).length, 1);
});
