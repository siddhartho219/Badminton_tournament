import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const PORT = 3105;
const BASE_URL = `http://127.0.0.1:${PORT}`;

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

/** Compute WCAG relative luminance contrast ratio from computed rgb(...) strings. */
async function checkContrast(page) {
  return page.evaluate(() => {
    const parseRgb = (str) => {
      const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
    };
    const lum = ([r, g, b]) => {
      const ch = [r, g, b].map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    };
    const ratio = (c1, c2) => {
      const l1 = lum(c1);
      const l2 = lum(c2);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };

    const root = getComputedStyle(document.documentElement);
    const body = getComputedStyle(document.body);
    const h1 = document.querySelector("h1");
    const muted = document.querySelector("main .text-muted");
    const fgRgb = parseRgb(body.color);
    const bgRgb = parseRgb(root.backgroundColor);
    const mutedRgb = muted ? parseRgb(getComputedStyle(muted).color) : null;
    const h1Rgb = h1 ? parseRgb(getComputedStyle(h1).color) : null;

    return {
      bodyRatio: fgRgb && bgRgb ? Number(ratio(fgRgb, bgRgb).toFixed(2)) : null,
      mutedRatio: mutedRgb && bgRgb ? Number(ratio(mutedRgb, bgRgb).toFixed(2)) : null,
      h1Ratio: h1Rgb && bgRgb ? Number(ratio(h1Rgb, bgRgb).toFixed(2)) : null,
    };
  });
}

async function waitForScore(page, expectedA, expectedB, timeoutMs = 4_000) {
  await page.waitForFunction(
    ([ea, eb]) => {
      const nums = [...document.querySelectorAll(".num")].slice(0, 2);
      if (nums.length < 2) return false;
      const a = nums[0].innerText.trim();
      const b = nums[1].innerText.trim();
      return a === String(ea) && b === String(eb);
    },
    [expectedA, expectedB],
    { timeout: timeoutMs },
  );
}

