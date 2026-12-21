import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const PORT = 3100;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const OUT_DIR = path.resolve("docs", "screenshots");

const ROUTES = [
  { name: "home", path: "/" },
  { name: "schedule", path: "/schedule" },
  { name: "groups", path: "/groups" },
  { name: "bracket", path: "/bracket" },
  { name: "history", path: "/history" },
  { name: "match-M01", path: "/match/M01" },
  { name: "tv", path: "/tv" },
  { name: "admin", path: "/admin" },
  { name: "admin-match-M01", path: "/admin/match/M01" },
];

const VIEWPORTS = [
  { width: 390, height: 844, label: "390x844" },
  { width: 1280, height: 800, label: "1280x800" },
];

async function waitForServer(url, timeoutMs = 30_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Server not ready yet.
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

/** Step through the page so whileInView reveals trigger before fullPage capture. */
async function scrollToRevealAll(page) {
  await page.evaluate(async () => {
    const step = Math.max(300, Math.floor(window.innerHeight * 0.7));
    for (let y = 0; y <= document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(1150);
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const nextBin = path.resolve("node_modules", "next", "dist", "bin", "next");
  if (!fs.existsSync(nextBin)) {
    throw new Error("Next.js binary not found. Run npm install --legacy-peer-deps first.");
  }

  const server = spawn(process.execPath, [nextBin, "start", "-H", "127.0.0.1", "-p", String(PORT)], {
    stdio: ["ignore", "pipe", "pipe"],
  });

  server.stderr.on("data", (chunk) => {
    process.stderr.write(chunk);
  });

  let browser;
  const errors = [];

  try {
    await waitForServer(BASE_URL);
    browser = await chromium.launch();

    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
      });
      const page = await context.newPage();

      page.on("console", (msg) => {
        if (msg.type() === "error") {
          errors.push(`[${vp.label}] console.error: ${msg.text()}`);
        }
      });
      page.on("pageerror", (err) => {
        errors.push(`[${vp.label}] pageerror: ${err.message}`);
      });

      for (const route of ROUTES) {
        const url = `${BASE_URL}${route.path}`;
        await page.goto(url, { waitUntil: "networkidle" });
        await page.evaluate(() => document.fonts.ready);
        try {
          await page.waitForFunction(() => !document.body.innerText.includes("লোড হচ্ছে…"), null, {
            timeout: 10_000,
          });
        } catch {
          errors.push(`[${vp.label}] ${route.path} remained on loading state ("লোড হচ্ছে…") after 10s`);
        }
        await scrollToRevealAll(page);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1,
        );
        if (overflow) {
          errors.push(`[${vp.label}] ${route.path} has horizontal overflow`);
        }
        const file = path.join(OUT_DIR, `${route.name}-${vp.label}.png`);
        await page.screenshot({ path: file, fullPage: true });
        console.log(`Captured ${path.relative(process.cwd(), file)}`);
      }

      await context.close();
    }

    // Verify prefers-reduced-motion: reduce keeps content visible without errors.
    const rmContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    const rmPage = await rmContext.newPage();
    rmPage.on("console", (msg) => {
      if (msg.type() === "error") {
        errors.push(`[reduced-motion] console.error: ${msg.text()}`);
      }
    });
    rmPage.on("pageerror", (err) => {
      errors.push(`[reduced-motion] pageerror: ${err.message}`);
    });
    await rmPage.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    await rmPage.evaluate(() => document.fonts.ready);
    await rmPage.waitForTimeout(300);
    const hiddenMainText = await rmPage.evaluate(() => {
      const h1 = document.querySelector("h1");
      if (!h1) return true;
      return getComputedStyle(h1).opacity === "0";
    });
    if (hiddenMainText) {
      errors.push("[reduced-motion] Hero heading is hidden (opacity: 0)");
    }
    const rmFocusCheck = await rmPage.evaluate(() => {
      const el = document.querySelector("a, button");
      if (!el) return { found: false };
      el.focus();
      const s = getComputedStyle(el);
      return { found: true, outlineStyle: s.outlineStyle, outlineWidth: s.outlineWidth };
    });
    console.log(`Reduced-motion check passed (h1 visible: ${!hiddenMainText}, focus outline: ${rmFocusCheck.outlineWidth} ${rmFocusCheck.outlineStyle})`);
    await rmContext.close();

    if (errors.length > 0) {
      console.error("Errors detected during screenshot capture:");
      for (const e of errors) console.error(`  - ${e}`);
      process.exitCode = 1;
    }
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
