import { checksIn, parseCriteria } from "../limits/gherkin.mjs";

export { parseCriteria };

// The repository is public, so what a stranger writes must not appear as the owner's criteria.
// Actions sees a member whose membership is private as a contributor.
const trusted = ["OWNER", "MEMBER", "COLLABORATOR", "CONTRIBUTOR"];

export const trustedIssues = (issues, translations) =>
  issues.filter(
    ({ number, pull_request: pullRequest, author_association: association }) =>
      !pullRequest && (trusted.includes(association) || translations.has(number)),
  );

export const titleOf = (text) => /^# (.+)$/m.exec(text)?.[1];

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
const isResult = (steps, index) => {
  const last = steps
    .slice(0, index + 1)
    .findLast(({ keyword }) => /^(前提|もし|ならば|Given|When|Then)$/.test(keyword));
  return ["ならば", "Then"].includes(last?.keyword);
};

const testBlock = ({ name, steps, examples, issue }, index) => {
  const rows = steps.map(
    ({ keyword, text }, step) =>
      `<div class="${isResult(steps, step) ? "then" : ""}"><dt>${keyword}</dt><dd>${inline(text)}</dd></div>`,
  );
  return `<article id="test-${index + 1}">
<h3>${inline(name)}</h3>
<p>確かめる作業: <a href="#issue-${issue.number}">${inline(issue.title)}</a></p>
<dl>${rows.join("")}</dl>${examples.length > 1 ? examplesTable(examples) : ""}
</article>`;
};

// The page also shows an issue that someone is still writing, and must not wait for it.
const readCriteria = (text) => {
  try {
    return { ...parseCriteria(text), isUnreadable: false };
  } catch {
    return { scenarios: [], checks: checksIn(text.replaceAll("\r", "")), isUnreadable: true };
  }
};

const unreadable = "<p>受け入れ条件を読み取れません。Issue の書き方を直す必要があります。</p>";
const untranslated = "<p>日本語訳がまだありません。</p>";

const issueBlock = (issue, tests) => {
  const { checks, isUnreadable } = issue.criteria;
  const state = issue.state === "closed" ? "<b>完了</b>" : "";
  const links = tests.flatMap((test, index) =>
    test.issue.number === issue.number
      ? [`<p>受け入れテスト: <a href="#test-${index + 1}">${inline(test.name)}</a></p>`]
      : [],
  );
  return `<article id="issue-${issue.number}">
<h3>${inline(issue.title)} ${state}</h3>
<p><a href="${escape(issue.html_url)}">Issue #${issue.number} を開く（英語）</a></p>
${issue.isTranslated ? "" : untranslated}
${isUnreadable ? unreadable : ""}
${links.join("")}
${checks.length > 0 ? `<details><summary>開発で確かめること（${checks.length}）</summary><ul>${checks.map(({ text, done }) => `<li class="${done ? "done" : ""}">${inline(text)}</li>`).join("")}</ul></details>` : ""}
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
.lead{margin:64px 0 32px;font-size:20px;font-weight:700}
article{padding:24px 0;border-bottom:1px solid var(--line)}
h3{font-size:21px;line-height:1.45;margin:0}
h3 b{font-size:13px;background:var(--then);padding:3px 8px;border-radius:4px;vertical-align:3px}
article>p{margin:2px 0 16px;font-size:14px}
dl{margin:0;line-height:1.65}
dl div{display:grid;grid-template-columns:4em minmax(0,1fr);padding:3px 6px;border-radius:4px}
dl .then{background:var(--then)}
dt{color:var(--soft)}
dd{margin:0}
table{border-collapse:collapse;margin:10px 6px 0;font-size:14px}
th,td{text-align:left;padding:3px 12px 3px 0;border-bottom:1px solid var(--line);font-weight:400}
th{color:var(--soft)}
details{margin-top:8px}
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
  for(const list of document.querySelectorAll("details"))list.open=words.length>0;
  document.querySelector(".lead").hidden=!document.querySelector('article[id^="issue-"]:not([hidden])');
  for(const section of document.querySelectorAll("main>section"))section.hidden=!section.querySelector("article:not([hidden])");
  none.hidden=shown>0;
});
// A link may lead to something the search has hidden.
document.addEventListener("click",({target})=>{
  const link=target.closest('a[href^="#"]');
  if(link&&document.getElementById(link.hash.slice(1)).hidden){
    field.value="";
    field.dispatchEvent(new Event("input"));
  }
});
`;

/** One page with the criteria of every issue. It loads nothing, so it also opens as a file. */
export const criteriaPage = (issues, translations) => {
  const shown = issues
    .map((issue) => {
      const translation = translations.get(issue.number);
      return {
        ...issue,
        criteria: readCriteria(translation ?? issue.body ?? ""),
        title: titleOf(translation ?? "") ?? issue.title,
        isTranslated: translation !== undefined,
      };
    })
    .filter(
      ({ criteria: { scenarios, checks, isUnreadable } }) =>
        isUnreadable || scenarios.length + checks.length > 0,
    );
  const groups = groupsOf(issues)
    .map(({ name, numbers }) => ({
      name,
      members: numbers.flatMap((number) => shown.filter((issue) => issue.number === number)),
    }))
    .filter(({ members }) => members.length > 0);
  const tests = groups.flatMap(({ members }) =>
    members.flatMap((issue) =>
      issue.criteria.scenarios.map((scenario) => ({ ...scenario, issue })),
    ),
  );
  const testIndex = tests.map(
    ({ name }, position) => `<a href="#test-${position + 1}">${inline(name)}</a>`,
  );
  const index = groups.map(
    ({ name, members }) =>
      `<h2>${name}</h2>${members.map((issue) => `<a href="#issue-${issue.number}">${inline(issue.title)}</a>`).join("")}`,
  );
  const sections = groups.map(
    ({ name, members }) =>
      `<section><h2>${name}</h2>${members.map((issue) => issueBlock(issue, tests)).join("")}</section>`,
  );
  return `<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>profile-hub 受け入れ条件</title><style>${style}</style></head><body>
<header><h1>profile-hub 受け入れ条件</h1><p>できあがったときに、どう動けばよいかの一覧です。受け入れテストは全部で ${tests.length} 本あります。おかしい所があれば、Claude に日本語で伝えてください。</p><input id="search" type="search" placeholder="言葉で絞り込む（例: ログイン）" aria-label="言葉で絞り込む"></header>
<div class="page"><nav aria-label="目次"><h2>受け入れテスト</h2>${testIndex.join("")}${index.join("")}</nav><main><section><h2>受け入れテスト</h2>${tests.map(testBlock).join("")}</section><p class="lead">作業ごとに、開発で確かめること</p>${sections.join("")}<p id="none" hidden>当てはまるものがありません。</p></main></div>
<script>${script}</script></body></html>
`;
};
