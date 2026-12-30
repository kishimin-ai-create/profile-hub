/**
 * make-video.mjs <report.json> <output directory> [<feature> ...]
 *
 * Shows the browsers of each scenario next to its steps, one scenario after another.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { captionArea, placeOf } from "./layout.mjs";
import { chapters, inJapanese, scenesOf, wrap } from "./scenes.mjs";
import { readTranslations, translatedScenarios } from "./translations.mjs";
import { introduction } from "./video-words.mjs";

const [, , reportFile, output, ...features] = process.argv;
const holdSeconds = 1.5;
const introductionSeconds = 5;
const encoding = ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "28"];
const translated = translatedScenarios(readTranslations());
const scenes = scenesOf(JSON.parse(readFileSync(reportFile, "utf8")), features).map((scene) =>
  inJapanese(scene, translated),
);
mkdirSync(output, { recursive: true });
// ffmpeg reads every file by a plain name from here, which avoids escaping paths in filters.
copyFileSync(process.env.FONT_FILE, join(output, "font"));

const ffmpeg = (...args) =>
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...args], { cwd: output, stdio: "inherit" });
const durationOf = (file) =>
  Number(
    execFileSync(
      "ffprobe",
      ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file],
      { encoding: "utf8" },
    ),
  );
const text = (file, options) => `drawtext=fontfile=font:textfile=${file}:${options}`;
// The ffmpeg of Ubuntu draws a box for every line break, so each line is drawn by itself.
const paragraph = (name, lines, { top, height, style }) =>
  lines.map((line, index) => {
    writeFileSync(join(output, `${name}-${index}`), line);
    return text(`${name}-${index}`, `${style}:x=40:y=${top + index * height}`);
  });

const [product, ...about] = introduction(scenes);
ffmpeg(
  "-f",
  "lavfi",
  "-i",
  [
    `color=c=0x0b4f8a:s=1920x1080:r=25:d=${introductionSeconds}`,
    ...paragraph("product", [product], {
      top: 250,
      height: 0,
      style: "fontsize=46:fontcolor=0xcfe6fb",
    }),
    ...paragraph(
      "about",
      about.slice(0, -1).flatMap((line) => wrap(line, 44).split("\n")),
      {
        top: 380,
        height: 110,
        style: "fontsize=80:fontcolor=white",
      },
    ),
    ...paragraph("how", wrap(about.at(-1), 90).split("\n"), {
      top: 860,
      height: 60,
      style: "fontsize=38:fontcolor=0xcfe6fb",
    }),
  ].join(","),
  ...encoding,
  "introduction.mp4",
);

const durations = scenes.map(({ title, steps, passed, clips }, index) => {
  const duration = Math.max(...clips.map(({ path }) => durationOf(path))) + holdSeconds;
  const result = passed ? "成功" : "失敗";
  const heading = wrap(`${title}（${result}）`, 70).split("\n");
  const body = steps.flatMap((step) => wrap(step, 78).split("\n"));
  const top = 40 + heading.length * 50;
  // Many steps are drawn smaller, because a browser starts below the captions.
  const height = Math.min(46, Math.floor((captionArea.height - top - 10) / body.length));
  clips.forEach(({ browser }, clip) => writeFileSync(join(output, `name-${clip}`), browser));

  const canvas = [
    `color=c=0x111827:s=1920x1080:r=25:d=${duration}`,
    ...paragraph(`title-${index}`, heading, {
      top: 30,
      height: 50,
      style: "fontsize=34:fontcolor=white",
    }),
    ...paragraph(`steps-${index}`, body, {
      top,
      height,
      style: `fontsize=${Math.min(30, height - 6)}:fontcolor=0xd1d5db`,
    }),
  ].join(",");
  const panels = clips.map(({ browser }, clip) => {
    const { width, height: tall } = placeOf(browser);
    const size = `${width}:${tall}`;
    const label = text(
      `name-${clip}`,
      "fontsize=22:fontcolor=white:box=1:boxcolor=0x111827@0.85:boxborderw=8:x=12:y=h-th-12",
    );
    return `[${clip}:v]fps=25,scale=${size}:force_original_aspect_ratio=decrease,pad=${size}:(ow-iw)/2:(oh-ih)/2:color=0x1f2937,setsar=1,tpad=stop_mode=clone:stop=-1,${label}[p${clip}]`;
  });
  const overlays = clips.map(({ browser }, clip) => {
    const { x, y } = placeOf(browser);
    return `[${clip === 0 ? "canvas" : `o${clip - 1}`}][p${clip}]overlay=${x}:${y}[o${clip}]`;
  });
  ffmpeg(
    ...clips.flatMap(({ path }) => ["-i", resolve(path)]),
    "-filter_complex",
    [`${canvas}[canvas]`, ...panels, ...overlays].join(";"),
    "-map",
    `[o${clips.length - 1}]`,
    "-t",
    String(duration),
    ...encoding,
    `scene-${index}.mp4`,
  );
  return duration;
});

writeFileSync(
  join(output, "scenes"),
  ["introduction", ...scenes.map((_, index) => `scene-${index}`)]
    .map((name) => `file ${name}.mp4`)
    .join("\n"),
);
ffmpeg("-f", "concat", "-i", "scenes", "-c", "copy", "-movflags", "+faststart", "acceptance.mp4");
writeFileSync(join(output, "scenes.json"), JSON.stringify(scenes));
writeFileSync(join(output, "chapters.txt"), chapters(scenes, durations, introductionSeconds));
