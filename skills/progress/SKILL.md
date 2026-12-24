---
name: progress
description: Use when the user types "status?" or "progress?" (or "status", "progress", "where are we", "what's left") in any project, or "progress <part>" or "status <part>" (for example "progress PR 4", "status M2"). Shows the work in zoom levels: the whole project first, then what is left in the current part, with who acts and the time left.
---

# progress

Show where the work stands in zoom levels. Plain `progress` shows the top two levels. `progress <part>` zooms into one part. Never show a step as done that you did not verify. This skill only reads: never commit, push, comment, or change a ticket.

## Where the facts come from

Check these before you write, and use what exists:

1. The plan: plan or spec files in the repository (for example `docs/plans/`, `PLAN.md`), a work record or ledger (for example `.work/<ticket>/`), and the task list of this session.
2. Git: the current branch, worktrees, commits ahead of the main branch, and uncommitted edits.
3. GitHub: `gh pr list` for open pull requests, `gh pr view <n>` and `gh pr checks <n>` for one. If `gh` is not signed in, say so in one line and continue without it.
4. Agents and background jobs still running in this session, and when each started.
5. The project notes, if they exist: `<repo root>/.claude/dev-flow.md` and `~/.claude/dev-flow/<name>.md` (`<name>` as in `dev:flow`, "Project notes"). They can name the project's own stages.

With no plan, build the view from open pull requests and branches. When nothing is open or running, say so in one line and name the last merged pull request.

## The headline comes first

The first two lines carry what the user needs most, because the end of a long reply is often hidden behind the terminal's banner or scroll:

**<Target>** · about <range> left · you: <what, or nothing now> · next: <one thing>
⛔ <what blocks the release or a merge, in a few words>

- Target: the release, milestone or PR being worked toward, for example "1.4.0 shopping list" or "Meal plans (#17)".
- Time left: a range for agent work. Base it on the measured step times in the session ledger for steps of the same kind. With no ledger, estimate from task size and write "(guess)". Never one exact number.
- you: each step only the user can do (a login, a send, a deploy, a decision, a look at a page).
- The ⛔ line appears only when something blocks a merge or deploy (a "do not deploy before X" rule, a failing check, a missing approval). Otherwise leave it out.

## The levels

A big project has levels: project, milestones, PRs, steps. Show only two at a time.

| The user types | Top part | Table below |
|---|---|---|
| `progress` | one line per milestone (or per workstream) | the PRs or tasks of the current milestone |
| `progress M2` | that milestone's line | its PRs |
| `progress PR 4` | that PR's line | its steps (plan tasks, reviews, fixes, final check, post) |

A project without milestones (one PR, one plan) has no top part: show only the table of its tasks.

## Marks

Chat output is markdown, so terminal colour codes do not work. Use coloured emoji.

- Row dot: 🟢 done or merged, 🔵 running now, ⏳ queued (waits for another task, not for a person), 🟡 waits on someone, ⏸ paused on purpose, 🔴 blocked or failed, ⚪ not started. A paused workstream with work done is ⏸, never ⚪.
- Stage cell: ✅ done, ▶ running, ⬜ not yet, blank when the stage does not apply.
- Bars (milestone level only): 10 squares, 🟩 done and ⬜ to do, counted from real numbers (tasks done, PRs merged), rounded to the nearest square. 10 only when all is done, 0 only when nothing is.
- Write tables as markdown tables, never inside a code block.

## Default view (`progress`)

The pattern (plain markdown, never in a code block):

**Launch after M3** · about 5-7 h left · you: merge PR 16 · next: PR 18 build
⛔ M2 cannot ship before Offline sync (PR 18) lands

| | Milestone | Progress | State |
|---|---|---|---|
| 🔵 | M2 Meal plans and shopping | 🟩🟩🟩🟩⬜⬜⬜⬜⬜⬜ | 3 of 7 PRs merged |
| 🟡 | M1 Recipe box | 🟩🟩🟩🟩🟩🟩🟩🟩⬜⬜ | built · 4 of 5 merged · waits on review |
| ⚪ | M3 Sharing | ⬜⬜⬜⬜⬜⬜⬜⬜⬜⬜ | not started |

✅ M0 Accounts merged

**M2 now**

| | PR or task | Built | Reviewed | Fixed | Now | Who |
|---|---|---|---|---|---|---|
| 🔵 | Shopping list (#15) | ✅ | ▶ 7 min | ⬜ | review of tasks 1-3 | me |
| 🟡 | Pantry (#16) | ✅ | ✅ | ✅ | final check, merge | you |
| ⏳ | Meal plans (#17) | ✅ | ✅ | queued | 2 findings, after #15 | me |
| ⚪ | Offline sync (#18) | ⬜ | ⬜ | ⬜ | | me |

✅ Done: Schema (#12), Units (#13), Import (#14)
Checks: 21 ✔ · 1 to redo (Shopping list scrolled shot)

- Stage columns follow the project's own steps. Use Built / Reviewed / Fixed for a build plan. For a PR, add or swap in the stages that apply (Final check, Posted, Deployed). Keep at most four stage columns.
- A running stage shows how long it has run: `▶ 12 min`, from the agent's or job's start time. Over twice the usual time for that step, add "slow?" so the user can ask.
- "Now" says in a few plain words what happens in that row or what it waits for. No jargon such as "fix round 2" or "re-shots" without the thing it fixes: write "2nd fix: slow-network race".
- Never write a PR or ticket number alone. Give it a name of 2-3 words first, for example "Meal plans (#17)".
- In "Who", `me` is Claude (agent work) and `you` is the user. Name anyone else, for example a reviewer.
- Order the rows: running first, then waiting on someone, then queued, then not started. Done rows collapse into one ✅ line under the table.
- No ADR numbers, file paths or commit hashes in the tables.
- When there are more than six milestones, put the far ones in one line, for example "M5-M7 not started".

## Zoom view (`progress <part>`)

The headline for that part, its own line (name, stages, state), then one row per step with its dot, elapsed time when running, and a few words. Name steps with the project's own names: plan tasks, review rounds, fix rounds, final check, release post.

## Checks

One line under the table: `Checks: <passed> ✔ · <n> to redo (<what>)`, or `Checks: <n> ✔` when nothing failed. Count browser checks, headless scripts and screenshots looked at, from real files only (the planned list, screenshots, `result.json`, the report). Never count a step as done from an agent's words alone.

When a check failed, add a small table only for the failed or unconfirmed ones:

| Check | Result |
|---|---|
| Shopping list: long list scrolled to the end (360) | ✖ last item not in the shot · redo queued |

Leave the line out when no check is planned or has run.

## Last line

End with one line only when something changed since the headline was written or needs a word more (a risk, a decision coming up). Otherwise the headline is the end.
