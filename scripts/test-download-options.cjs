const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Exercise the real IPC handler without starting Electron or any child process.
const handlers = new Map();
const calls = [];
const modules = {
  electron: {
    ipcMain: { handle: (name, fn) => handlers.set(name, fn) },
    app: { whenReady: () => ({ then() {} }), on() {} }
  },
  'node:path': path,
  'node:fs': { mkdirSync() {}, existsSync: () => false },
  './url-utils.cjs': { normalizeUrl: value => value },
  './douyin-browser.cjs': {},
  'node:child_process': {
    spawn(_command, args) {
      calls.push(Array.from(args));
      const child = new EventEmitter();
      child.stdout = new EventEmitter();
      child.stderr = new EventEmitter();
      const fail = calls.length === 1;
      queueMicrotask(() => {
        if (fail) child.stderr.emit('data', 'HTTP 403');
        child.emit('close', fail ? 1 : 0);
      });
      return child;
    }
  }
};

const root = path.resolve(__dirname, '..');
vm.runInNewContext(fs.readFileSync(path.join(root, 'main.cjs'), 'utf8'), {
  __dirname: root,
  process: { platform: process.platform, resourcesPath: root },
  require: id => modules[id]
});

async function checkOptions(writeDescription) {
  calls.length = 0;
  const result = await handlers.get('download-url')({ sender: {} }, {
    url: 'https://media.invalid/example', outputDir: 'sample directory', format: '22', writeDescription
  });
  assert.equal(result.ok, true);
  assert.equal(calls.length, 2);
  const [first, fallback] = calls;
  for (const flag of ['--write-description', '--write-info-json', '--write-thumbnail']) {
    assert.equal(first.filter(arg => arg === flag).length, Number(writeDescription), flag);
    assert.equal(fallback.filter(arg => arg === flag).length, Number(writeDescription), flag);
  }
  const expected = [...first];
  const formatIndex = expected.indexOf('--format') + 1;
  assert.equal(expected[formatIndex], '22+bestaudio/22');
  expected[formatIndex] = 'bv*+ba/b';
  assert.deepEqual(fallback, expected, 'only the format may change');
}

checkOptions(true).then(() => checkOptions(false)).then(() => {
  console.log('Download option tests passed');
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
