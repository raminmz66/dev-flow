---
name: review-extras
description: Three extra checks to apply on top of any code review (/code-review, "review this PR", "review the diff"). Covers mutation check of tests, change size, and no deferred cleanup. Use whenever you review a diff or pull request.
---

# Review extras

Apply these three checks in addition to the normal review. Source: addyosmani/agent-skills, `code-review-and-quality`.
Read `docs/rules/` first when the repo has it. A repo rule wins over this file.

## 1. Mutation check of the tests

A test that passes does not prove it protects the change. For each new or changed condition:

1. Invert it, or remove the new line, in a scratch copy of the working tree.
2. Run the related test.
3. The test must fail. If it passes, report: "test does not cover this change" and name the line.

Revert the mutation. Never leave it in the tree.

## 2. Change size

Count the changed lines for one logical change.

| Size | Action |
|---|---|
| About 100 lines | Good. |
| About 300 lines | Acceptable for one logical change. |
| About 1,000 lines | Too large. Ask for a split. |

Also ask for a split when a refactor and a feature share one change. Propose the split: stacked changes, or by file group.

## 3. No deferred cleanup

Reject "I will fix it later" for a problem the change touches or causes.
Ask for the cleanup in this change, or for a ticket assigned to the author before merge.
List dead code that the change leaves behind, and ask before deleting it.

## Output

Report each failed check as one line with `file:line` and a fix. Label it Critical, Required, Optional or Nit.
