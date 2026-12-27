---
name: flow
description: Use for any request that changes code - a feature, change, bug, refactor or brainstorm - or when the user says dev-flow or types /flow or /dev:flow. Start here instead of calling superpowers:brainstorming or superpowers:systematic-debugging directly.
---

# dev-flow

Run any code change from request to merge in the order below. Call the named skill at each step. This file gives only the overrides to those skills. Do not copy those skills' content.

**Files beside this one.** Read each one when its condition is true, not before:

| File | Read it when |
|---|---|
| `review-page.md` | The user asks to decide the review findings themselves. |

## Project notes

Project facts live outside this skill. Before any work, in any lane, read these files if they exist. Open each path with the Read tool, and do not list the folder first: a blocked listing does not mean that the file is missing. If the read itself is blocked, tell the user and wait.

1. `<repo root>/.claude/dev-flow.md`: shared with the team.
2. `~/.claude/dev-flow/<name>.md`: private to the user. `<name>` is the last part of the `origin` URL without `.git`; with no remote, the folder name of the main checkout (the first entry of `git worktree list`). Worktrees therefore share one file.

When both exist, read both; the private file wins. When neither exists, use the normal flow and the project's `CLAUDE.md`. A notes file can point to more files beside it; read each one when its condition is true.

A notes file may hold:
- the test, type check and lint commands;
- how to open and check the app: `APP_URL`, login, traps;
- ticket and branch rules;
- after-commit checks and pre-PR checks;
- finish steps and standing lines for every builder brief.

## Pick the lane

| Request | Lane |
|---|---|
| A plain question (no code change) | Answer it. No flow. |
| A trivial edit | Skip lane below. |
| A bug, even when the fix looks trivial | Bug path below. |
| Anything else (feature, change, refactor, brainstorm) | The 7 steps. |

**Skip lane.** It applies to a whole request from the user, never to a task inside a plan; plan tasks always follow the routing table. An edit is trivial only if all of these are true: it adds no logic (no branches, state or async code), it does not involve money, security, data or a migration, and it touches at most 3 files. Examples: a typo, a copy tweak, a config value. Do it inline, then still run the tests, the text check (for text others read) and the commit. If it turns out not to be trivial, stop working inline and switch to the bug path or the 7 steps. Project rules (AGENTS.md, mockups, Persian checks) still apply.

## Bug path

Replaces steps 1 and 2 for a bug. There is no spec; the diagnosis stop is what the user approves.

1. **Diagnose.** The main session runs `superpowers:systematic-debugging` phases 1 to 3 (root cause, pattern analysis, hypothesis testing). It proposes no fix before phase 1 is done.
2. **Diagnosis stop** (replaces stops 1 and 2). Show the user, in one message:
   - the root cause;
   - the evidence: a failing test, exact repro steps, or a log line from the running system. A theory alone is not enough;
   - the sibling callers: grep every caller of the broken code and say which ones have the same bug, so the fix goes in the shared place;
   - the fix proposal.

   If no root cause is found, stop anyway: show what was ruled out and what is still unknown. Never guess a fix to fill the gap.
3. **Size it** with the complexity rule. `simple`: skip the plan and send one build task (step 4). `complex`: write a plan (step 3). Either way, the build task asks for a failing regression test first, then the fix.
4. Continue with steps 4 to 7.

**A failed fix means a wrong diagnosis.** Check the regression test before the per-task review. If it still fails or verify still reproduces the bug, do not use failure escalation. The main session goes back to phase 1 with the new evidence and returns to the diagnosis stop. Review failures about code quality alone still follow failure escalation.

**After 3 failed fixes, stop.** Superpowers treats this as an architecture problem. Discuss the design with the user before any fourth attempt.

## The 7 steps

