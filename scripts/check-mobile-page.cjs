/* What a phone actually gets: the page, at 320, in both languages.
 *
 * The file-level checks measured the SVGs themselves, so a page that fetched the
 * desktop drawing on a phone looked fine: nothing overflowed, the text was just
 * 4px tall. This drives the real lesson page and reports, per scene, which file
 * was fetched and how small the smallest rendered text is.
 *
 * Usage: node scripts/check-mobile-page.cjs [--width 320] [--lang ar,en] [--json]
 */
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
let puppeteer;
try { puppeteer = require("puppeteer-core"); }
catch (e) { puppeteer = require(process.env.PUPPETEER_PATH || "/tmp/perf/node_modules/puppeteer-core"); }

const ROOT = path.join(__dirname, "..");
const argv = process.argv.slice(2);
const flag = (n, d) => (argv.indexOf("--" + n) >= 0 ? argv[argv.indexOf("--" + n) + 1] : d);
const WIDTH = Number(flag("width", 320));
const LANGS = flag("lang", "ar,en").split(",");
const json = argv.includes("--json");
const MIN_PX = 11;

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".json": "application/json", ".png": "image/png", ".woff2": "font/woff2" };

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const rel = decodeURIComponent(req.url.split("?")[0]);
      const file = path.join(ROOT, rel);
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end("missing"); return; }
      res.writeHead(200, { "content-type": MIME[path.extname(file)] || "application/octet-stream" });
      fs.createReadStream(file).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => resolve({ srv, base: "http://127.0.0.1:" + srv.address().port }));
  });
}

(async () => {
  const { srv, base } = await serve();
  const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--disable-dev-shm-usage"], headless: "new" });
  const page = await browser.newPage();
  await page.setViewport({ width: WIDTH, height: 800, deviceScaleFactor: 1, isMobile: WIDTH < 500, hasTouch: WIDTH < 500 });

  const rows = [];
  const seen = new Map();
  let lessons = null;

  for (const lang of LANGS) {
    await page.goto(`${base}/visual-lessons/visual-lessons.html?lang=${lang}`, { waitUntil: "load" });
    lessons = await page.evaluate(() => {
      const A = window.VL_LESSONS;
      const arr = Array.isArray(A) ? A : (A && Array.isArray(A.lessons) ? A.lessons : []);
      return arr.map((l) => ({ id: l.id, key: l.key || "", scenes: l.scenes.map((s) => ({ d: s.diagram || "", sim: s.sim || "" })) }));
    });

    for (const l of lessons) {
      await page.goto(`${base}/visual-lessons/visual-lessons.html?lesson=${encodeURIComponent(l.id)}&scene=1&lang=${lang}`, { waitUntil: "load" });
      for (let i = 0; i < l.scenes.length; i++) {
        if (i > 0) {
          await page.click("#next-scene");
          await page.waitForFunction((n) => {
            const pos = document.querySelector(".vl-nav__pos");
            return pos && parseInt(pos.textContent, 10) === n;
          }, { timeout: 4000 }, i + 1);
        }
        const sc = l.scenes[i];
        if (!sc.d) continue;
        try {
          await page.waitForFunction(() => {
            const s = document.querySelector("#scene-canvas svg.diagram");
            return s && s.getAttribute("data-file");
          }, { timeout: 4000 });
        } catch (e) {
          /* A scene can carry a sim and a figure at once. The page draws the sim and
           * leaves the figure for the merged build, so there is no drawing to measure
           * here: that is a skip, not a desktop file and not a 0px label. */
          rows.push({ lang, lesson: l.id, key: l.key, scene: i + 1, diagram: sc.d, file: sc.sim ? "(sim shown)" : "(none)", minPx: 0, pageOverflow: 0, skipped: !!sc.sim, error: sc.sim ? "" : "no svg" });
          continue;
        }
        const m = await page.evaluate(() => {
          const svg = document.querySelector("#scene-canvas svg.diagram");
          const vb = svg.viewBox.baseVal;
          const box = svg.getBoundingClientRect();
          const scale = box.width / (vb.width || 1);
          const sizes = [...svg.querySelectorAll("text")]
            .filter((t) => { const st = getComputedStyle(t); return st.display !== "none" && st.visibility !== "hidden" && st.opacity !== "0"; })
            .map((t) => parseFloat(getComputedStyle(t).fontSize) * scale);
          return {
            file: svg.getAttribute("data-file"),
            minPx: sizes.length ? +Math.min(...sizes).toFixed(1) : 0,
            svgW: +box.width.toFixed(1),
            pageOverflow: document.documentElement.scrollWidth - window.innerWidth,
          };
        });
        rows.push({ lang, lesson: l.id, key: l.key, scene: i + 1, diagram: sc.d, ...m });
        seen.set(m.file, (seen.get(m.file) || 0) + 1);
      }
    }
  }

  await browser.close();
  srv.close();

  const measured = rows.filter((r) => !r.skipped);
  const skipped = rows.filter((r) => r.skipped);
  const desktop = measured.filter((r) => !/\.mobile\.svg$/.test(r.file));
  const small = measured.filter((r) => r.minPx < MIN_PX);
  const over = rows.filter((r) => r.pageOverflow > 1);

  if (json) {
    console.log(JSON.stringify({ width: WIDTH, langs: LANGS, rows, summary: { scenes: rows.length, desktop, small: small.length, overflow: over.length } }, null, 2));
  } else {
    for (const r of rows) {
      console.log(`${r.lang}\t${r.key}\t${r.lesson}\ts${r.scene}\t${r.diagram}\t${r.file}\tminPx=${r.minPx}\tsvgW=${r.svgW}\tpageOverflow=${r.pageOverflow}${r.skipped ? "  skipped: page draws the sim" : ""}`);
    }
    console.log(`files fetched: ${[...seen.entries()].map(([f, n]) => f + " x" + n).join(", ")}`);
    if (desktop.length) console.log(`FAIL desktop file on a ${WIDTH}px page: ${[...new Set(desktop.map((r) => r.lesson + " s" + r.scene + " " + r.file))].join(", ")}`);
    if (small.length) console.log(`FAIL under ${MIN_PX}px: ${small.map((r) => r.lesson + " s" + r.scene + " " + r.minPx + "px").join(", ")}`);
    if (over.length) console.log(`FAIL horizontal overflow: ${over.map((r) => r.lesson + " s" + r.scene + " +" + r.pageOverflow).join(", ")}`);
    console.log(`page lang=${LANGS.join("+")} width=${WIDTH} scenes=${rows.length} measured=${measured.length} simOnlySkipped=${skipped.length} desktopFiles=${desktop.length} underMinPx=${small.length} horizontalOverflow=${over.length}`);
  }
  process.exit(desktop.length || small.length || over.length ? 1 : 0);
})();
