const $ = id => document.getElementById(id);

let state = {
  queue: [],
  results: [],
  running: false,
  paused: false,
  total: 0
};

function normalizeUrls(text) {
  const lines = text
    .split(/\r?\n/)
    .map(x => x.trim())
    .filter(Boolean);

  const unique = new Set();

  for (const line of lines) {
    try {
      const url = new URL(line);

      if (
        url.protocol === "http:" ||
        url.protocol === "https:"
      ) {
        unique.add(url.href);
      }
    } catch (error) {}
  }

  return [...unique];
}

function escapeHTML(value) {
  return String(value || "").replace(
    /[&<>"']/g,
    char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]
  );
}

function render() {
  const results = state.results || [];

  const indexed = results.filter(
    r => r.status === "INDEXED"
  ).length;

  const notIndexed = results.filter(
    r => r.status === "NOT INDEXED"
  ).length;

  const errors = results.length - indexed - notIndexed;

  $("total").textContent = state.total || 0;
  $("indexed").textContent = indexed;
  $("notIndexed").textContent = notIndexed;
  $("errors").textContent = errors;

  const completed = results.length;
  const total = state.total || 0;

  const percentage = total
    ? Math.min(100, Math.round(completed / total * 100))
    : 0;

  $("progressBar").style.width = percentage + "%";
  $("progressPercent").textContent = percentage + "%";

  $("completedText").textContent =
    `${completed} of ${total} completed`;

  $("queueText").textContent =
    `Queue: ${(state.queue || []).length}`;

  $("progressText").textContent =
    state.running
      ? (state.paused ? "Paused" : "Checking URLs...")
      : (completed === total && total ? "Completed" : "Ready");

  $("startBtn").disabled = state.running;
  $("pauseBtn").disabled = !state.running || state.paused;
  $("resumeBtn").disabled = !state.running || !state.paused;
  $("stopBtn").disabled = !state.running;
  $("exportBtn").disabled = !results.length;

  $("emptyState").style.display =
    results.length ? "none" : "block";

  $("resultsList").innerHTML = results
    .slice()
    .reverse()
    .slice(0, 30)
    .map(result => {
      const statusClass =
        result.status === "INDEXED"
          ? "green"
          : result.status === "NOT INDEXED"
            ? "red"
            : "yellow";

      return `
        <div class="result">
          <div class="result-url">
            ${escapeHTML(result.url)}
          </div>
          <div class="result-status ${statusClass}">
            ${escapeHTML(result.status)}
          </div>
        </div>
      `;
    })
    .join("");

  $("urlCount").textContent =
    normalizeUrls($("urls").value).length + " URLs";
}

async function loadState() {
  state = await chrome.runtime.sendMessage({
    type: "GET_STATE"
  });

  render();
}

$("urls").addEventListener("input", render);

$("clearInput").onclick = () => {
  $("urls").value = "";
  render();
};

$("startBtn").onclick = async () => {
  const urls = normalizeUrls($("urls").value);

  if (!urls.length) {
    alert("Please paste valid URLs first.");
    return;
  }

  const response = await chrome.runtime.sendMessage({
    type: "START",
    urls
  });

  if (!response?.ok) {
    alert(response?.error || "Unable to start.");
  }

  await loadState();
};

$("pauseBtn").onclick = async () => {
  await chrome.runtime.sendMessage({ type: "PAUSE" });
  await loadState();
};

$("resumeBtn").onclick = async () => {
  await chrome.runtime.sendMessage({ type: "RESUME" });
  await loadState();
};

$("stopBtn").onclick = async () => {
  await chrome.runtime.sendMessage({ type: "STOP" });
  await loadState();
};

$("clearResults").onclick = async () => {
  if (!confirm("Clear all saved results?")) return;

  await chrome.runtime.sendMessage({
    type: "CLEAR_RESULTS"
  });

  await loadState();
};

$("exportBtn").onclick = async () => {
  const response = await chrome.runtime.sendMessage({
    type: "EXPORT_CSV"
  });

  if (!response?.csv) return;

  const blob = new Blob(
    [response.csv],
    { type: "text/csv;charset=utf-8" }
  );

  const url = URL.createObjectURL(blob);

  await chrome.downloads.download({
    url,
    filename: "IndexCheck-Pro-Results.csv",
    saveAs: true
  });

  setTimeout(() => URL.revokeObjectURL(url), 10000);
};

// Keep the popup updated when the background worker saves state.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.state) {
    state = changes.state.newValue || state;
    render();
  }
});

loadState();