/**
 * make-video.mjs <report.json> <output directory> [<feature> ...]
 *
 * Shows the browsers of each scenario next to its steps, one scenario after another.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { chapters, scenesOf, wrap } from "./scenes.mjs";

const [, , reportFile, output, ...features] = process.argv;
const holdSeconds = 1.5;
const scenes = scenesOf(JSON.parse(readFileSync(reportFile, "utf8")), features);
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

const places = ["960:0", "0:540", "960:540"];

const durations = scenes.map(({ title, steps, passed, clips }, index) => {
  const duration = Math.max(...clips.map(({ path }) => durationOf(path))) + holdSeconds;
  const result = passed ? "成功" : "失敗";
  writeFileSync(join(output, `title-${index}`), wrap(`${title}（${result}）`, 48));
  writeFileSync(join(output, `steps-${index}`), steps.map((step) => wrap(step, 54)).join("\n"));
  clips.forEach(({ browser }, clip) => writeFileSync(join(output, `name-${clip}`), browser));

  const canvas = [
    `color=c=0x111827:s=1920x1080:r=25:d=${duration}`,
    text(`title-${index}`, "fontsize=34:fontcolor=white:x=40:y=40:line_spacing=10"),
    text(`steps-${index}`, "fontsize=30:fontcolor=0xd1d5db:x=40:y=170:line_spacing=14"),
  ].join(",");
  const panels = clips.map(
    (_, clip) =>
      `[${clip}:v]fps=25,scale=960:540:force_original_aspect_ratio=decrease,pad=960:540:(ow-iw)/2:(oh-ih)/2,setsar=1,` +
      `tpad=stop_mode=clone:stop=-1,` +
      `${text(`name-${clip}`, "fontsize=26:fontcolor=white:box=1:boxcolor=0x111827@0.8:boxborderw=8:x=16:y=h-th-16")}[p${clip}]`,
  );
  const overlays = clips.map(
    (_, clip) =>
      `[${clip === 0 ? "canvas" : `o${clip - 1}`}][p${clip}]overlay=${places[clip]}[o${clip}]`,
  );
  ffmpeg(
    ...clips.flatMap(({ path }) => ["-i", resolve(path)]),
    "-filter_complex",
    [`${canvas}[canvas]`, ...panels, ...overlays].join(";"),
    "-map",
    `[o${clips.length - 1}]`,
    "-t",
    String(duration),
    ...["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "28", `scene-${index}.mp4`],
  );
  return duration;
});

writeFileSync(
  join(output, "scenes"),
  scenes.map((_, index) => `file scene-${index}.mp4`).join("\n"),
);
ffmpeg("-f", "concat", "-i", "scenes", "-c", "copy", "-movflags", "+faststart", "acceptance.mp4");
writeFileSync(join(output, "scenes.json"), JSON.stringify(scenes));
writeFileSync(join(output, "chapters.txt"), chapters(scenes, durations));