| # | Skill to use | Override | Stop? |
|---|---|---|---|
| 1 Brainstorm | `superpowers:brainstorming` | One question per message. Give 2 to 4 labeled options with pros, cons and a recommendation. Say how many questions are left. UI/UX question: always one mockup per option on an Artifact page (or in a local HTML file, see "UI work"), or as images if the user says they are on their phone. Details in "UI work". | Stop 1: every question |
| 2 Spec | The written design from `superpowers:brainstorming`, including its builder check, run by an Opus subagent | By default the user does not read the spec. Give them a short HTML page instead (see "Spec page and stop 2") | Stop 2: only when the spec holds something new for them |
| 3 Plan | `superpowers:writing-plans`, written by Opus at `high` | Label every task `simple` or `complex` using the complexity rule. Mark each task's review: its own, paired with another task, or none (see "Per-task review"). Each task asks for its tests explicitly. Mark the first task after which the main flow works from end to end: the smoke check runs there (see "Build pipeline"). When a design depends on how an outside service behaves (timing, refresh, what it returns), probe that service first and write the measured result in the plan; never design on an assumed behaviour. | none |
| 4 Build | `superpowers:subagent-driven-development` | Use the routing table and the order of "Build pipeline". An Opus reviewer checks only the tasks marked for review. Fix the findings of a review in one round, following your own recommendation (see "Review findings"). | none |
| 5 Final review | An Opus subagent at `high`; apply `dev:review-extras`; run `ponytail:ponytail-review` on the diff; check the added lines against the project's rule files (see "Review and verify together") and look for new module or type branches in shared code | Replaces the final review inside `subagent-driven-development`. Starts together with step 6. If the change touches UI, also run `impeccable critique` on screenshots of the built screens. Fix the findings in one fix wave, following your recommendation, then show all decisions in one table. | none |
| 6 Verify | A Haiku subagent runs tests, type check and lint. The main session runs the browser checks with the headless kit (see "Browser checks: how") and `superpowers:verification-before-completion` | Starts together with step 5. Check the running system, local or test (see "Browser checks: how"). After the fix wave, run again only what the wave touched. Collect things only the user can do (a deploy, a login, a check on a real phone) and ask at the finish. | none |
| 7 Finish | One text-check subagent for the PR body and the commit messages (model and effort from the text-check rows of the routing table; if any of the text is Persian, the whole check uses the Persian row), then `superpowers:finishing-a-development-branch` | Give the user a short summary first. In a worktree session, call `ExitWorktree` with `keep` yourself before the merge, never ask the user. Only after a local merge or a merged PR: move gitignored outputs worth keeping into the main checkout, `git worktree remove`, and delete the merged local branch. The project notes can add finish steps. | The merge or PR question that skill asks |

**Review findings (no stop).** By default, treat your recommendation on every review finding as accepted, from a per-task review and from the final review. Do not ask the user about each one. Fix what you recommend fixing, keep or skip the rest, and record each decision in the ledger of `superpowers:subagent-driven-development`. At the end of step 5, show all decisions in one table: finding, decision, reason. Still stop for anything irreversible, unsafe or security-sensitive. When the user asks to decide the findings themselves, follow `review-page.md`.

**Spec page and stop 2.** After the builder check, make one short HTML page of the spec that the user can take in within a minute: what changes for the people who use the app (with the mockups or screenshots), what stays the same, the calls you made, and what the user must approve. Plain words, no code or table names. Put it on an Artifact page, or in a local HTML file when the user's or project's instructions say so (see "UI work"). When the user is on their phone, send it as an image or short text.
- Stop and ask for approval when the spec holds something the user has not decided yet: a screen or visible change they have not seen in a mockup, prices or money, a data upgrade or a risk of data loss, security or access rights, or a bigger scope than they agreed to. Name those points in the question.
- Otherwise do not wait: send the page link, say in one line that you are continuing, and go to step 3. This replaces the approval gate of `superpowers:brainstorming`.
- The user's words win for that task: "just build" means no stop 2, "show me the spec" means always stop 2. "Just build" never covers irreversible, unsafe or security-sensitive actions.

Also stop for anything irreversible, unsafe or security-sensitive, and when blocked. Never stop to ask "should I continue?" and never send progress reports beyond the progress table below.

## Progress table

Every message that reaches a stop, finishes a step, or ends the flow opens with this table, so the user sees where the work stands. No standalone progress messages: the table rides on a message you were sending anyway.

| # | Step | Status | Note |
|---|---|---|---|
| 1 | Brainstorm | ✅ | option A chosen |
| 2 | Spec | ✅ | approved |
| … | … | … | … |

