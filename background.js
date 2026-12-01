const DEFAULT_STATE = {
  queue: [],
  results: [],
  running: false,
  paused: false,
  total: 0,
  currentUrl: null,
  currentTabId: null
};

async function getState() {
  const data = await chrome.storage.local.get("state");
  return {
    ...DEFAULT_STATE,
    ...(data.state || {})
  };
}

async function saveState(state) {
  await chrome.storage.local.set({ state });
}

function createResult(url, status, detail) {
  return {
    url,
    status,
    detail: detail || "",
    checkedAt: new Date().toLocaleString()
  };
}

async function startNext() {
  let state = await getState();

  if (!state.running || state.paused || state.currentTabId !== null) {
    return;
  }

  if (state.queue.length === 0) {
    state.running = false;
    state.currentUrl = null;
    await saveState(state);
    return;
  }

  const url = state.queue.shift();
  state.currentUrl = url;
  await saveState(state);

  const searchUrl =
    "https://www.google.com/search?q=" +
    encodeURIComponent("site:" + url);

  try {
    const tab = await chrome.tabs.create({
      url: searchUrl,
      active: false
    });

    state = await getState();
    state.currentTabId = tab.id;
    await saveState(state);

    await chrome.alarms.create("check-timeout", {
      delayInMinutes: 0.5
    });

  } catch (error) {
    state = await getState();

    state.results.push(
      createResult(url, "CHECK ERROR", "Could not open Google Search.")
    );

    state.currentUrl = null;
    state.currentTabId = null;

    await saveState(state);
    startNext();
  }
}

async function finishCurrent(status, detail) {
  let state = await getState();

  if (!state.currentUrl) return;

  const tabId = state.currentTabId;

  state.results.push(
    createResult(state.currentUrl, status, detail)
  );

  state.currentUrl = null;
  state.currentTabId = null;

  await saveState(state);
  await chrome.alarms.clear("check-timeout");

  if (tabId !== null) {
    try {
      await chrome.tabs.remove(tabId);
    } catch (error) {}
  }

  state = await getState();

  if (state.running && !state.paused) {
    startNext();
  }
}

chrome.runtime.onMessage.addListener(
  (message, sender, sendResponse) => {

    (async () => {

      if (message.type === "GET_STATE") {
        sendResponse(await getState());
      }

      if (message.type === "START") {
        const oldState = await getState();

        if (oldState.running) {
          sendResponse({
            ok: false,
            error: "A check is already running."
          });
          return;
        }

        const urls = [...new Set(message.urls || [])];

        if (!urls.length) {
          sendResponse({
            ok: false,
            error: "No valid URLs."
          });
          return;
        }

        const state = {
          ...DEFAULT_STATE,
          queue: urls,
          results: [],
          running: true,
          paused: false,
          total: urls.length
        };

        await saveState(state);
        sendResponse({ ok: true });

        startNext();
      }

      if (message.type === "PAUSE") {
        const state = await getState();
        state.paused = true;
        await saveState(state);
        sendResponse({ ok: true });
      }

      if (message.type === "RESUME") {
        const state = await getState();
        state.paused = false;
        await saveState(state);
        sendResponse({ ok: true });
        startNext();
      }

      if (message.type === "STOP") {
        const state = await getState();

        state.running = false;
        state.paused = false;
        state.queue = [];

        const tabId = state.currentTabId;

        state.currentTabId = null;
        state.currentUrl = null;

        await saveState(state);
        await chrome.alarms.clear("check-timeout");

        if (tabId !== null) {
          try {
            await chrome.tabs.remove(tabId);
          } catch (error) {}
        }

        sendResponse({ ok: true });
      }

      if (message.type === "CHECK_RESULT") {
        await finishCurrent(message.status, message.detail);
        sendResponse({ ok: true });
      }

      if (message.type === "CLEAR_RESULTS") {
        const state = await getState();

        if (state.running) {
          sendResponse({ ok: false });
          return;
        }

        state.results = [];
        state.total = 0;

        await saveState(state);
        sendResponse({ ok: true });
      }

      if (message.type === "EXPORT_CSV") {
        const state = await getState();

        const rows = [
          ["URL", "Status", "Details", "Checked At"],
          ...state.results.map(r => [
            r.url,
            r.status,
            r.detail,
            r.checkedAt
          ])
        ];

        const csv = rows.map(row =>
          row.map(value =>
            '"' + String(value ?? "").replace(/"/g, '""') + '"'
          ).join(",")
        ).join("\r\n");

        sendResponse({ csv });
      }

    })().catch(error => {
      sendResponse({
        ok: false,
        error: String(error)
      });
    });

    return true;
  }
);

chrome.alarms.onAlarm.addListener(async alarm => {
  if (alarm.name !== "check-timeout") return;

  const state = await getState();

  if (state.currentUrl) {
    await finishCurrent(
      "CHECK ERROR",
      "Google Search did not respond in time."
    );
  }
});

chrome.tabs.onRemoved.addListener(async tabId => {
  const state = await getState();

  if (
    state.currentTabId === tabId &&
    state.currentUrl
  ) {
    await finishCurrent(
      "CHECK ERROR",
      "Search tab was closed before checking finished."
    );
  }
});