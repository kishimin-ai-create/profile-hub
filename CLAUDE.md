# profile-hub

公開サイト、管理サイト、API の 3 つから成る個人サイト。構成は `README.md` にある。

## 守ること

過去のプロジェクトで、AT とコメントが増えすぎた。反省を書いただけでは次も繰り返したので、CI で止める。

| 決まり                                                               | 止める場所                      |
| -------------------------------------------------------------------- | ------------------------------- |
| 1 つの Issue の受け入れ条件は 7 個まで                               | CI（PR が閉じる Issue）         |
| AT は文書（`.md`）と設定（`.yml`・`.yaml`）を読まない                | `bun run lint:repository`       |
| テストに `if`、三項演算子、`switch`、ループ、`&&`、`\|\|` を書かない | `bun run lint:repository`       |
| コメントは続けて 5 行まで                                            | `bun run lint:repository`       |
| `acceptance/` の補助コードは、シナリオと手順の行数を超えない         | `bun run lint:repository`       |
| 受け入れ条件と新しい AT は Gherkin で書く                            | CI と `bun run lint:repository` |

上限を上げる、対象から外す、例外を足す変更は、オーナーの承認を得てから行う。

## 言葉

**Discord で見るものだけを日本語にする。**
Issue、PR、コミット、テスト（`.feature`、手順、変数）、コードのコメントは英語で書く。

- 受け入れ条件の日本語は `docs/acceptance-criteria/ja/<Issue 番号>.md`
  に書く。Discord の通知、リンク先の[受け入れ条件のページ](https://kishimin-ai-create.github.io/profile-hub/)、動画の説明は、このファイルから作る。
- 英語と日本語は 1 対 1 にする。日本語の `機能` とシナリオのすぐ上に、対応する英語の名前を
  `# en: ...` で書く。手順の数と順もそろえる。
- 日本語が足りない・余る Issue を閉じる PR は、CI が止める。

## 対応ブラウザ

Zipnami と同じ 6 つ: Google Chrome、Microsoft
Edge、Firefox、Safari（WebKit）、Android（Chrome）、iPhone（Safari）。一覧は
`packages/config/playwright/browsers.ts` だけに書き、E2E も AT もこれを使う。

## 受け入れ条件

- 受け入れ条件の正は、Issue 本文の `## Acceptance criteria`
  である。英語の Gherkin（`Given`・`When`・`Then`）で書き、シナリオ 1 つを 1 個と数える。
- 書くのは AT で確かめる振る舞いだけにする。Lint、依存の向き、文書などは `## Engineering checks`
  に分けて書く。
- Issue の受け入れ条件を書いたり直したりしたら、着手する前に日本語のファイルも同じように直す。オーナーが日本語で直しを求めたら、英語の Issue も直す。
- 日本語のファイルが `main`
  に入ると、ページが更新され、資料へのリンクが 1 通だけ Discord に届く。人が読んで確かめる。
- AI だけで書かず、着手する前にオーナーと 1 問ずつ詰める。
- 7 個を超える Issue は、着手する前に分ける。

## Acceptance Test（AT）

- AT は `acceptance/features/*.feature`
  に英語の Gherkin で置き、**利用者から見える振る舞いだけ**を確かめる。手順のコードは
  `acceptance/steps/` に置く。
- `Feature` とシナリオの名前は、Issue のものをそのまま使う。日本語訳を名前で探すためである。
- PR の AT は、Discord の
  **1 つのコメント**にまとまって届く。場面ごとの結果と、対応する 6 つのブラウザを並べて日本語の説明を付けた動画が入る。push すると同じコメントが新しくなる。人が見て確かめる。
- 動画はマージすると YouTube に**公開**される。何の動画か分かる題名・説明・表紙は、日本語のファイルから自動で付ける。画面に映るデータは、テスト用に創作したものだけにする。
- 文言、見た目、設定値、文書の中身は AT にしない。設定値は通常のテスト、文書はレビュー、見た目は VRT と Storybook で確かめる。
- 確定した AT は、実装を通すために変えない。

## コメント

コードから読み取れない理由（なぜ別の方法にしなかったか）だけを書く。Issue や ADR にあることは繰り返さず、リンクする。

## マージの前

- **実装していない検証役が確かめる。**
  実装した本人とは別のサブエージェントが、受け入れ条件を満たすか、テストが振る舞いを確かめているか、コードに問題が無いかを見る。結果は PR の
  `Independent verification` に書く。
- **画面を変えた PR は、人が録画を見る。** Discord に届いた動画を見て、PR の `Recordings` に書く。
- テストが通ったことは、手元の報告ではなく CI の結果で判断する。