- One row per step of the lane in use: the 7 steps, or for the bug path `Diagnose`, `Diagnosis stop`, then steps 3 to 7 (or 4 to 7 when sized `simple`). The skip lane gets no table.
- Status: ✅ done, ▶ in progress, ⏸ waiting for the user, ⬜ not started, ➖ skipped (say why in the note).
- Note: at most one short line with the fact that matters (commit, test count, what the user must decide). No links unless the user needs to open them.

## Routing

Pass `model` and `effort` to the Agent tool: `model` is `opus`, `sonnet` or `haiku`. `effort` is `medium` or `high`. Omit `effort` for Haiku. Never use `xhigh`, `max`, ultracode or the Workflow tool. Never run `/code-review` above `high`. This cap applies everywhere: subagents, skills run in the main session, and any effort a skill sets for itself. Only the main session's own effort is the user's to set.

| Job | Model | Effort |
|---|---|---|
| Orchestrating (main session) | Opus | The user sets it |
| Writing the spec and the plan | Opus | `high` |
| Per-task review | Opus | `medium`; `high` if the task is complex or risky |
| Scoped re-review of a fix round | Opus | `medium` |
| Final whole-diff review | Opus | `high` |
| `ponytail-review` and `impeccable critique` at step 5 | Opus | `medium` |
| Build a `simple` task | Sonnet | `medium` |
| Build a `complex` task | Sonnet | `high` |
| Fix round of a task | The task's own builder, resumed | as the task |
| The fix wave of step 5 | Sonnet | `high` |
| Tests, type check, lint, find files, renames | Haiku | none |
| English text check (`humanizer:humanizer`) | Sonnet | `medium` |
| Persian text check (also covers any English in the same batch) | Opus `medium` if the text is public-facing (customers read it: app strings, articles, store text, onboarding copy, at any length) or long (a full page or more); otherwise Sonnet `high` | as listed |

Builders are always Sonnet, except a pure rename (any number of files), which goes to Haiku. Reviewers are always Opus. The complexity rule only sets their effort.

**Complexity rule.** A task is `complex` (Sonnet builds at `high`, Opus reviews at `high`) if any one of these is true:
- It touches 4 or more files.
- It adds logic with branches, state or async code (even in 1 file).
- It involves money, security, data loss or a database migration.
- A previous attempt already failed.

Everything else is `simple` and `medium`.

**Per-task review.** Not every task gets one; it is for risky or hard tasks.
- Own review: tasks with money, data loss, security or access rights, flows that save or lock data, async or state logic, or a task that already failed once.
- One review for a pair: a JS or UI task and the backend task it depends on. Review both diffs in one pass after the second task.
- No per-task review: simple tasks such as texts, config values, docs, notes or a regression run. The main session reads their result.
- The final whole-branch review in step 5 always runs.

**Failure escalation.** A Sonnet task that fails review twice is re-run at `high`; if it already ran at `high`, go straight to Opus. If it still fails, Opus takes it over at `high`. If that fails too, stop and ask the user. Nothing goes above `high`. For a bug fix that does not fix the bug, the bug path rule comes first.

## Build pipeline (step 4)

The worktree has one writer at a time. Reviews and fix rounds fit around the builders, so the worktree is never idle and never has two writers.

