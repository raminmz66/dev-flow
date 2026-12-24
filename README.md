# dev-flow

A Claude Code plugin that takes a code change from your request to a merge. It is for developers who use Claude Code and want the same steps every time.

For a feature or a refactor, the steps are:

1. Brainstorm. Claude asks one question at a time, with options.
2. Spec. You get a short page to read.
3. Plan.
4. Build.
5. Final review.
6. Verify: tests, lint and browser checks.
7. Finish: merge or pull request. You choose.

A bug starts with a diagnosis, which you approve before any fix. A trivial edit skips these steps: Claude makes it, tests it and commits it.

The plugin is named `dev`. It has three skills:

- `flow`: the steps above.
- `progress`: type `status?` to see what is done and what is left.
- `review-extras`: three extra checks for any code review.

## Cost

One run starts several agents on Opus, Sonnet and Haiku: builders, reviewers and test runners. It uses much more of your plan than asking Claude for the change directly.

## What you need

- Claude Code, with access to Opus, Sonnet and Haiku.
- `git`, `gh` (signed in) and `node` 18 or later. `gh` is only needed for GitHub work.
- A Chromium for browser checks. If it is missing, the error message shows the command that installs it.

It has been tested on Linux only.

## Install

Run these five lines in a terminal:

```sh
claude plugin marketplace add anthropics/claude-plugins-official
claude plugin marketplace add DietrichGebert/ponytail
claude plugin marketplace add pbakaus/impeccable
claude plugin marketplace add raminmz66/dev-flow
claude plugin install dev@raminmz66
```

The last line also installs `superpowers`, `ponytail`, `impeccable` and `humanizer`. If you already have one of them from the same catalog, it is not installed twice.

For Persian text there is one optional plugin:

```sh
claude plugin install persian-writing@raminmz66
```

## Updates

Every push to `main` here is a new version. Claude Code does not update this catalog automatically unless you turn that on: run `/plugin`, open the **Marketplaces** tab, select `raminmz66` and turn auto-update on. You can do the same for `ponytail` and `impeccable`.

To update by hand, run these and restart Claude Code:

```sh
claude plugin marketplace update raminmz66
claude plugin update dev@raminmz66
```

`humanizer` and `persian-writing` are pinned to one commit each. They change only when this repository pins a different commit.

## Use

Type `/flow` and your request:

```
/flow add an export button to the report page
```

A plain request such as "fix the date on the recipe page" should start it too. The full name of the command is `/dev:flow`.

## Logins

A browser check may need a login. On a local app, Claude logs in by itself with your test password. For any other site, it asks you to run a small script in your own terminal. A browser window opens, you log in there and press Enter in the terminal. Claude does not see your password, only the saved session.

## Change a rule

Your `CLAUDE.md` wins over the skill. Write the rule you want as a plain sentence, for one project or for all of them. By default, spec pages and mockups go to claude.ai as private Artifact pages.

```markdown
- In dev-flow, write mockups as local HTML files, not as Artifact pages.
```

## Project notes

The skills know nothing about your project. `flow` and `progress` read these two files when they exist:

- `<repo root>/.claude/dev-flow.md`, shared with your team.
- `~/.claude/dev-flow/<name>.md`, private to you. `<name>` is the last part of the `origin` URL without `.git`, or the main folder's name when there is no remote.

When both exist, Claude reads both, and the private one wins where they differ. A notes file can hold:

- the test, type check and lint commands;
- how to open and check the app: its local URL, the login, known traps;
- ticket and branch rules;
- checks after each builder's commit and before a pull request;
- finish steps, and instructions for every builder agent.

## Work on this repository

If you add the catalog from a local folder, Claude Code reads the files directly from that folder. Your edits take effect after a restart or `/reload-plugins`. Claude Code installs no packages into that folder, so run `npm ci` in it once.

`npm test` runs the tests of the browser scripts. It needs Linux, `openssl` and `script`.

## Credits and licences

This repository is MIT licensed. See [LICENSE](LICENSE).

It depends on the work of others, installed from their authors' repositories under their own licences:

- [superpowers](https://github.com/obra/superpowers) by Jesse Vincent (MIT)
- [ponytail](https://github.com/DietrichGebert/ponytail) by DietrichGebert (MIT)
- [impeccable](https://github.com/pbakaus/impeccable) by pbakaus (Apache 2.0)
- [humanizer](https://github.com/blader/humanizer) by blader (MIT)
- [persian-writing](https://github.com/ali2000hos/persian-writing) by ali2000hos (MIT; its bundled fonts are under the SIL Open Font License)
- [Playwright](https://github.com/microsoft/playwright) by Microsoft (Apache 2.0)

The checks in `review-extras` come from the `code-review-and-quality` skill in [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) by Addy Osmani (MIT).
