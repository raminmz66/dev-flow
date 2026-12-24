# Review page

Part of `dev-flow`. Read this only when the user asks to decide the review findings themselves. The default is in SKILL.md, "Review findings".

List the findings you recommend fixing first, each with your recommendation. Fix only what they accept.

- 3 or more findings: copy `review-template.html` (next to this file), fill its `findings` JSON block (`title`, `loc`, `body`, `rec`, `act` = fix|keep|skip, `sev` = high|med|low|judg, `src`) and its `title` key (names the change). Put `act: fix` entries first; the page numbers findings in JSON order, and the user's numbers refer to that order. In that JSON, write every `</` as `<\/` so finding text cannot close the script tag. Save it to `<project>/artifacts/review-<YYYY-MM-DD>.html` when the user's or project's instructions say to use local HTML files (see "UI work" in SKILL.md), otherwise to the session scratchpad if one is listed, else to `/tmp/claude-review-<YYYY-MM-DD>.html`. Open it for the user and give a file:// link. Every finding starts on your call. The user marks only "Opposite" (do the reverse, no discussion) or "Discuss", and pastes back a line like `review: discuss 2; opposite 3,5; rest ok` (or `review: all ok` when nothing is marked). Typed replies such as "all ok" or "discuss 3" count too.
- 1 or 2 findings: ask in chat, one per message, on laptop or phone.
- On phone with 3 or more: a numbered list in chat instead of the page; they reply in the same line format.
- Discuss each marked finding in its own message with options and a recommendation, and say how many are left.
- Then show all final decisions in one table and fix the accepted ones without waiting.