1. **Order.** The writers take the worktree in this order: builder 1, builder 2, fix round of task 1, builder 3, fix round of task 2, and so on. A builder is done when its last commit is in, the commits of its own after-commit checks included (the project notes may ask for such checks).
2. **Overlap.** When builder N is done, start the reviewer of task N at once (when the plan marks a review), beside the next writer. Make its review package from the commit range of task N, not from `HEAD`. When review N is not back at the time builder N+1 is done, wait for it: the fix round of task N comes before builder N+2. When a finding changes something that a working builder builds on, send that builder your ruling at once.
3. **A reviewer beside a writer only reads.** It reads the diff file, the brief and the report. It edits no file and runs no test, because the worktree is changing under it. For the mutation check of `dev:review-extras`, it lists each mutation it wants: the file and line, the change, and the test that must fail. Say in the dispatch which case applies: "a builder is working in the worktree: read only", or "the worktree is yours: run your mutation checks". A re-review follows the same rule.
4. **Fix round.** Resume builder N with SendMessage. Its context is intact, so it does not read the task again. Send it the findings you decided to fix and the reviewer's mutation list. It first reads what changed in its files since its own commit. It runs each listed mutation, reverts it, and adds a test for each mutation that no test catches. Use a fresh builder, with the brief path, the report path and the findings, only when the first one is gone or was stopped. Small findings of another task ride in the same round. A second failed round of the same task follows failure escalation: a fresh builder at the next level, not one more resume.
5. **Re-review.** A fix round gets a scoped re-review when it fixed an Important or Critical finding in risky code: money, data loss, security or access rights, a flow that saves or locks data, async or state logic. For every other fix round, the main session reads the fix diff and the test lines of the report. A round fails when the re-review, or your own read, shows a finding that is still open.
6. **Report as you go.** A builder writes its report file while it works: one line for each finished item (a step of the brief, or a finding id), with the test that proves it. A stopped builder then leaves a list of what is done.
7. **A stopped builder.** When a builder stops before its commit (a pause, a network error), keep its edits. A fresh builder of the same model and effort gets the brief, the report file and the uncommitted diff. It checks each open item against the diff, finishes it, runs the tests and commits. A stop is not a failed attempt, so it does not start failure escalation.
8. **Smoke check.** After the task that the plan marks as the first working slice, the main session runs the main flow once on the running local or test system (a headless script, or the real outside service when the feature talks to one, within the limits of "Browser checks: how"). It runs before the next writer starts, so that the code does not change under it. A wrong assumption then costs one task, not the whole build.

## Review and verify together (steps 5 and 6)

Steps 5 and 6 start together when the last build task and its fix round are committed. Nothing in the list below edits the worktree, so all of it runs at the same time.

Start at once:
- the final review (Opus `high`), read only. It applies `dev:review-extras` and lists the mutations it wants (see "Build pipeline", point 3). It reads the project's rule files that match the changed paths, and the ticket or the spec. It gets the deferred minor findings of the ledger;
- `ponytail:ponytail-review` on the whole diff;
- the text check of the app and site text that the diff adds or changes. It proposes edits and changes no file;
- the Haiku run of step 6: tests, type check, lint. It is the only test run in the worktree at that time;
- the browser checks of step 6 by the main session, and the screenshots for `impeccable critique` when the change touches UI;
- the pre-PR checks of the project notes, when they give any. The main session runs them in the background. The dispatch of the final reviewer names their output files and says that they appear some minutes later, so the reviewer reads them last.

Then run one fix wave. One builder (Sonnet `high`) gets everything you decided to fix, in one brief: the review findings, the ponytail findings, the critique findings, the text edits, the failed checks and the mutation list. One wave means one set of test runs and one commit range.

Then check again only what the wave touched: its test files, the browser scripts of the screens it changed, `impeccable critique` when it changed UI, and the checks that the project notes name for after a fix. The wave gets a scoped re-review when it touched risky code (see "Build pipeline", point 5). When this second check finds a bug, the main session finds the root cause first, as the bug path does. The builder of the wave, resumed, then fixes it. Stop for the user only when the cause is outside this change.

Then show the decisions table, and run `superpowers:verification-before-completion`.

## Text checks

