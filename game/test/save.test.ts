import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QuestLog } from '../src/core/QuestLog.ts';
import { reachable } from '../src/core/route.ts';
import { SaveSlot, type SavedHero } from '../src/core/save.ts';
import { QUESTS, ROOMS, START_ROOM, type QuestId, type Room } from '../src/data/index.ts';

const KEY = 'tu-tien-pixel.save';
const HERO: SavedHero = { room: 'bia_lang', x: 400, y: 412, facing: 'left', hp: 63, qi: 21, look: 'female' };

/** Thay cho localStorage, vì Node không có. */
function fakeStore() {
  const data = new Map<string, string>();
  const store = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
  return { data, slot: () => new SaveSlot(() => store) };
}

/** Ghi rồi đọc lại bằng một ô lưu mới, như khi tải lại trang. */
function reload(log: QuestLog): QuestLog {
  const { slot } = fakeStore();
  assert.ok(slot().write(HERO, log.save()));
  return slot().read()!.quests;
}

test('lưu rồi mở lại: giữ nguyên nhân vật, đồ, tiền và nhiệm vụ', () => {
  const log = new QuestLog();
  log.skipTo('C1-06');
  log.accept('C1-06');
  log.addItem('thit_soi', 2);
  log.linhThach = 7;
  log.absorb('hang', 5, 12);
  log.setFlag('bia_lang#1');
  const { slot } = fakeStore();
  assert.equal(slot().read(), null);
  slot().write(HERO, log.save());
  const saved = slot().read()!;
  assert.deepEqual(saved.hero, HERO);
  assert.deepEqual(saved.quests.save(), log.save());
  assert.deepEqual(saved.quests.tracker, { title: 'Việc của người săn', goal: 'Thịt sói 2/3', ready: false });
  assert.ok(saved.quests.knows('linh_chuong') && saved.quests.has('bia_lang#1'));
  assert.equal(saved.quests.owed('C1-05'), 30);
  // Điểm thiền đã hút thì tải lại cũng không đầy lại.
  assert.equal(saved.quests.absorb('hang', 12, 12), 7);

  slot().clear();
  assert.equal(slot().read(), null);
});

test('mở lại ở nhiệm vụ nào cũng làm tiếp được', () => {
  for (const id of Object.keys(QUESTS) as QuestId[]) {
    const log = new QuestLog();
    log.skipTo(id);
    const again = reload(log);
    assert.equal(again.state(id), log.state(id), id);
    assert.deepEqual(again.tracker, log.tracker, id);
  }
  // Đang dở một bước có hai việc.
  const log = new QuestLog();
  log.skipTo('C1-02');
  for (const mark of ['soi', 'an_tang', 'nhan']) log.mark('C1-02', mark);
  const again = reload(log);
  assert.deepEqual(again.pending('C1-02'), ['sach']);
  assert.deepEqual(again.mark('C1-02', 'sach')?.started, ['C1-03']);
});

test('đang tìm dấu vết trong rừng mà tải lại: lá đã hái, dấu đã xem, điểm thiền giữ nguyên', () => {
  const log = new QuestLog();
  log.skipTo('C1-07');
  log.accept('C1-07');
  log.gather('C1-07', 'la_thuoc_gieng');
  let again = reload(log);
  assert.ok(!again.gather('C1-07', 'la_thuoc_gieng') && again.gather('C1-07', 'la_thuoc_ria'));

  log.skipTo('C1-10');
  for (const mark of ['vao_rung', 'dau_2']) log.mark('C1-10', mark);
  log.absorb('rung_da_khac', 100, 330);
  again = reload(log);
  assert.deepEqual(again.save(), log.save());
  assert.equal(again.tracker?.goal, 'Tìm dấu vết trong rừng 1/4');
  assert.equal(again.count('ban_do'), 1);
});

test('bản lưu từ phiên bản game khác vẫn mở được', () => {
  const old = new QuestLog().save();
  // Lúc lưu chưa có C1-02, và C1-01 còn thêm việc nay đã bỏ.
  const log = QuestLog.restore({
    ...old,
    accepted: ['C1-01', 'nhiem_vu_da_bo'],
    flags: ['C1-01/he_thong', 'C1-01/ky_uc', 'C1-01/hang'],
    bag: { mon_da_bo: 2, bang_vai: 1 },
  });
  assert.equal(log.state('C1-01'), 'done');
  assert.equal(log.current?.id, 'C1-02');
  // Dao săn là đồ có sẵn từ đầu nên bản lưu cũ cũng được có.
  assert.deepEqual(log.items, [{ id: 'dao_san', count: 1 }, { id: 'bang_vai', count: 1 }]);

  const { slot } = fakeStore();
  slot().write({ ...HERO, room: 'phong_da_bo' }, old);
  assert.equal(slot().read()?.hero.room, START_ROOM);
});

test('bản lưu từ lúc còn mượn kiếm: bỏ kiếm, có dao săn, việc đang làm giữ nguyên', () => {
  const log = new QuestLog();
  log.skipTo('C1-06');
  log.accept('C1-06');
  log.addItem('thit_soi', 2);
  const old = log.save();
  delete old.bag.dao_san;
  old.bag.kiem_sat = 1;
  const again = QuestLog.restore(old);
  assert.equal(again.count('dao_san'), 1);
  assert.deepEqual(again.items, log.items);
  assert.equal(again.tracker?.goal, 'Thịt sói 2/3');
});

test('bản lưu hỏng thì chơi từ đầu nhưng vẫn được cất lại', () => {
  const good = { version: 1, hero: HERO, quests: new QuestLog().save() };
  const broken = [
    '{hỏng',
    'null',
    JSON.stringify({ ...good, version: 99 }),
    JSON.stringify({ ...good, hero: { ...HERO, x: null } }),
    JSON.stringify({ ...good, quests: { ...good.quests, linhThach: -5 } }),
    JSON.stringify({ ...good, quests: {} }),
  ];
  const { warn } = console;
  console.warn = () => {};
  for (const text of broken) {
    const { data, slot } = fakeStore();
    data.set(KEY, text);
    assert.equal(slot().read(), null, text);
    assert.equal(data.get(`${KEY}.hong`), text);
  }
  console.warn = warn;
});

test('trình duyệt chặn lưu trữ thì báo chứ không dừng game', () => {
  const { warn } = console;
  console.warn = () => {};
  const slot = new SaveSlot(() => {
    throw new Error('SecurityError');
  });
  assert.equal(slot.read(), null);
  assert.equal(slot.write(HERO, new QuestLog().save()), false);
  slot.clear();
  console.warn = warn;
});

test('ô đi tới được: không tính phần bị tường ngăn', () => {
  const room = { rows: ['..#.', '..#.'], legend: { '.': { tile: 'dirt', solid: false }, '#': { tile: 'wall', solid: true } }, spawn: { x: 0, y: 0, facing: 'down' } } as unknown as Room;
  assert.deepEqual([...reachable(room)].sort(), ['0,0', '0,1', '1,0', '1,1']);
  // Mọi vật bấm được trong game đều nằm ở chỗ tới được.
  for (const { id, objects, ...rest } of Object.values(ROOMS)) {
    const open = reachable({ id, objects, ...rest });
    for (const o of objects) if (o.interact) assert.ok(open.has(`${o.x},${o.y}`), `${id} ${o.type}`);
  }
});
