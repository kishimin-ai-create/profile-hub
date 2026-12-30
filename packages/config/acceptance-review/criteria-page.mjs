import { criteriaSection } from "../limits/issue-criteria.mjs";

const keywords = /^\s*(前提|もし|ならば|かつ|しかし|ただし|但し|Given|When|Then|And|But)\s*(.+)$/;
const scenarioLine =
  /^\s*(?:シナリオ(?:アウトライン|テンプレート|テンプレ)?|Scenario(?: Outline| Template)?):\s*(.+)$/;
const cells = (line) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => cell.trim());

const scenariosIn = (section) => {
  const scenarios = [];
  // Steps before the first scenario are the background, which holds for all of them.
  const background = [];
  for (const line of section.split("\n")) {
    const name = scenarioLine.exec(line)?.[1];
    const step = keywords.exec(line);
    if (name) {
      scenarios.push({ name, steps: [...background], examples: [] });
    } else if (step) {
      (scenarios.at(-1)?.steps ?? background).push({ keyword: step[1], text: step[2] });
    } else if (/^\s*\|/.test(line)) {
      scenarios.at(-1)?.examples.push(cells(line));
    }
  }
  return scenarios;
};

const checksIn = (body) => {
  const [, section = ""] =
    /^## Engineering checks *\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(body) ?? [];
  return [...section.matchAll(/^\s*[-*] \[([ xX])\] (.+)$/gm)].map(([, mark, text]) => ({
    text,
    done: mark !== " ",
  }));
};

export const parseCriteria = (body) => {
  const text = (body ?? "").replaceAll("\r", "");
  return { scenarios: scenariosIn(criteriaSection(text)), checks: checksIn(text) };
};

export const japaneseTitle = ({ title, body }) =>
  /<!-- *title-ja: *(.+?) *-->/.exec(body ?? "")?.[1] ??
  /^\s*(?:機能|フィーチャ): *(.+?)\s*$/m.exec(criteriaSection(body))?.[1] ??
  title;

const escape = (text) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const inline = (text) => escape(text).replace(/`([^`]+)`/g, "<code>$1</code>");

const groupNames = {
  Foundation: "土台",
  API: "API",
  "admin-web": "管理サイト",
  "public-web": "公開サイト",
  Infrastructure: "公開環境",
  Design: "デザイン",
  v2: "v2（あとで作るもの）",
};
const epicNumber = 1;

/** The epic lists its issues under headings. An issue it does not name comes last. */
const groupsOf = (issues) => {
  const epic = (issues.find(({ number }) => number === epicNumber)?.body ?? "").replaceAll(
    "\r",
    "",
  );
  const groups = epic
    .split(/^### /m)
    .slice(1)
    .map((part) => ({
      name: groupNames[part.split("\n")[0].trim()],
      numbers: [...part.matchAll(/^- \[[ xX]\] #(\d+)/gm)].map(([, number]) => Number(number)),
    }))
    .filter(({ name, numbers }) => name !== undefined && numbers.length > 0);
  const named = groups.flatMap(({ numbers }) => numbers);
  const others = issues.map(({ number }) => number).filter((number) => !named.includes(number));
  return [...groups, { name: "そのほか", numbers: others }];
};

const examplesTable = ([head, ...rows]) => {
  const row = (tag) => (line) =>
    `<tr>${line.map((cell) => `<${tag}>${inline(cell)}</${tag}>`).join("")}</tr>`;
  return `<table><thead>${row("th")(head)}</thead><tbody>${rows.map(row("td")).join("")}</tbody></table>`;
};

// 「かつ」 after a result is a result too.
const isResult = (steps, index) =>
  steps
    .slice(0, index + 1)
    .findLast(({ keyword }) => /^(前提|もし|ならば|Given|When|Then)$/.test(keyword))
    ?.keyword.match(/^(ならば|Then)$/) != null;

const scenarioBlock = ({ name, steps, examples }) => {
  const rows = steps.map(
    ({ keyword, text }, index) =>
      `<div class="${isResult(steps, index) ? "then" : ""}"><dt>${keyword}</dt><dd>${inline(text)}</dd></div>`,
  );
  return `<li><h4>${inline(name)}</h4><dl>${rows.join("")}</dl>${examples.length > 1 ? examplesTable(examples) : ""}</li>`;
};

const issueBlock = (issue) => {
  const { scenarios, checks } = parseCriteria(issue.body);
  const state = issue.state === "closed" ? "<b>完了</b>" : "";
  return `<article id="issue-${issue.number}">
