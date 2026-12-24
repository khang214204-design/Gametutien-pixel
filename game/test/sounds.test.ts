import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkRoom, MUSIC, ROOMS, SFX, SOUND_MASTER, type Room } from '../src/data/index.ts';

const audio = new URL('../../assets/audio/', import.meta.url);
const files = readdirSync(audio)
  .filter((name) => name.endsWith('.wav'))
  .map((name) => name.slice(0, -4));

test('mọi tiếng và nhạc khai báo đều có file, và không file nào bị bỏ quên', () => {
  const used = [...Object.values(SFX), ...Object.values(MUSIC)].map((s) => s.file);
  assert.deepEqual([...new Set(used)].sort(), files.sort());
  for (const file of used) assert.equal(readFileSync(new URL(`${file}.wav`, audio)).toString('latin1', 0, 4), 'RIFF');
});

test('nhạc nền nhỏ hơn tiếng đánh trúng và tiếng báo nguy', () => {
  const loudestMusic = Math.max(...Object.values(MUSIC).map((m) => m.volume));
  for (const name of ['impact_1', 'impact_2', 'impact_3', 'hurt', 'boss_warn'] as const) {
    assert.ok(SFX[name].volume > loudestMusic, name);
  }
  for (const { volume } of [...Object.values(SFX), ...Object.values(MUSIC)]) assert.ok(volume > 0 && volume <= 1);
  assert.ok(SOUND_MASTER > 0 && SOUND_MASTER <= 1);
});

test('mọi phòng có nhạc nền, tên bài sai thì báo lỗi', () => {
  for (const room of Object.values(ROOMS)) assert.ok(room.music, room.id);
  const room = { ...structuredClone(ROOMS.phong_thu!), music: 'la' } as unknown as Room;
  assert.equal(checkRoom(room).length, 1);
});