async function run() {
  const nextBin = path.resolve("node_modules", "next", "dist", "bin", "next");
  if (!fs.existsSync(nextBin)) {
    throw new Error("Next.js binary not found. Run npm install --legacy-peer-deps first.");
  }

  const server = spawn(process.execPath, [nextBin, "start", "-H", "127.0.0.1", "-p", String(PORT)], {
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stderr.on("data", (chunk) => process.stderr.write(chunk));

  let browser;
  const errors = [];

  try {
    await waitForServer(BASE_URL);
    browser = await chromium.launch();

    // ------------------------------------------------------------------
    // Test 1: Score to 15 incl. 14-point penalty + undo (local mode)
    // ------------------------------------------------------------------
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await ctx.newPage();
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(`console.error: ${m.text()}`);
      });
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));

      await page.goto(`${BASE_URL}/admin/match/M01`, { waitUntil: "networkidle" });
      await page.getByText("লোকাল মোড:").waitFor({ timeout: 5_000 });

      // Start match
      await page.getByRole("button", { name: "ম্যাচ শুরু" }).click();

      const btnA = page.getByRole("button", { name: "বিমল–অনিক +1 পয়েন্ট" });
      const btnB = page.getByRole("button", { name: "অনুজ–জয় +1 পয়েন্ট" });

      // Score Side A to 14
      for (let i = 0; i < 14; i++) await btnA.click();
      await waitForScore(page, 14, 0);
      assert.equal(await page.getByText("গেম বল").isVisible(), true, "Game ball callout should appear at 14");

      // Side B wins a rally -> 14-point penalty drops Side A to 13
      await btnB.click();
      await waitForScore(page, 13, 1);
      assert.equal(await page.getByText("হোপ বল").isVisible(), true, "Hope ball callout should appear at 13");

      // Side A wins 2 rallies to finish 15-1
      await btnA.click();
      await btnA.click();
      await waitForScore(page, 15, 1);
      await page.getByText("ম্যাচ শেষ: বিজয়ী বিমল–অনিক").waitFor();

      // Undo from finished match -> back to live 14-1
      await page.getByRole("button", { name: "↶ শেষ পয়েন্ট বাতিল" }).click();
      await waitForScore(page, 14, 1);
      assert.equal(await btnA.isVisible(), true, "Match should reopen for scoring after undo");

      // Undo again -> 13-1
      await page.getByRole("button", { name: "↶ শেষ পয়েন্ট বাতিল" }).click();
      await waitForScore(page, 13, 1);

      // Finish again at 15-1
      await btnA.click();
      await btnA.click();
      await page.getByText("ম্যাচ শেষ: বিজয়ী বিমল–অনিক").waitFor();
      console.log("PASS: Score to 15 with 14-point penalty + undo");

      // ------------------------------------------------------------------
      // Test 2: Manual final score validation on M02
      // ------------------------------------------------------------------
      await page.goto(`${BASE_URL}/admin/match/M02`, { waitUntil: "networkidle" });
      await page.getByText("শুধু চূড়ান্ত স্কোর লিখবেন?").click();

      const inputA = page.getByLabel("তীর্থ–শাওন স্কোর");
      const inputB = page.getByLabel("সুজিত–সঞ্জয় স্কোর");
      const saveBtn = page.getByRole("button", { name: "সেভ" });

      // Invalid: 15-14 (impossible with 14->13 rule)
      await inputA.fill("15");
      await inputB.fill("14");
      await saveBtn.click();
      const errAlert = page.locator('main [role="alert"]');
      await errAlert.waitFor();
      const alert1 = await errAlert.innerText();
      assert.match(alert1, /স্কোর ঠিক নয়/, "Should reject 15-14");

      // Invalid: 14-10 (no winner)
      await inputA.fill("14");
      await inputB.fill("10");
      await saveBtn.click();
      const alert2 = await errAlert.innerText();
      assert.match(alert2, /স্কোর ঠিক নয়/, "Should reject 14-10");

      // Valid: 15-12
      await inputA.fill("15");
      await inputB.fill("12");
      await saveBtn.click();
      await page.getByText("ম্যাচ শেষ: বিজয়ী তীর্থ–শাওন").waitFor();
      await waitForScore(page, 15, 12);
      console.log("PASS: Manual final score validation (reject 15-14, 14-10; accept 15-12)");

      // ------------------------------------------------------------------
      // Test 3: Knockout slots resolve after all 12 group matches finish
      // ------------------------------------------------------------------
      await page.evaluate(() => {
        const win = (a, b) => ({ started: true, events: "", firstServer: "a", manual: { a, b }, teamA: null, teamB: null });
        const seeded = {
          // Group A: a1 beats a2,a3,a4; a2 beats a3,a4; a3 beats a4
          M01: win(15, 8),
          M03: win(15, 10),
          M05: win(15, 7),
          M07: win(15, 9),
          M09: win(15, 6),
          M11: win(15, 11),
          // Group B: b1 beats b2,b3,b4; b2 beats b4; b3 beats b4; M12 left for UI completion
          M02: win(15, 12),
          M04: win(15, 9),
          M06: win(15, 8),
          M08: win(15, 10),
          M10: win(15, 7),
        };
        localStorage.setItem("ramkanai:2026", JSON.stringify(seeded));
      });

      // Finish final group match M12 via UI manual entry (b2 beats b3 -> b2 is rank 2)
      await page.goto(`${BASE_URL}/admin/match/M12`, { waitUntil: "networkidle" });
      await page.getByText("শুধু চূড়ান্ত স্কোর লিখবেন?").click();
      await page.getByLabel("সুজিত–সঞ্জয় স্কোর").fill("15");
      await page.getByLabel("হৃদয়–বিজয় স্কোর").fill("10");
      await page.getByRole("button", { name: "সেভ" }).click();
      await page.getByText("ম্যাচ শেষ: বিজয়ী সুজিত–সঞ্জয়").waitFor();

      await page.goto(`${BASE_URL}/bracket`, { waitUntil: "networkidle" });
      const bracketText = await page.locator("main").innerText();
      assert.ok(bracketText.includes("বিমল–অনিক"), "SF1 should include Group A #1 (বিমল–অনিক)");
      assert.ok(bracketText.includes("সুজিত–সঞ্জয়"), "SF1 should include Group B #2 (সুজিত–সঞ্জয়)");
      assert.ok(bracketText.includes("তীর্থ–শাওন"), "SF2 should include Group B #1 (তীর্থ–শাওন)");
      assert.ok(bracketText.includes("অনুজ–জয়"), "SF2 should include Group A #2 (অনুজ–জয়)");
      assert.ok(!bracketText.includes("গ্রুপ A · ১ম"), "Placeholder should be replaced once group settles");
      console.log("PASS: Knockout slots resolve automatically after groups finish");

      await ctx.close();
    }

    // ------------------------------------------------------------------
    // Test 4: Accessibility & reduced-motion smoke checks
    // ------------------------------------------------------------------
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
      const page = await ctx.newPage();
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(`[a11y] console.error: ${m.text()}`);
      });
      page.on("pageerror", (e) => errors.push(`[a11y] pageerror: ${e.message}`));

      await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);

      const lang = await page.getAttribute("html", "lang");
      assert.equal(lang, "bn", 'html lang attribute must be "bn"');

      const skipHref = await page.locator('a[href="#main-content"]').getAttribute("href");
      assert.equal(skipHref, "#main-content", "Skip link must target #main-content");

      const h1Opacity = await page.evaluate(() => getComputedStyle(document.querySelector("h1")).opacity);
      assert.equal(h1Opacity, "1", "Hero h1 must remain visible under reduced motion");

      const shuttleState = await page.locator("[data-shuttle-state]").getAttribute("data-shuttle-state");
      assert.equal(shuttleState, "landed", "Shuttlecock must render static landed frame under reduced motion");

      const contrast = await checkContrast(page);
      assert.ok(contrast.bodyRatio >= 4.5, `Body contrast too low: ${contrast.bodyRatio}`);
      assert.ok(contrast.mutedRatio >= 4.5, `Muted contrast too low: ${contrast.mutedRatio}`);
      assert.ok(contrast.h1Ratio >= 4.5, `H1 contrast too low: ${contrast.h1Ratio}`);

      console.log(`PASS: A11y & reduced-motion checks (lang=bn, skip link, contrast=${JSON.stringify(contrast)})`);
      await ctx.close();
    }

    if (errors.length > 0) {
      throw new Error(`Browser errors detected:\n${errors.join("\n")}`);
    }
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
}

run().catch((err) => {
  console.error("E2E FAILED:", err);
  process.exit(1);
});