<h3>${inline(japaneseTitle(issue))} ${state}</h3>
<p><a href="${escape(issue.html_url)}">Issue #${issue.number} を開く</a></p>
${scenarios.length > 0 ? `<ol>${scenarios.map(scenarioBlock).join("")}</ol>` : ""}
${checks.length > 0 ? `<details${scenarios.length === 0 ? " open" : ""}><summary>開発で確かめること（${checks.length}）</summary><ul>${checks.map(({ text, done }) => `<li class="${done ? "done" : ""}">${inline(text)}</li>`).join("")}</ul></details>` : ""}
</article>`;
};

const style = `
:root{color-scheme:light dark;--bg:light-dark(#fff,#10151c);--ink:light-dark(#17202b,#e8edf3);--soft:light-dark(#566374,#a3b0bf);--line:light-dark(#d5dce4,#2d3947);--main:light-dark(#0b4f8a,#8cc4f5);--field:light-dark(#0b4f8a,#0c3355);--then:light-dark(#fff0c9,#4a3a10)}
*{box-sizing:border-box;min-width:0}
html{scroll-padding-top:16px}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.75 "Hiragino Sans","Noto Sans JP","Yu Gothic UI",Meiryo,sans-serif;overflow-wrap:anywhere}
a{color:var(--main)}
header{background:var(--field);color:#fff;padding:32px max(4vw,16px)}
h1{font-size:clamp(28px,4vw,40px);line-height:1.25;margin:0 0 8px}
header p{margin:0 0 20px;max-width:44em}
input{font:inherit;width:min(100%,460px);height:46px;padding:0 14px;border:0;border-radius:6px;background:var(--bg);color:var(--ink)}
input:focus-visible,a:focus-visible,summary:focus-visible{outline:3px solid #f2b632;outline-offset:2px}
.page{display:grid;grid-template-columns:minmax(0,270px) minmax(0,1fr);gap:48px;max-width:1240px;margin:auto;padding:28px max(4vw,16px) 80px}
nav{position:sticky;top:16px;align-self:start;max-height:calc(100vh - 32px);overflow-y:auto;font-size:14px;line-height:1.5}
nav h2{font-size:14px;margin:16px 0 4px;color:var(--soft)}
nav a{display:block;padding:5px 0;text-decoration:none}
nav a:hover{text-decoration:underline}
main>section>h2{font-size:26px;margin:0 0 8px;padding-bottom:8px;border-bottom:3px solid var(--main)}
main>section{margin-bottom:56px}
article{padding:24px 0;border-bottom:1px solid var(--line)}
h3{font-size:21px;line-height:1.45;margin:0}
h3 b{font-size:13px;background:var(--then);padding:3px 8px;border-radius:4px;vertical-align:3px}
article>p{margin:2px 0 16px;font-size:14px}
ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,360px),1fr));gap:28px 36px}
h4{font-size:17px;line-height:1.5;margin:0 0 8px}
dl{margin:0;font-size:15px;line-height:1.65}
dl div{display:grid;grid-template-columns:4em minmax(0,1fr);padding:3px 6px;border-radius:4px}
dl .then{background:var(--then)}
dt{color:var(--soft)}
dd{margin:0}
table{border-collapse:collapse;margin:10px 6px 0;font-size:14px}
th,td{text-align:left;padding:3px 12px 3px 0;border-bottom:1px solid var(--line);font-weight:400}
th{color:var(--soft)}
details{margin-top:20px}
summary{cursor:pointer;color:var(--soft);padding:6px 0}
details ul{margin:4px 0 0;padding-left:1.4em}
.done{color:var(--soft);text-decoration:line-through}
code{font:0.92em ui-monospace,Consolas,monospace}
[hidden]{display:none!important}
@media(max-width:860px){.page{grid-template-columns:minmax(0,1fr);gap:16px}nav{position:static;max-height:240px;border-bottom:1px solid var(--line);padding-bottom:12px}}
`;

const script = `
const field=document.getElementById("search"),none=document.getElementById("none");
field.addEventListener("input",()=>{
  const words=field.value.toLowerCase().split(/\\s+/).filter(Boolean);
  let shown=0;
  for(const article of document.querySelectorAll("article")){
    const text=article.textContent.toLowerCase();
    article.hidden=!words.every((word)=>text.includes(word));
    shown+=article.hidden?0:1;
    document.querySelector('nav a[href="#'+article.id+'"]').hidden=article.hidden;
  }
  for(const section of document.querySelectorAll("main>section"))section.hidden=!section.querySelector("article:not([hidden])");
  none.hidden=shown>0;
});
`;

/** One page with the criteria of every issue. It loads nothing, so it also opens as a file. */
export const criteriaPage = (issues) => {
  const shown = issues.filter(({ body }) => {
    const { scenarios, checks } = parseCriteria(body);
    return scenarios.length + checks.length > 0;
  });
  const groups = groupsOf(issues)
    .map(({ name, numbers }) => ({
      name,
      members: numbers.flatMap((number) => shown.filter((issue) => issue.number === number)),
    }))
    .filter(({ members }) => members.length > 0);
  const count = shown.reduce((sum, { body }) => sum + parseCriteria(body).scenarios.length, 0);
  const index = groups.map(
    ({ name, members }) =>
      `<h2>${name}</h2>${members.map((issue) => `<a href="#issue-${issue.number}">${inline(japaneseTitle(issue))}</a>`).join("")}`,
  );
  const sections = groups.map(
    ({ name, members }) => `<section><h2>${name}</h2>${members.map(issueBlock).join("")}</section>`,
  );
  return `<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>profile-hub 受け入れ条件</title><style>${style}</style></head><body>
<header><h1>profile-hub 受け入れ条件</h1><p>できあがったときに、どう動けばよいかの一覧です。全部で ${count} 件の場面があります。おかしい所があれば、その Issue にコメントしてください。</p><input id="search" type="search" placeholder="言葉で絞り込む（例: ログイン）" aria-label="言葉で絞り込む"></header>
<div class="page"><nav aria-label="目次">${index.join("")}</nav><main>${sections.join("")}<p id="none" hidden>当てはまるものがありません。</p></main></div>
<script>${script}</script></body></html>
`;
};
