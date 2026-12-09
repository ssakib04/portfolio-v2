/**
 * Visual verification: drives the locally installed Microsoft Edge (headless)
 * against the local dev server and captures screenshots + console errors.
 *
 * Everything it writes (browser profile, screenshots, report) stays inside
 * `.verify/` in this project. It refuses to open anything but localhost.
 *
 * Usage: npm run dev   (in another terminal)
 *        npm run verify
 *        VERIFY_ONLY=desktop,mobile VERIFY_PATHS=/,/work/sift npm run verify
 */
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, ".verify");
const SHOTS = path.join(OUT, "shots");
const PROFILE = path.join(OUT, "profile");

const target = new URL(process.env.VERIFY_URL ?? "http://localhost:3000/");
const LOCAL = ["localhost", "127.0.0.1"];
if (!LOCAL.includes(target.hostname)) {
  throw new Error(`verify only runs against localhost, got ${target.hostname}`);
}

const RUNS = [
  { name: "desktop", viewport: { width: 1440, height: 900 }, stops: "all" },
  { name: "tablet", viewport: { width: 834, height: 1194 }, isMobile: true, hasTouch: true, stops: "hero" },
  { name: "mobile", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, stops: "all" },
  { name: "desktop-reduced", viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", stops: "hero" },
];
const ONLY = process.env.VERIFY_ONLY?.split(",");
const PATHS = process.env.VERIFY_PATHS?.split(",") ?? ["/"];

/**
 * Homepage scroll stops: [section id, fraction]. For tall pinned sections the
 * fraction is of the pinned range; otherwise it is viewports into the section.
 */
const STOPS = {
  hero: [
    ["opening", 0],
    ["opening", 0.5],
    ["opening", 1],
  ],
  all: [
    ["opening", 0],
    ["opening", 0.55],
    ["philosophy", 0.2],
    ["philosophy", 0.52],
    ["philosophy", 0.85],
    ["work", 0.9],
    ["work", 2.1],
    ["engineering", 0.35],
    ["laboratory", 0.3],
    ["experience", 0.3],
    ["contact", 1],
  ],
};

const INTRO_WAIT_MS = 5200;
const SETTLE_MS = 1700;

await rm(SHOTS, { recursive: true, force: true });
await mkdir(SHOTS, { recursive: true });

const report = [];

for (const run of RUNS.filter((r) => !ONLY || ONLY.includes(r.name))) {
  const { name, stops, ...options } = run;
  const context = await chromium.launchPersistentContext(PROFILE, {
    channel: "msedge",
    headless: true,
    deviceScaleFactor: 1,
    args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
    ...options,
  });

  const issues = [];
  const page = context.pages()[0] ?? (await context.newPage());
  page.on("console", (msg) => {
    const text = msg.text();
    if (text.includes("THREE.Clock") || text.includes("server caches disabled")) return; // known, not ours
    if (msg.type() === "error" || msg.type() === "warning") issues.push(`[${msg.type()}] ${text}`);
  });
  page.on("pageerror", (error) => issues.push(`[pageerror] ${error.message}`));
  // Never load anything except the local target.
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return LOCAL.includes(url.hostname) || url.protocol === "data:" || url.protocol === "blob:"
      ? route.continue()
      : route.abort();
  });

  try {
    for (const pathname of PATHS) {
      const slug = pathname === "/" ? "home" : pathname.replaceAll("/", "_").replace(/^_/, "");
      await page.goto(new URL(pathname, target).href, { waitUntil: "networkidle" });
      await page.waitForTimeout(pathname === "/" ? INTRO_WAIT_MS : 2200);

      const stage = await page.evaluate(() => ({
        mode: document.querySelector("canvas") ? "webgl" : document.querySelector('svg[viewBox="-2.5 -2.5 5 5"]') ? "poster" : "none",
        title: document.querySelector("h1")?.getAttribute("aria-label") ?? document.querySelector("h1")?.textContent,
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
      }));

      if (pathname === "/") {
        let n = 0;
        for (const [id, fraction] of STOPS[stops]) {
          await page.evaluate(
            ([sectionId, f]) => {
              const el = document.getElementById(sectionId);
              const vh = window.innerHeight;
              const top = el.getBoundingClientRect().top + window.scrollY;
              const pinned = el.offsetHeight > vh * 1.4 && getComputedStyle(el).height !== "auto";
              const y = pinned && f <= 1 ? top + (el.offsetHeight - vh) * f : top + vh * f;
              window.scrollTo({ top: y, behavior: "instant" });
            },
            [id, fraction],
          );
          await page.waitForTimeout(SETTLE_MS);
          n++;
          await page.screenshot({ path: path.join(SHOTS, `${name}-${slug}-${String(n).padStart(2, "0")}-${id}.png`) });
        }
      } else {
        await page.screenshot({ path: path.join(SHOTS, `${name}-${slug}-01-top.png`) });
        await page.evaluate(() => window.scrollTo({ top: window.innerHeight * 1.2, behavior: "instant" }));
        await page.waitForTimeout(SETTLE_MS);
        await page.screenshot({ path: path.join(SHOTS, `${name}-${slug}-02-body.png`) });
      }

      report.push({ run: name, path: pathname, ...stage, issues: [...issues] });
      issues.length = 0;
    }
  } finally {
    await context.close();
  }
}

await writeFile(path.join(OUT, "report.json"), JSON.stringify(report, null, 2));
for (const r of report) {
  console.log(
    `${r.run.padEnd(16)} ${r.path.padEnd(28)} stage=${r.mode.padEnd(6)} overflowX=${r.overflowX} issues=${r.issues.length}  h1="${r.title}"`,
  );
  r.issues.forEach((issue) => console.log(`  ${issue}`));
}
console.log(`screenshots: ${SHOTS}`);
