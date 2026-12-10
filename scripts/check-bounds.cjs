/* Bounds check for every diagram.
 *
 * Rule: inside the SVG, every text element and every content shape must sit
 * inside the viewBox with a 4-unit margin (x >= 4, x + width <= viewBoxWidth - 4).
 * A page can scrollWidth-clean while a label is still clipped by the drawing
 * itself, so this is measured on the drawing, in a real browser, not guessed.
 *
 * Usage: node scripts/check-bounds.cjs [--json]
 */
const fs = require("node:fs");
const path = require("node:path");
let puppeteer;
try { puppeteer = require("puppeteer-core"); }
catch (e) { puppeteer = require(process.env.PUPPETEER_PATH || "/tmp/perf/node_modules/puppeteer-core"); }

const MARGIN = 4;
const argv = process.argv.slice(2);
const baseIdx = argv.indexOf("--base");
const BASE = baseIdx >= 0 ? argv[baseIdx + 1] : null;
const LANG = (argv.indexOf("--lang") >= 0 && argv[argv.indexOf("--lang") + 1]) || "ar";
const WIDTH = Number((argv.indexOf("--width") >= 0 && argv[argv.indexOf("--width") + 1]) || 320);
const json = argv.includes("--json");
const dir = path.join(__dirname, "..", "assets", "diagrams");
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".svg")).sort();


