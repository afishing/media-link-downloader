// Keep queue selection independent of the Electron bridge and DOM.
const DownloadQueue = (() => {
  function view(tasks, query, filter, platformLabel = value => value) {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const counts = { all: 0, active: 0, failed: 0, done: 0 };
    const visible = [];
    for (const task of tasks) {
      const platform = task.platform || '';
      const label = [task.title, platform, platformLabel(platform)].join(' ').toLowerCase();
      if (!words.every(word => label.includes(word))) continue;
      const group = ['done', 'failed'].includes(task.statusKey) ? task.statusKey : 'active';
      counts.all++;
      counts[group]++;
      if (filter === 'all' || filter === group) visible.push(task);
    }
    return { counts, visible };
  }

  function createBatch(visible) {
    // Capture IDs as well as references. An individual retry replaces the ID.
    const snapshot = visible.filter(task => task.statusKey === 'failed').map(task => [task, task.id]);
    let started = false;
    let stopping = false;
    let finished = 0;
    return {
      total: snapshot.length,
      get finished() { return finished; },
      get stopping() { return stopping; },
      stop() { stopping = true; },
      async run(retry, onProgress = () => {}) {
        if (started) return;
        started = true;
        for (const [task, id] of snapshot) {
          if (stopping) break;
          if (task.id !== id || task.statusKey !== 'failed') continue;
          await retry(task);
          finished++;
          onProgress();
        }
      }
    };
  }

  return { view, createBatch };
})();

if (typeof module !== 'undefined') module.exports = DownloadQueue;
