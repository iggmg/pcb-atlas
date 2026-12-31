'use strict';

// Запуск из распакованной копии. Без сети, записи файлов и доступа к журналу браузера.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const vm = require('node:vm');
const engine = require('../web/vcc-engine.js');
const R = require('../web/vcc-record.js');
const frames = require('../web/vcc-photo.js');

const read = (file, encoding = 'utf8') => readFileSync(resolve(__dirname, '..', file), encoding);
const html = read('index.html');
assert.match(html, /data-page="vcc"/);
for (const css of ['web/vcc.css', 'web/vcc-photo.css']) {
  assert.ok(html.includes('href="' + css), 'Стили не подключены в index.html');
  assert.ok(read(css).trim().length > 0, css);
}
const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"?]+)(?:\?[^"]*)?"/g)].map(m => m[1]);
const order = ['web/data.js', 'web/vcc-engine.js', 'web/vcc-record.js', 'web/vcc-photo.js', 'web/vcc.js', 'web/app.js'];
assert.deepEqual(scripts.filter(s => order.includes(s)), order, 'Проверьте порядок скриптов VCC в index.html');
const data = JSON.parse(read(order[0]).replace(/^\s*const\s+DB\s*=\s*/, '').replace(/;?\s*$/, ''));
assert.equal(data.board.board, 'BN44-00442C');
const browser = vm.createContext({ DB: { photos: data.photos } });
for (const file of order.slice(1, -1)) vm.runInContext(read(file), browser, { filename: file });
assert.equal(vm.runInContext('typeof vccPage', browser), 'function');
const render = vm.runInContext('vccPhoto', browser);
const browserEngine = vm.runInContext('vccEngine', browser);
assert.equal(JSON.stringify(browserEngine.fields), JSON.stringify(engine.fields));
console.log('✓ Скрипты VCC загружаются, список полей совпадает в обеих версиях ядра');

// Сверяем размер по заголовку исходного кадра. Не декодируем пиксели.
function jpegSize(bytes) {
  assert.equal(bytes.readUInt16BE(0), 0xffd8, 'Отсутствует заголовок JPEG');
  for (let p = 2; p + 9 < bytes.length;) {
    assert.equal(bytes[p++], 0xff);
    while (bytes[p] === 0xff) p++;
    const marker = bytes[p++];
    if (marker === 0xda || marker === 0xd9) break;
    const length = bytes.readUInt16BE(p);
    assert.ok(length >= 2 && p + length <= bytes.length);
    if (marker >= 0xc0 && marker <= 0xc3)
      return [bytes.readUInt16BE(p + 5), bytes.readUInt16BE(p + 3)];
    p += length;
  }
  assert.fail('Не найдены размеры кадра JPEG');
}
const files = new Map([[1, 'photos/01.jpg'], [17, 'photos/17.jpg'], [20, 'photos/20.jpg'], [34, 'photos/34.jpg']]);
const assignment = {
  'B-022': 20, CP815: 20, RP839: 20, JP814: 20, DM807: 20, QM801: 34,
  PCM802S: 17, CM806: 17, QM858: 17, CN801: 1
};
const parts = new Set([...data.front, ...data.back].map(p => p.id));
for (const [id, file] of files) {
  const meta = data.photos.find(p => p.id === id);
  assert.equal(meta?.file, file, 'Проверьте список DB.photos');
  assert.deepEqual(jpegSize(read(file, null)), [meta.width, meta.height], file);
}
for (const [id, number] of Object.entries(assignment)) {
  assert.ok(parts.has(id) && Object.hasOwn(frames, id), id);
  const [n, x, y, w, h] = frames[id];
  const meta = data.photos.find(p => p.id === number);
  assert.equal(n, number, id);
  assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= meta.width && y + h <= meta.height, id);
  assert.ok(render(id).includes('href="' + meta.file + '"'), id);
}
assert.equal(render('missing'), '');
browser.DB.photos = [];
assert.doesNotMatch(render('DM807'), /<image\b|href=/);
console.log('✓ Номера и размеры кадров, границы рамок и поведение при отсутствии фото');

// Только синтетические входы в памяти. Эти числа не являются нормой или замерами.
function check(values, expected) {
  const result = engine.evaluate(values);
  assert.equal(JSON.stringify(result), JSON.stringify(browserEngine.evaluate(values)));
  assert.deepEqual([result.level, result.next], expected);
  assert.ok(Object.hasOwn(frames, result.target));
}
check({}, ['ask', 'vcc']);
check({ vcc: 0 }, ['warn', 'ref']);
check({ vcc: 0.8, ref: 'other' }, ['warn', 'ref']);
const base = { vcc: 0.8, ref: 'primary', request: 'held', dynamic: 'steady' };
check({ ...base, dynamic: 'spot' }, ['ask', 'dynamic']);
check({ ...base, dynamic: 'fall', peak: 0.2 }, ['warn', 'peak']);
check({ ...base, vcc: 15, outputs: 'ok' }, ['ok', null]);
const low = { ...base, cp815: 0.8, rp839: 2.2, jp814: 0, route: 'yes' };
check({ ...low, diodeMode: 'board' }, ['ask', 'dm807']);
check({ ...low, diodeMode: 'isolated', directState: 'ol', directV: 0 }, ['warn', 'directState']);
const sample = { ...low, diodeMode: 'isolated', directState: 'value', directV: 0.001,
  reverseState: 'value', reverseV: 0.002, zeroBand: 'both' };
check(sample, ['candidate', 'dm807']);
assert.equal(engine.evaluate(sample).target, 'DM807');
assert.equal(R.number('0,8'), R.number('0.8'));
assert.throws(() => R.number('OL'));
let run = R.fresh();
for (const [key, value] of Object.entries(sample)) {
  assert.equal(R.evaluate(run).next, key);
  run = R.add(run, { key, value, when: run.created, note: '' });
}
assert.deepEqual(R.parse(JSON.stringify(run)), run);
assert.throws(() => R.parse(JSON.stringify({ ...run, rows: run.rows.slice(1) })));
assert.throws(() => R.add(run, { key: 'dm807', value: 'bad', when: run.created, note: '' }));
console.log('✓ Ветви VCC и DM807, перенос JSON и отказ при неполном обосновании');
console.log('VCC smoke OK');
