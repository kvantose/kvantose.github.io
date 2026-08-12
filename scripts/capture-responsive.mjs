import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const url = "http://127.0.0.1:4199/";
const debugPort = 9239;
const widths = [320, 375, 768, 1024, 1440];
const height = 1200;
const outputDirectory = join(root, "test-results", "screenshots");
const chromeCandidates = [
  process.env.CHROME_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);
const chromePath = chromeCandidates.find(existsSync);

if (!chromePath) throw new Error("Chrome не найден. Укажите путь в CHROME_PATH.");
if (!existsSync(join(root, "out", "index.html"))) {
  throw new Error("Сначала выполните npm run build.");
}

mkdirSync(outputDirectory, { recursive: true });
const browserProfile = mkdtempSync(join(tmpdir(), "sudoku-visual-"));
const server = spawn(
  process.execPath,
  [join(root, "node_modules", "serve", "build", "main.js"), "out", "-l", "4199", "--no-clipboard"],
  { cwd: root, stdio: "ignore", windowsHide: true },
);
const browser = spawn(
  chromePath,
  [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--no-first-run",
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${browserProfile}`,
    "about:blank",
  ],
  { stdio: "ignore", windowsHide: true },
);

async function retry(operation, attempts = 80) {
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  throw lastError;
}

function createCdpClient(webSocketUrl) {
  const socket = new WebSocket(webSocketUrl);
  const pending = new Map();
  let nextId = 0;
  const ready = new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    if (message.error) request.reject(new Error(message.error.message));
    else request.resolve(message.result);
  });

  return {
    ready,
    close: () => socket.close(),
    send(method, params = {}) {
      const id = ++nextId;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params }));
      });
    },
  };
}

async function waitForPage(client, expression) {
  await client.send("Runtime.evaluate", {
    expression: `new Promise((resolve, reject) => {
      const deadline = Date.now() + 15000;
      const check = () => {
        if (${expression}) resolve(true);
        else if (Date.now() > deadline) reject(new Error("Элемент не появился"));
        else setTimeout(check, 50);
      };
      check();
    })`,
    awaitPromise: true,
    returnByValue: true,
  });
  await client.send("Runtime.evaluate", {
    expression: "document.fonts.ready",
    awaitPromise: true,
    returnByValue: true,
  });
}

async function setViewport(client, width) {
  await client.send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width < 768,
    screenWidth: width,
    screenHeight: height,
  });
  await client.send("Emulation.setEmulatedMedia", {
    features: [
      { name: "prefers-color-scheme", value: "light" },
      { name: "prefers-reduced-motion", value: "reduce" },
    ],
  });
}

async function capture(client, screenName, width) {
  await setViewport(client, width);
  await new Promise((resolve) => setTimeout(resolve, 120));
  const metrics = await client.send("Runtime.evaluate", {
    expression: "({ viewport: innerWidth, content: document.documentElement.scrollWidth })",
    returnByValue: true,
  });
  const { viewport, content } = metrics.result.value;
  if (viewport !== width || content > width + 1) {
    throw new Error(`${screenName} ${width}px: viewport=${viewport}, ширина контента=${content}`);
  }
  const screenshot = await client.send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: false,
  });
  writeFileSync(join(outputDirectory, `${screenName}-${width}.png`), screenshot.data, "base64");
}

const solved = "534678912672195348198342567859761423426853791713924856961537284287419635345286179"
  .split("")
  .map(Number);
const puzzle = solved.map((value, index) => ([0, 1, 10, 20, 30, 40, 50, 60].includes(index) ? 0 : value));
const completedGame = {
  schemaVersion: 1,
  puzzleId: "visual-completed-123456",
  seed: "visual",
  generatorVersion: 1,
  difficulty: "easy",
  puzzle,
  solution: solved,
  elapsedSeconds: 187,
  mistakes: 2,
  hintsUsed: 1,
  completedAt: "2026-08-12T10:00:00.000Z",
};

let client;
try {
  await retry(async () => {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Сервер ещё не готов");
  });
  const target = await retry(async () => {
    const response = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent("about:blank")}`, { method: "PUT" });
    if (!response.ok) throw new Error("Chrome ещё не готов");
    return response.json();
  });
  client = createCdpClient(target.webSocketDebuggerUrl);
  await client.ready;
  await client.send("Page.enable");
  await client.send("Page.addScriptToEvaluateOnNewDocument", {
    source: `window.__visualCls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) window.__visualCls += entry.value;
        }
      }).observe({ type: "layout-shift", buffered: true });`,
  });
  await setViewport(client, widths[0]);
  await client.send("Page.navigate", { url });
  await waitForPage(client, "document.querySelector('h1')");

  const clsResult = await client.send("Runtime.evaluate", {
    expression: "window.__visualCls || 0",
    returnByValue: true,
  });
  const cls = clsResult.result.value;
  if (cls > 0.1) throw new Error(`CLS после загрузки шрифта: ${cls}`);

  for (const width of widths) await capture(client, "home", width);

  await client.send("Runtime.evaluate", {
    expression: "[...document.querySelectorAll('button')].find((button) => button.textContent.includes('Лёгкий')).click()",
  });
  await waitForPage(client, "document.querySelector('[role=grid]')");
  for (const width of widths) await capture(client, "game", width);

  await client.send("Runtime.evaluate", {
    expression: `localStorage.removeItem("sudoku.current.v2"); localStorage.setItem("sudoku.completed.v1", ${JSON.stringify(JSON.stringify([completedGame]))}); location.reload()`,
  });
  await waitForPage(client, "[...document.querySelectorAll('button')].some((button) => button.textContent.includes('Посмотреть все'))");
  const historyClsResult = await client.send("Runtime.evaluate", {
    expression: "window.__visualCls || 0",
    returnByValue: true,
  });
  const historyCls = historyClsResult.result.value;
  if (historyCls > 0.1) throw new Error(`CLS после загрузки истории: ${historyCls}`);
  await client.send("Runtime.evaluate", {
    expression: "[...document.querySelectorAll('button')].find((button) => button.textContent.includes('Посмотреть все')).click()",
  });
  await waitForPage(client, "document.querySelector('h1')?.textContent.includes('Все решённые')");
  for (const width of widths) await capture(client, "history", width);

  console.log(
    `Создано ${widths.length * 3} снимков: ${outputDirectory}. CLS шрифта: ${cls.toFixed(4)}, CLS истории: ${historyCls.toFixed(4)}`,
  );
} finally {
  client?.close();
  browser.kill();
  server.kill();
  await Promise.all(
    [browser, server].map((process) =>
      process.exitCode !== null
        ? Promise.resolve()
        : Promise.race([
            new Promise((resolve) => process.once("exit", resolve)),
            new Promise((resolve) => setTimeout(resolve, 2000)),
          ]),
    ),
  );
  if (browserProfile.startsWith(tmpdir())) {
    try {
      rmSync(browserProfile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    } catch {
      // Временный профиль может оставаться заблокированным Chrome несколько секунд.
    }
  }
}
