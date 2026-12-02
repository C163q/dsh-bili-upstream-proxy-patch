# Writing and maintaining documentation

This policy covers Markdown documents maintained in this repository. Write shared documentation and code-example comments in English.

## Audience and scope

| Document | Reader | What to cover |
| --- | --- | --- |
| Root `README.md` | People using the project | What the project does, current capabilities, prerequisites, installation, and usage. For a library, include public API usage. Put source development, internal architecture, testing, and contribution workflows in developer docs. |
| Other maintained docs | Developers, including newcomers | Scope, project-specific concepts, and where to start a development or maintenance task. |
| Dated task records | Developers working on that task | Assume familiarity with the project. Record the goal, the version or commit involved, final decisions, and verification results. |

## Language and examples

- Use plain, concrete technical English. State the subject, conditions, and result directly rather than wrapping ordinary ideas in vague jargon or corporate phrasing (for example, write "current version", "interface rules", or "quick check" directly).
- Preserve official project and upstream names, API names, identifiers, commands, and paths. Define necessary terms and abbreviations on first use and use them consistently.
- Cut repetition and filler. State real limitations and failure conditions directly. Avoid speculative "do not confuse X with Y" disclaimers unless readers have actually run into that confusion.
- Clearly separate implemented behavior, planned requirements, and open proposals. State prerequisites for install, build, run, and API examples, and check them against actual code; mark anything untested rather than guessing.

## Maintenance and dates

| Type | How it is maintained | Date in path |
| --- | --- | --- |
| Maintained document | Updated as code, resources, or settled rules change | Undated, such as `development.md` |
| Task record | Tied to a specific task or point-in-time code state; not updated with later changes | `YYYY-MM-DD` in the filename or task directory |

- Name standalone task records `YYYY-MM-DD-<topic>.md`. Multiple files for one task can live in a dated directory with fixed filenames, such as `docs/tasks/2026-10-24-example/progress.md`; keep the dated path when linking or referencing them.
- Research notes, specs, plans, reviews, and issue notes are task records. The date marks when the task or record started—do not rename it on ordinary edits. Use the topic to distinguish same-day records.
- Specs and plans guide work while their task is active. Once the task finishes, move settled behavior and rules into maintained docs.

## Organizing information

- Keep one complete definition for each rule or interface expectation. Elsewhere, write only the brief context the reader needs and link to it.
- Match the home to the kind of information: keep derivable facts such as fields and defaults in types, config, or generated reference docs; keep local implementation details in code and brief comments; put cross-module rules, workflows, and design trade-offs in docs.
- Developer docs should point responsibilities and workflows to the real code entry points so readers can find and modify the implementation.
- Create directories and docs as needed. Link new docs from the relevant index using relative paths, and update links when moving or merging content.

After editing docs, check affected paths, links, examples, and the matching implementation. If a section repeatedly goes stale, check whether it is duplicated across files or better generated from code or config.

## Resolving discrepancies

When a maintained doc disagrees with code or project resources, check the current state first:

1. Inspect the relevant code, resources, and tests to see how actual behavior differs from the doc.
2. If the code is right, update the doc to match; if you fix the code, update the doc to match the fix. If the conflict is with an accepted requirement, keep the requirement and note the current gap—do not document a bug as intended behavior.
3. If it is unclear which side is right or the fix is out of scope, mark it as unconfirmed and tell the user what differs and what it affects. Only write a separate follow-up note (in the relevant task doc or a Git-ignored report such as `.tmp/YYYY-MM-DD-<topic>-report.md`) when the issue is large enough to track later.

## Using historical records

- During research, onboarding, and planning, consult older task records for background as needed, but verify their conclusions against current code, resources, and maintained docs.
- During implementation, read only the task records for the current task and any older records they explicitly link, so stale proposals do not pull the work off course.
- Consult maintained docs and source code whenever the task requires them.
- The active spec and plan should include all final decisions needed for implementation, or link directly to the required references.
- If a new question mid-implementation requires checking older records outside this scope, verify the current code for that question and update the active plan before continuing.

## Revising content

Write for a reader who has the repository, not the earlier conversation.

- Organize maintained docs around current behavior, requirements, and open questions. When revising a doc, spec, or plan, update it directly to the final state and drop discussion history, who suggested what, and edit play-by-play. For example, replace "X was originally planned as n; the user changed it to m" with "Set X to m."
- Keep constraints, trade-offs, and reasons that still matter for future work right next to the rules they explain.
- Organize reviews, investigations, and verification records around findings: reproduction conditions, the version or commit tested, issues found, and results.
- For each proposal, state what it covers, its dependencies and limits, and what remains undecided.

## Progress records

Start any document that tracks implementation progress—including plans, `progress.md` files, and local temporary progress notes—with a short status summary.

Include the current status, what is done and what remains, the step in progress, and any blockers. When the task count is known, give both the completed count and total, for example:

> Status: in progress. 4 of 6 tasks done; working on archive validation, with error feedback and final checks remaining. No blockers.

- Update the summary and detailed items together when status changes, on handoff, or when work ends.
- At closure, state whether the work finished, was cancelled, or left follow-ups; for any leftovers, note their scope and where they are tracked.
