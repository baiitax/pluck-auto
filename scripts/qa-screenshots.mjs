#!/usr/bin/env node
/**
 * Visual QA: screenshots + console errors + horizontal-overflow checks
 * at desktop (1440) and mobile (390) breakpoints.
 */
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const BASE = process.env.QA_BASE ?? "http://localhost:3000";
const OUT = "qa-screens";

const routes = [
  ["home", "/"],
  ["shop", "/shop"],
  ["shop-search", "/shop?q=1004011GD030"],
  ["product", "/product/jac-s5-20t-piston-kit-1004011gd030"],
  ["product-unverified", "/product/206000096aa"],
  ["cart", "/cart"],
  ["checkout", "/checkout"],
  ["vehicles", "/vehicles"],
  ["vehicles-results", "/vehicles?make=chery&model=arrizo5"],
  ["contact", "/contact"],
  ["about", "/about"],
  ["categories", "/categories"],
  ["brands", "/brands"],
];

const viewports = [
  ["desktop", { width: 1440, height: 900 }],
  ["mobile", { width: 390, height: 844 }],
];

await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ headless: true });
const problems = [];

for (const [vpName, viewport] of viewports) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    isMobile: vpName === "mobile",
    hasTouch: vpName === "mobile",
  });

  for (const [name, route] of routes) {
    const page = await context.newPage();
    const consoleErrors = [];
    const pageErrors = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    try {
      await page.goto(`${BASE}${route}`, { waitUntil: "networkidle", timeout: 30000 });
      await page.waitForTimeout(400);

      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        brokenImages: [...document.images]
          .filter((img) => img.complete && img.naturalWidth === 0)
          .map((img) => img.currentSrc || img.src),
        h1: document.querySelector("h1")?.textContent?.trim().slice(0, 60) ?? null,
      }));

      await page.screenshot({
        path: `${OUT}/${vpName}-${name}.png`,
        fullPage: vpName === "desktop",
      });

      const overflow = metrics.scrollWidth > metrics.innerWidth + 1;
      if (overflow) {
        problems.push(
          `${vpName}/${name}: horizontal overflow ${metrics.scrollWidth} > ${metrics.innerWidth}`,
        );
      }
      if (metrics.brokenImages.length > 0) {
        problems.push(`${vpName}/${name}: broken images ${metrics.brokenImages.join(", ")}`);
      }
      if (consoleErrors.length > 0) {
        problems.push(`${vpName}/${name}: console errors :: ${consoleErrors.join(" | ").slice(0, 300)}`);
      }
      if (pageErrors.length > 0) {
        problems.push(`${vpName}/${name}: page errors :: ${pageErrors.join(" | ").slice(0, 300)}`);
      }

      console.log(
        `${vpName.padEnd(8)} ${name.padEnd(20)} ok=${!overflow && pageErrors.length === 0} h1="${metrics.h1}" w=${metrics.scrollWidth}/${metrics.innerWidth}`,
      );
    } catch (err) {
      problems.push(`${vpName}/${name}: navigation failed :: ${err.message}`);
      console.log(`${vpName.padEnd(8)} ${name.padEnd(20)} FAILED ${err.message}`);
    }
    await page.close();
  }
  await context.close();
}

await browser.close();

console.log("\n=== QA SUMMARY ===");
if (problems.length === 0) {
  console.log("No problems detected.");
} else {
  problems.forEach((p) => console.log(" - " + p));
  process.exitCode = 1;
}
