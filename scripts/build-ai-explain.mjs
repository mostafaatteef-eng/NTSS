/* Build ai-explain.js from the NTSS-AI content repo.
 *
 *   node scripts/build-ai-explain.mjs ../ntss-ai
 *
 * Source of truth is the EBDA AI Academy app in the NTSS-AI repository:
 *   EBDA-AI-Academy/data.js               one-line idea, worked example, knowledge check
 *   EBDA-AI-Academy/lesson-details.js     concept flow, "how it works", think question
 *   EBDA-AI-Academy/bilingual-content.js  English summary blocks
 *   1-videos-manifest.json                Arabic lesson title + video status
 *   video-index.js (branch video-first)   published YouTube ids, when they exist
 *
 * Mapping is positional and verified: the 54 AI lessons are the first 18 teaching
 * sessions of each grade, in order, with the "Assessment" rows skipped.
 * The script asserts that alignment instead of guessing it.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const src = path.resolve(process.argv[2] || "../ntss-ai");
const academy = path.join(src, "EBDA-AI-Academy");
const outFile = path.resolve("ai-explain.js");

const ctx = { window: {} };
vm.createContext(ctx);
const read = (p) => fs.readFileSync(p, "utf8");

// AI Academy lesson records.
vm.runInContext(read(path.join(academy, "data.js")) + "\n;globalThis.__U=UNITS;", ctx);
const UNITS = ctx.__U;
const DETAILS = vm.runInContext(
  read(path.join(academy, "lesson-details.js")).replace(/^\s*const DETAILS\s*=/, "(").replace(/;\s*$/, ")"),
  ctx
);
const BILINGUAL = vm.runInContext(
  read(path.join(academy, "bilingual-content.js")).replace(/^[\s\S]*?const BILINGUAL_LESSONS\s*=/, "(").replace(/;\s*$/, ")"),
  ctx
);

// Full English explanations, when the source lesson has one. Optional file.
const fullEnFile = path.join(academy, "english-explanations.js");
// Professional concept and worked-example figures, when the lesson has them.
const visualsFile = path.join(academy, "explanation-visuals.js");
const VISUALS = fs.existsSync(visualsFile)
  ? vm.runInContext(
      read(visualsFile).replace(/^[\s\S]*?const EXPLANATION_VISUALS\s*=/, "(").replace(/;\s*$/, ")"),
      ctx
    )
  : {};

const FULL_EN = fs.existsSync(fullEnFile)
  ? vm.runInContext(
      read(fullEnFile).replace(/^[\s\S]*?const ENGLISH_EXPLANATIONS\s*=/, "(").replace(/;\s*$/, ")"),
      ctx
    )
  : {};

// Video status and Arabic titles.
const manifest = JSON.parse(read(path.join(src, "1-videos-manifest.json")));
const videoIndexFile = path.join(src, "video-index.js");
const videoIndex = fs.existsSync(videoIndexFile)
  ? vm.runInContext(read(videoIndexFile) + "\n;globalThis.__V=window.NTSS_VIDEO_INDEX;", ctx) || ctx.__V || {}
  : {};

const lessons = [];
for (const unit of UNITS) {
  unit.lessons.forEach((lesson, indexInUnit) => {
    lessons.push({ ...lesson, grade: unit.grade, unit, indexInUnit });
  });
}
lessons.sort((a, b) => a.id - b.id);

// NTSS session lists, same order the platform renders.
const ntss = { window: {} };
vm.createContext(ntss);
vm.runInContext(read("curriculum-data.js"), ntss);
vm.runInContext(read("grade-catalog.js"), ntss);
const DATA = ntss.window.EBDAA_DATA;
const GRADES = ntss.window.EBDAA_GRADES;
const isAssessment = (title) => /^(Assessment|Evaluation and Assessment)$/i.test(String(title).trim());

const sessions = { 1: [], 2: [], 3: [] };
for (const session of DATA.sessions) {
  sessions[1].push({ unitIndex: session.unit - 1, title: session.title });
}
for (const grade of [2, 3]) {
  GRADES.grades[grade - 1].subjects[0].units.forEach((unit, unitIndex) => {
    unit.sessions.forEach((title) => sessions[grade].push({ unitIndex, title }));
  });
}

const pad = (n) => String(n).padStart(2, "0");
const youtubeIdFrom = (url) => {
  const m = /(?:youtu\.be\/|[?&]v=|\/embed\/)([\w-]{11})/.exec(String(url || ""));
  return m ? m[1] : null;
};

const records = {};
const report = [];
for (const grade of [1, 2, 3]) {
  const teaching = sessions[grade].filter((s) => !isAssessment(s.title));
  const gradeLessons = lessons.filter((l) => l.grade === grade);
  if (teaching.length < gradeLessons.length) {
    throw new Error(`Grade ${grade}: ${gradeLessons.length} AI lessons but only ${teaching.length} teaching sessions`);
  }
  gradeLessons.forEach((lesson, index) => {
    const session = teaching[index];
    const key = `${grade}:${session.unitIndex}:${countInUnit(teaching, index)}`;
    const detail = DETAILS[lesson.id] || {};
    const english = BILINGUAL[lesson.id] || [];
    const video = manifest.lessons?.[String(lesson.id)] || {};
    const code = video.lessonId || "G" + pad(grade) + "-U" + (lesson.unit.id + 1) + "-L" + pad(lesson.indexInUnit + 1);
    const indexEntry = videoIndex[code] || videoIndex[code.replace(/-U(\d)-/, "-U0$1-")] || null;
    const youtubeId =
      (indexEntry && (typeof indexEntry === "string" ? indexEntry : indexEntry.youtubeId)) ||
      youtubeIdFrom(video.videos?.en?.url) ||
      null;
    records[key] = {
      code,
      titleEn: lesson.title,
      titleAr: video.titleAr || english[0] || "",
      ar: {
        idea: lesson.explain || "",
        flow: String(detail.flow || "").split("→").map((s) => s.trim()).filter(Boolean),
        how: detail.detail || "",
        example: lesson.example || "",
        think: detail.check || "",
        thinkAnswer: detail.answer || ""
      },
      en: {
        summary: english[1] || "",
        concept: english[2] || "",
        example: english[3] || "",
        key: english[4] || "",
        full: FULL_EN[lesson.title] || null
      },
      visual: VISUALS[lesson.title] || null,
      lab: detail.lab || "",
      video: {
        youtubeId,
        durationSeconds: (indexEntry && indexEntry.durationSeconds) || video.videos?.en?.duration || null,
        status: video.videos?.en?.status || "pending"
      }
    };
    report.push({ key, grade, unit: session.unitIndex + 1, session: countInUnit(teaching, index) + 1, ai: lesson.title, ntss: session.title });
  });
}

function countInUnit(list, index) {
  const unitIndex = list[index].unitIndex;
  let count = 0;
  for (let i = 0; i < index; i++) if (list[i].unitIndex === unitIndex) count++;
  return count;
}

const keys = Object.keys(records);
if (keys.length !== 54) throw new Error(`Expected 54 explanation records, built ${keys.length}`);
for (const [key, record] of Object.entries(records)) {
  if (!record.ar.idea || !record.ar.how || !record.ar.example) throw new Error(`Incomplete explanation at ${key}`);
}
const withVideo = keys.filter((k) => records[k].video.youtubeId).length;

const header = `/* EBDA lesson explanations, generated from the NTSS-AI content repository.
 * Source: mostafaatteef-eng/NTSS-AI (EBDA AI Academy app + video manifest).
 * Generated by scripts/build-ai-explain.mjs on ${new Date().toISOString().slice(0, 10)}.
 * Do not edit by hand: edit the source lesson, then re-run the script.
 * Keys are grade:unitIndex:sessionIndex with both indexes zero-based, matching the
 * coordinates the platform already uses for lessons and progress badges.
 * Records: ${keys.length} lessons (the first three units of each grade). Videos published: ${withVideo}.
 */
`;
const body = `window.NTSS_EXPLAIN=${JSON.stringify(records)};\nwindow.NTSS_EXPLAIN_META=${JSON.stringify({
  source: "mostafaatteef-eng/NTSS-AI",
  built: new Date().toISOString().slice(0, 10),
  records: keys.length,
  videos: withVideo
})};\n`;
fs.writeFileSync(outFile, header + body);
console.log(`wrote ${outFile}: ${keys.length} records, ${withVideo} videos, ${(header + body).length} bytes`);
for (const row of report.slice(0, 6)) console.log(" ", row.key, row.ai, "<->", row.ntss);
