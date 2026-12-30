// Jalankan: node --test src/lib/admin/dbValues.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fromWibInput, parseDraft, sameValue, toDraft, toWibInput } from './dbValues.ts';

const column = (type, extra = {}) => ({
  name: 'kolom',
  label: 'Kolom',
  type,
  nullable: false,
  maxLength: null,
  min: null,
  max: null,
  httpsOnly: false,
  ...extra,
});

test('waktu diisi dalam WIB dan disimpan dalam UTC', () => {
  assert.equal(toWibInput('2026-12-31T17:30:05.123Z'), '2027-01-01T00:30:05');
  assert.equal(fromWibInput('2027-01-01T00:30'), '2026-12-31T17:30:00.000Z');
  assert.equal(fromWibInput(''), null);
});

test('kosong menjadi NULL hanya bila kolomnya boleh NULL', () => {
  assert.deepEqual(parseDraft(column('text', { nullable: true }), '  '), { ok: true, value: null });
  assert.equal(parseDraft(column('text'), '  ').ok, false);
  assert.deepEqual(parseDraft(column('boolean'), false), { ok: true, value: false });
});

test('angka memeriksa bentuk dan batasnya', () => {
  const amount = column('integer', { min: 0, max: 10 });
  assert.deepEqual(parseDraft(amount, '10'), { ok: true, value: 10 });
  for (const wrong of ['-1', '11', '1.5', '9.000', '9,000', 'sepuluh']) assert.equal(parseDraft(amount, wrong).ok, false, wrong);
  assert.deepEqual(parseDraft(column('number'), '4,25'), { ok: true, value: 4.25 });
});

test('daftar JSON hanya menerima teks', () => {
  const list = column('text_list');
  assert.deepEqual(parseDraft(list, '["Pos 1 "]'), { ok: true, value: ['Pos 1'] });
  for (const wrong of ['[1]', '[" "]', '{"a":1}', '["Pos 1"', JSON.stringify(Array(101).fill('x'))]) {
    assert.equal(parseDraft(list, wrong).ok, false, wrong.slice(0, 20));
  }
});

test('nilai yang sama tidak dianggap berubah', () => {
  assert.equal(sameValue(column('timestamptz'), '2026-12-30T00:00:00Z', '2026-12-30T00:00:00.000Z'), true);
  assert.equal(sameValue(column('number'), '4.50', 4.5), true);
  assert.equal(sameValue(column('text'), null, ''), false);
  const list = column('text_list');
  assert.equal(sameValue(list, ['a'], JSON.parse(toDraft(list, ['a']))), true);
});
