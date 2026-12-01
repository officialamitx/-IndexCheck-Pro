const $ = id => document.getElementById(id);

const STORAGE_KEY = 'indexcheck-pro-state';

const DEFAULT_STATE = {
  queue: [],
  results: [],
  running: false,
  paused: false,
  total: 0,
  currentIndex: -1
};

let state = { ...DEFAULT_STATE };

function normalizeUrls(text) {
  const lines = text
    .split(/\r?\n/)
    .map(x => x.trim())
    .filter(Boolean);

  const unique = new Set();

  for (const line of lines) {
    try {
      const url = new URL(line);
      if (url.protocol === "http:" || url.protocol === "https:") {
        unique.add(url.href);
      }
    } catch (error) {}
  }

  return [...unique].slice(0, 500);
}

function escapeHTML(value) {
  return String(value || "").replace(
    /[&<>"']/g,
    char => ({
      "&": "&",
      "<": "<",
      ">": ">",
      '"': """,
      "'": "'"
    })[char]
  );
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      state = { ...DEFAULT_STATE, ...JSON.parse(saved) };
    }
  } catch (error) {
    state = { ...DEFAULT_STATE };
  }
}

function showToast(message, duration = 3000) {
  const toast = $('toast');
  toast.textContent = message;
  toast.style.display = 'block';
  setTimeout(() => {
    toast.style.display = 'none';
  }, duration);
}

function getGoogleSearchUrl(url) {
  return `https://www.google.com/search?q=${encodeURIComponent('site:' + url)}`;
}

function render() {
  const results = state.results || [];
  const indexed = results.filter(r => r.status === "INDEXED").length;
  const notIndexed = results.filter(r => r.status === "NOT INDEXED").length;
  const errors = results.length - indexed - notIndexed;

  $('total').textContent = state.total || 0;
  $('indexed').textContent = indexed;
  $('notIndexed').textContent = notIndexed;
  $('errors').textContent = errors;

  const completed = results.length;
  const total = state.total || 0;
  const percentage = total ? Math.min(100, Math.round(completed / total * 100)) : 0;

  $('progressBar').style.width = percentage + "%";
  $('progressPercent').textContent = percentage + "%";
  $('completedText').textContent = `${completed} of ${total} completed`;
  $('queueText').textContent = `Queue: ${(state.queue || []).length}`;

  if (state.running) {
    $('progressText').textContent = state.paused ? "Paused" : "Checking URLs...";
  } else {
    $('progressText').textContent = (completed === total && total) ? "Completed" : "Ready when you are";
  }

  $('startBtn').disabled = state.running;
  $('pauseBtn').disabled = !state.running || state.paused;
  $('resumeBtn').disabled = !state.running || !state.paused;
  $('stopBtn').disabled = !state.running;
  $('exportBtn').disabled = !results.length;

  $('emptyState').style.display = results.length ? "none" : "block";

  $('resultsList').innerHTML = results
    .slice()
    .reverse()
    .slice(0, 50)
    .map(result => {
      const statusClass =
        result.status === "INDEXED" ? "green"
        : result.status === "NOT INDEXED" ? "red" : "yellow";

      return `
        <div class="result">
          <div class="result-url">${escapeHTML(result.url)}</div>
          <div class="result-status ${statusClass}">${escapeHTML(result.status)}</div>
          ${result.detail ? `<div class="result-detail" style="font-size:10px;color:#8491aa;margin-top:4px;">${escapeHTML(result.detail)}</div>` : ''}
          <div style="font-size:10px;color:#71809d;margin-top:4px;">${escapeHTML(result.checkedAt)}</div>
        </div>
      `;
    })
    .join("");

  $('urlCount').textContent = normalizeUrls($('urls').value).length + " URLs";

  renderCurrentUrl();
}

function renderCurrentUrl() {
  const container = $('currentUrlContainer');
  const noUrl = $('noCurrentUrl');
  const link = $('currentUrlLink');
  const markIndexed = $('markIndexed');
  const markNotIndexed = $('markNotIndexed');
  const markError = $('markError');
  const skipBtn = $('skipUrl');

  if (state.running && !state.paused && state.queue.length > 0) {
    const currentUrl = state.queue[0];
    link.href = getGoogleSearchUrl(currentUrl);
    link.textContent = currentUrl;
    container.style.display = 'block';
    noUrl.style.display = 'none';

    markIndexed.disabled = false;
    markNotIndexed.disabled = false;
    markError.disabled = false;
    skipBtn.disabled = false;
  } else {
    container.style.display = 'none';
    noUrl.style.display = 'block';
    markIndexed.disabled = true;
    markNotIndexed.disabled = true;
    markError.disabled = true;
    skipBtn.disabled = true;
  }
}

function markCurrentStatus(status) {
  if (!state.running || state.paused || state.queue.length === 0) return;

  const url = state.queue.shift();
  const detail = status === 'INDEXED' ? 'Manually marked as indexed'
    : status === 'NOT INDEXED' ? 'Manually marked as not indexed'
    : 'Check error or skipped';

  state.results.push({
    url,
    status,
    detail,
    checkedAt: new Date().toLocaleString()
  });

  saveState();
  render();
}

function startChecking() {
  const urls = normalizeUrls($('urls').value);

  if (!urls.length) {
    showToast("Please paste valid URLs first.");
    return;
  }

  state = {
    ...DEFAULT_STATE,
    queue: urls,
    results: [],
    running: true,
    paused: false,
    total: urls.length
  };

  saveState();
  render();
  showToast(`Started checking ${urls.length} URLs`);
}

function pauseChecking() {
  state.paused = true;
  saveState();
  render();
  showToast("Paused");
}

function resumeChecking() {
  state.paused = false;
  saveState();
  render();
  showToast("Resumed");
}

function stopChecking() {
  state.running = false;
  state.paused = false;
  state.queue = [];
  saveState();
  render();
  showToast("Stopped");
}

function clearInput() {
  $('urls').value = "";
  render();
}

function clearResults() {
  if (!confirm("Clear all saved results?")) return;

  state.results = [];
  state.total = 0;
  saveState();
  render();
  showToast("Results cleared");
}

function exportCSV() {
  const stateData = state;
  const rows = [
    ["URL", "Status", "Details", "Checked At"],
    ...stateData.results.map(r => [
      r.url,
      r.status,
      r.detail || "",
      r.checkedAt
    ])
  ];

  const csv = rows.map(row =>
    row.map(value =>
      '"' + String(value ?? "").replace(/"/g, '""') + '"'
    ).join(",")
  ).join("\r\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `AMIT IndexCheck Pro - ${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  setTimeout(() => URL.revokeObjectURL(url), 10000);
  showToast("CSV exported");
}

function init() {
  loadState();
  render();

  $('urls').addEventListener("input", render);
  $('clearInput').addEventListener("click", clearInput);
  $('startBtn').addEventListener("click", startChecking);
  $('pauseBtn').addEventListener("click", pauseChecking);
  $('resumeBtn').addEventListener("click", resumeChecking);
  $('stopBtn').addEventListener("click", stopChecking);
  $('clearResults').addEventListener("click", clearResults);
  $('exportBtn').addEventListener("click", exportCSV);

  $('markIndexed').addEventListener("click", () => markCurrentStatus('INDEXED'));
  $('markNotIndexed').addEventListener("click", () => markCurrentStatus('NOT INDEXED'));
  $('markError').addEventListener("click", () => markCurrentStatus('CHECK ERROR'));
  $('skipUrl').addEventListener("click", () => markCurrentStatus('CHECK ERROR'));

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      loadState();
      render();
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}