const { test } = require('node:test');
const assert = require('node:assert/strict');
const { view, createBatch } = require('../src/queue.js');

const make = (id, statusKey, title = 'Clip', platform = 'Youtube') =>
  ({ id: String(id), title, platform, statusKey, options: { url: 'https://example.test/hidden' } });

test('search combines title and platform without matching private URLs or paths', () => {
  const tasks = [make(1, 'preparing'), make(2, 'processing'), make(3, 'failed'), make(4, 'done'),
    make(5, 'failed', '短片', 'Douyin')];
  const result = view(tasks, '  YOUTUBE    cliP ', 'active');
  assert.deepEqual(result.visible, tasks.slice(0, 2));
  assert.deepEqual(result.counts, { all: 4, active: 2, failed: 1, done: 1 });
  assert.deepEqual(view(tasks, '抖音', 'failed', platform => platform === 'Douyin' ? '抖音' : platform).visible, [tasks[4]]);
  assert.equal(view(tasks, 'hidden', 'all').visible.length, 0);
  assert.deepEqual(view(tasks, '', 'done').visible, [tasks[3]]);
});

test('a batch snapshots matching failures, handles duplicate starts and runs sequentially', async () => {
  const tasks = [make(1, 'failed'), make(2, 'failed'), make(3, 'done'), make(4, 'processing')];
  const batch = createBatch(tasks);
  const started = [];
  let active = 0;
  const run = async task => {
    assert.equal(++active, 1);
    started.push(task.id);
    await Promise.resolve();
    task.statusKey = 'failed';
    active--;
  };
  const pending = batch.run(run);
  tasks[3].statusKey = 'failed';
  tasks.push(make(5, 'failed'));
  await batch.run(run);
  await pending;
  await batch.run(run);
  assert.deepEqual(started, ['1', '2']);
  assert.equal(batch.total, 2);
  assert.equal(batch.finished, 2);
});

test('stop lets the current item finish and leaves unstarted failures alone', async () => {
  const tasks = [make(1, 'failed'), make(2, 'failed')];
  const batch = createBatch(tasks);
  const seen = [];
  await batch.run(async task => { seen.push(task.id); batch.stop(); task.statusKey = 'done'; });
  assert.deepEqual(seen, ['1']);
  assert.equal(batch.stopping, true);
  assert.equal(batch.finished, 1);
  assert.equal(tasks[1].statusKey, 'failed');
});

test('skip items that recovered or were already retried since the button press', async () => {
  const tasks = [make(1, 'failed'), make(2, 'failed'), make(3, 'failed')];
  const batch = createBatch(tasks);
  tasks[1].id = 'newer';
  tasks[2].statusKey = 'done';
  const seen = [];
  await batch.run(async task => { seen.push(task.id); });
  assert.deepEqual(seen, ['1']);
});