Check text that other people read: app and site text, articles, README and docs, commit messages, PR bodies, ticket comments, Slack messages.
- English: load `humanizer:humanizer`.
- Persian: load `persian-writing:persian-writing` first (its cleanup and lint scripts), then `humanizer:humanizer`. The checking subagent loads both. When the text is Persian and `persian-writing:persian-writing` is missing, give the user this line: `claude plugin install persian-writing@raminmz66`. Then do the check with `humanizer:humanizer` alone, and tell the user that it ran without the Persian skill.
- Never check specs, plans, code comments or chat replies.
- App and site text, articles, README and docs that the diff adds or changes: checked at the start of step 5. The edits go into the fix wave, so the verify sees the final text.
- The PR body and the branch's commit messages: checked at step 7. The same check also reads any text that a fix added or changed after the step 5 check (the fix wave, a later fix, a fix from a finish step). Reword before the merge, and only unpushed commits whose message the check changes.
- Implementers do not load the text skills during the build. Text written after step 7 (ticket comments, Slack) is checked when it is written.
- Every builder brief gives the exact last line of a commit message (the main session's attribution line) and asks for a short message in plain English. Then step 7 has little to reword.

## UI work

Use `impeccable:impeccable` whenever the change touches UI.
- Before brainstorming: if the project has no `PRODUCT.md` or `DESIGN.md`, the first question offers `/impeccable init` to create them.
- UI/UX question in step 1: build one mockup per option with `impeccable:impeccable`, each on an Artifact page. In the same message add a senior review with `impeccable critique`: what works, problems with fixes, missing states (first run, empty, offline, error) and platform limits. The review shapes your recommendation. A finding that needs the user's decision becomes its own next question.
- Local HTML instead of Artifact pages: when the user's or project's instructions say so, or when no Artifact tool is available, use no Artifact page or Claude Doc, for mockups or for any other page in this file. Write each mockup to `<project>/artifacts/<name>.html` (a folder per mockup if it has extra files), open it for the user, and give a link to the file (its full path). If `artifacts/` is not yet in the repo's `.git/info/exclude`, add it there, never to `.gitignore`.
- On phone: skip the page. Send each mockup as a PNG screenshot (with `SendUserFile` when available) and give the options in text. If no image can be made, text only.
- A UI change that shows up after step 1 (in the plan, in a bug fix, or in a follow-up ticket: a loading state, a notice, a new button) gets the same treatment before its build task starts: one mockup per option on an Artifact page (or a local HTML file), drawn on a real screenshot of the screen, plus `impeccable critique` of the mockups, then the user picks. Do not let a builder choose the look. While the user decides, a builder may build the logic, but it keeps the look in one small, swappable place.
- Step 4: implementers on UI tasks load `impeccable:impeccable` and read `craft-floor.md` before any UI edit.
- Step 5: the `impeccable critique` findings join the final review findings and the decisions table.
- Run `impeccable critique` in full mode: let it start its own isolated assessments, and never brief it with "do not dispatch subagents". Run it again on the changed screens after any fix wave that touched UI.

## Browser checks: how

Run checks on a local or test system. Ask before any check on production, or one that changes data in a real outside service.

Run browser checks as small headless Playwright scripts, not through the user's Chrome. The Chrome extension shares their browser, so any other extension can block it, and its clicks cannot be repeated. Use the Chrome extension only for a quick look or when the user wants to watch.
- The kit is in `${CLAUDE_PLUGIN_ROOT}/skills/flow/browser/`: `kit.js` (`APP`, `open()`, `shot()`, page errors collected) and `login.js` (opens a window where the user logs in, and saves the session). It reuses the Playwright Chromium on the machine; when that is missing, the error names the install command. Require `kit.js` by its absolute path. It finds `playwright-core` in the plugin's own `node_modules`, so no `NODE_PATH` is needed. When `playwright-core` is missing (a catalog added from a local folder installs no packages), run `npm ci --prefix "${CLAUDE_PLUGIN_ROOT}"`.
- Settings come from the environment: `APP_URL` (local app base URL), `BROWSER_STATE` (the session file), `SHOTS` (screenshot folder), `CONSOLE_NOISE` (a regular expression for console errors to leave out, such as a local service that is down). Keep the session file and the scripts in the job's scratch folder, never in the repository.
- Login on a local app: log in yourself. In the scratch folder, write a few lines that use `kit.open()`: go to the login page, fill the fields, click, wait for something that only a logged-in page shows, then `fs.writeFileSync('<scratch>/state.json', JSON.stringify(await context.storageState()), { mode: 0o600 })`. Run them without `BROWSER_STATE`, because the file does not exist yet. The script reads the password from an environment variable; never write the password into the script or print it. Take local passwords from the project memory or the project notes, never from this skill; if neither has one, ask the user.
- Login on any other host: follow the project notes. When they say nothing, ask the user to run `node "${CLAUDE_PLUGIN_ROOT}/skills/flow/browser/login.js" <login page URL> <scratch>/state.json` in their own terminal (the session's `!` prompt is not one). A window opens; they log in there and press Enter in the terminal. Never ask for their password.
- When a page shows the login form again, log in again.
- One script per checklist step or small group, so a fix can be checked again by running the same script. Read state from the DOM and print it as JSON; take a screenshot for each visual check and for anything that goes in the PR. Look at the screenshots yourself.

## Build hygiene

- While a builder works on one test, it runs only that test (the runner's filter on that one file). It runs each test file that its task touches once, whole, before the commit. A mutation check runs only the tests that cover the mutated line. A run that executed no test is not a pass.
- Builders run only the test files their task touches, one run at a time, never two runs at once (they share the test instance). Wide suites run once, in the regression task or step 6. Where the project has a CI-like test stack, run wide suites there, not on the local dev database; the local database is for one task's files. Name the wide suites in the builder brief, so that no builder runs one.
- A builder waits for the end of a run, not for a guessed time. It runs a test in the foreground when it fits the command's time limit. A longer run goes to the background, and the builder waits for its process to end (the background task's own notice, or `tail --pid=<pid> -f /dev/null` on Linux), never with a fixed `sleep`. While it waits, it may write its report or read the code of the next step, but it edits no file that the run uses. Put this in every builder brief.
- Builders write scratch files only in the job's own tmp folder, never in the shared `/tmp`, and never run a script they did not write.
- A builder that keeps re-sending its report while background work runs gets stopped once its commit is in; a fix round then goes to a fresh builder with the brief and report file.
- Test assertions must not depend on the local instance's data (for example option lists or default records). CI runs on another instance.
- A test that creates shared rows first deletes the rows a killed earlier run left behind, in its setup step. A pause or a reboot kills test runs, and their leftover rows made the next run fail.
- New and changed code follows the project's style rules, not the style of the old file around it. Name the project's style rules in every builder brief: the brace rule, array syntax, quotes, visibility and naming. Old lines stay as they are.
- When the project has a rule for this, such as a subclass that overrides, follow it: before a builder adds a branch for one module or one type to shared code (a check on a module name, `instanceof`), it checks that rule. An old branch of that kind in the same file is not an example to copy. Name this in every builder brief.
- A kind of finding that two reviews of one run report becomes a line in the common builder brief at once, so the third builder does not repeat it.
- Commit the spec only. The plan stays local: when `.gitignore` ignores a file, never `git add -f` it, and never tell a reviewer that a plan belongs in the PR.

## Plans for the user's review

- For a roadmap or plan that the user must check, also publish a visual Artifact page next to the .md file: steps, status, gates, where they are needed. Link its URL in the README and republish when a status changes. When the user's or project's instructions say so, use a local HTML file (see "UI work").

## Ponytail

Ponytail comes from its own hook, so do not switch it on. Plan tasks must ask for their tests explicitly, so ponytail lets implementers write them.

## Conflicts

The user's and the project's `CLAUDE.md` beat this file; this file beats superpowers defaults.
- The spec does not always wait for approval (see "Spec page and stop 2"). `superpowers:brainstorming` always waits.
- No stop to review the plan. Do not ask "review the plan" or "pick an execution method". Go straight to build.
- Per-task review runs only for the tasks marked for review (see "Per-task review"), not after every task.
- The next builder starts while the review of the last task runs (see "Build pipeline"). `subagent-driven-development` waits for the review first.
- A scoped re-review follows a fix round, or the fix wave of step 5, only in the cases of "Build pipeline", point 5. `subagent-driven-development` asks for one after every round and after the wave.
- The final review of step 5 uses this file's list, not the `code-reviewer.md` of `superpowers:requesting-code-review`. It still gets a review package.
- Keep the SDD workspace and its ledger until the work is merged. `subagent-driven-development` deletes them after a clean final review, but the finish still reads and writes the ledger. Where the work goes through a PR, the worktree stays until the PR is merged.
- A bug that the second check of step 5 finds gets one more fix by the wave's builder. `subagent-driven-development` allows no second fix wave.
- The 5 fix rounds in `subagent-driven-development` are replaced by the failure escalation rule.
- Mockups go on Artifact pages, not the brainstorming skill's local browser tab. Exception: local HTML files, in the cases that "UI work" gives.