/* ---------- live mode: measure inside the real lesson page ---------- */
async function liveCheck(browser) {
  const page = await browser.newPage();
  await page.setViewport({ width: WIDTH, height: 1200, deviceScaleFactor: 1 });
  await page.goto(`${BASE}/visual-lessons/visual-lessons.html?lang=${LANG}`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  const ids = [...new Set(files.map((f) => f.replace(/[.]mobile[.]svg$/, "").replace(/[.]svg$/, "")))];
  const out = [];
  for (const id of ids) {
    const r = await page.evaluate(async (id, margin) => {
      const host = document.createElement("div");
      host.style.cssText = "width:262px;position:fixed;left:-9999px;top:0";
      document.body.appendChild(host);
      const narrow = window.matchMedia("(max-width: 720px)").matches;
      let res = narrow ? await fetch("../assets/diagrams/" + id + ".mobile.svg") : null;
      const usedMobile = !!(res && res.ok);
      if (!usedMobile) res = await fetch("../assets/diagrams/" + id + ".svg");
      const text = await res.text();
      host.innerHTML = text;
      const svg = host.querySelector("svg");
      svg.removeAttribute("width"); svg.removeAttribute("height");
      svg.classList.add("vl-figure");
      await document.fonts.ready;
      /* A cropped viewBox starts at vb.x/vb.y, not at 0, so the visible
         rectangle is [vb.x, vb.x+W] x [vb.y, vb.y+H]. Reading it as 0-based
         reported every figure with a cropped canvas as clipped. */
      const vb = svg.viewBox.baseVal, X0 = vb.x || 0, Y0 = vb.y || 0, W = vb.width, H = vb.height;
      const hidden = (el) => { const st = getComputedStyle(el); return st.display === "none" || st.visibility === "hidden" || st.opacity === "0"; };
      const inDefs = (el) => !!el.closest("defs,marker,clipPath,symbol,pattern,mask");
      const bad = [];
      const consider = (el, kind) => {
        if (hidden(el) || inDefs(el)) return;
        let b; try { b = el.getBBox(); } catch (e) { return; }
        if (!b || (b.width === 0 && b.height === 0)) return;
        if (kind === "shape" && b.width >= W * 0.95 && b.height >= H * 0.95) return;
        const over = Math.max(X0 + margin - b.x, b.x + b.width - (X0 + W - margin), Y0 + margin - b.y, b.y + b.height - (Y0 + H - margin));
        if (over > 0.5) bad.push({ kind, label: (el.textContent || el.tagName).trim().slice(0, 24), over: +over.toFixed(1) });
      };
      for (const t of svg.querySelectorAll("text")) consider(t, "text");
      for (const s of svg.querySelectorAll("rect,circle,ellipse,path,polyline,polygon,line")) consider(s, "shape");
      const sizes = [...svg.querySelectorAll("text")].filter((t) => !hidden(t)).map((t) => parseFloat(getComputedStyle(t).fontSize));
      const scale = svg.getBoundingClientRect().width / vb.width;
      host.remove();
      return { usedMobile, W, H, bad, minFont: sizes.length ? +Math.min(...sizes).toFixed(1) : 0, minPx: sizes.length ? +(Math.min(...sizes) * scale).toFixed(1) : 0, scale: +scale.toFixed(3) };
    }, id, MARGIN);
    out.push({ id, ...r });
  }
  await page.close();
  return out;
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
    headless: "new",
  });
  const page = await browser.newPage();
  await page.setContent("<!doctype html><html><body style='margin:0'><div id='h'></div></body></html>");

  if (BASE) {
    const live = await liveCheck(browser);
    await browser.close();
    const bad = live.filter((r) => r.bad.length > 0);
    if (json) { console.log(JSON.stringify({ mode: "live", lang: LANG, width: WIDTH, figures: live.length, detail: live }, null, 2)); }
    else {
      for (const r of live) {
        console.log(`${r.id}${r.usedMobile ? ".mobile" : ""}\tviewBox=${r.W}x${r.H}\ttext/out=${r.bad.filter((b) => b.kind === "text").length}\tshape/out=${r.bad.filter((b) => b.kind === "shape").length}\tminFont=${r.minFont}u\tminPx=${r.minPx}px\tscale=${r.scale}`);
        for (const b of r.bad) console.log(`   ${b.kind} "${b.label}" over=${b.over}`);
      }
      const t = live.reduce((a, r) => a + r.bad.filter((b) => b.kind === "text").length, 0);
      const sh = live.reduce((a, r) => a + r.bad.filter((b) => b.kind === "shape").length, 0);
      console.log(`live lang=${LANG} width=${WIDTH} figures=${live.length} outOfBoundsText=${t} outOfBoundsShapes=${sh}`);
    }
    process.exit(bad.length ? 1 : 0);
  }

  const rows = [];
  for (const f of files) {
    const text = fs.readFileSync(path.join(dir, f), "utf8");
    const res = await page.evaluate((svgText, margin) => {
      const host = document.getElementById("h");
      host.innerHTML = svgText;
      const svg = host.querySelector("svg");
      if (!svg) return { error: "no svg" };
      const vb = svg.viewBox.baseVal;
      const X0 = vb.x || 0, Y0 = vb.y || 0;
      const W = vb.width, H = vb.height;
      const out = [];
      const consider = (el, kind) => {
        let b;
        try { b = el.getBBox(); } catch (e) { return; }
        if (!b || (b.width === 0 && b.height === 0)) return;
        if (kind === "shape" && b.width >= W * 0.95 && b.height >= H * 0.95) return; /* background plate */
        const left = b.x, right = b.x + b.width, top = b.y, bottom = b.y + b.height;
        const over = Math.max(X0 + margin - left, right - (X0 + W - margin), Y0 + margin - top, bottom - (Y0 + H - margin));
        if (over > 0.5) {
          out.push({
            kind,
            label: (el.textContent || el.tagName).trim().slice(0, 28),
            left: +left.toFixed(1),
            right: +right.toFixed(1),
            top: +top.toFixed(1),
            bottom: +bottom.toFixed(1),
            over: +over.toFixed(1),
          });
        }
      };
      const inDefs = (el) => !!el.closest("defs,marker,clipPath,symbol,pattern,mask");
      for (const t of svg.querySelectorAll("text")) { if (!inDefs(t)) consider(t, "text"); }
      for (const s of svg.querySelectorAll("rect,circle,ellipse,path,polyline,polygon,line")) { if (!inDefs(s)) consider(s, "shape"); }
      return { W, H, out };
    }, text, MARGIN);
    rows.push({ file: f, ...res });
    await page.evaluate(() => { document.getElementById("h").innerHTML = ""; });
  }
  await browser.close();

  let totalText = 0, totalShape = 0, worst = [], all = [];
  for (const r of rows) {
    const t = (r.out || []).filter((o) => o.kind === "text").length;
    const s = (r.out || []).filter((o) => o.kind === "shape").length;
    totalText += t;
    totalShape += s;
    all.push({ file: r.file, text: t, shape: s });
    if (t + s > 0) worst.push({ file: r.file, text: t, shape: s, sample: (r.out || []).slice(0, 3) });
  }
  if (json) {
    console.log(JSON.stringify({ figures: rows.length, outOfBoundsText: totalText, outOfBoundsShapes: totalShape, detail: rows }, null, 2));
  } else {
    for (const a of all) console.log(`${a.file}\ttext=${a.text}\tshape=${a.shape}`);
    for (const w of worst) {
      console.log(`${w.file}: text ${w.text}, shape ${w.shape}`);
      for (const s of w.sample) console.log(`   ${s.kind} "${s.label}" left=${s.left} right=${s.right} over=${s.over}`);
    }
    console.log(`figures=${rows.length} outOfBoundsText=${totalText} outOfBoundsShapes=${totalShape}`);
  }
  process.exit(totalText + totalShape > 0 ? 1 : 0);
})();
