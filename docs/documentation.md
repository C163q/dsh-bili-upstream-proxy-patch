# Writing and maintaining documentation

This policy applies to Markdown documents maintained in this repository. Write shared documentation and comments in code examples in English.

## Audience and scope

| Document | Reader | What to cover |
| --- | --- | --- |
| Root README | People using the project | Explain what the project does, what it requires, and how to install and use it. For a library, include public API usage. Put development, architecture, testing, and contribution details in the developer guide. |
| Maintained developer documentation | Developers, including newcomers | Introduce project-specific concepts, define the scope, and show where to start a development or maintenance task. |
| Task records | Developers working on a particular task or baseline | Assume familiarity with the project. Record the objective, applicable baseline, conclusions, and evidence for acting on them. |

Choose detail according to the reader's task. Help users make decisions by describing observable behavior, its consequences, and examples where needed. Link to the relevant development record for implementation details and verification evidence.

## Language and examples

- Preserve official project and upstream names, API names, identifiers, commands, and paths. Define necessary terms and abbreviations on first use and use them consistently in user-facing explanations.
- State what happens, under what conditions, and with what result. Remove repetition and background that does not affect the reader's decision.
- Describe limitations and failure conditions when they affect use. Ground corrections in an actual question, observed misuse, or documented incident.
- Distinguish verified behavior, implemented capabilities, accepted requirements, proposals, and open questions.
- Give prerequisites for installation, build, startup, and API examples. Check examples against the implementation and their execution results. Identify any part that still needs verification.

## Maintenance and dates

A **maintained document** describes current behavior or requirements. Update it when the relevant code, resources, or decisions change. Use an undated name such as `development.md`.

A **task record** describes a specific task, phase, or baseline. Research notes, specifications, plans, reviews, audits, verification records, and temporary issue reports belong here. Use `YYYY-MM-DD-<topic>.md` or a dated task directory with descriptive filenames, such as `docs/tasks/2026-10-24-example/progress.md`. Include the dated path when citing or delivering the record.

The date identifies the task or the creation of the record. Keep it stable through ordinary revisions and use the topic to distinguish tasks from the same day. A document with neither a dated filename nor a dated task directory carries an ongoing maintenance commitment. A specification or plan governs implementation while its task is active. Once the task ends, put guidance for current users and developers in the maintained documentation.

## Organizing information

Give each rule or interface contract one authoritative definition. Elsewhere, summarize the part a reader needs and link to that definition.

- Keep fields and defaults in types, configuration, or generated reference material where practical. Keep local implementation details in code and necessary comments.
- Document cross-module contracts, workflows, and decisions where readers use them. Connect responsibilities and procedures to the code entry points a developer needs to inspect or change.
- Create directories and documents as the content requires. Add maintained documents to the documentation index, use relative links within the repository, and update incoming references when moving or merging content.

Check affected links, paths, examples, and implementation claims before delivery. Report what was verified and what remains open. If a statement repeatedly goes stale, check whether it duplicates another source or could be generated from authoritative data.

## Resolving discrepancies

When maintained documentation disagrees with code or project resources:

1. Check the applicable scope, resources, and tests. Identify the observed behavior and the exact claim it conflicts with.
2. Update descriptions to match verified behavior, including the result of any fix. Preserve accepted requirements and identify implementation gaps. Mark unresolved claims for verification.
3. Write an issue report if the intended behavior is uncertain or the implementation appears faulty. For a resolved issue, record the discrepancy, fix, and verification result.
4. Tell the user what differed, what changed, and what remains unresolved. Include the report path when one exists.

By default, keep temporary reports in the Git-ignored path `.tmp/YYYY-MM-DD-<topic>-report.md`. Record the affected documents, code, resources, and baseline. Include the original claim or requirement, the observed behavior, the evidence and likely impact, any open questions, the changes made, and the verification result. Carry issues that require follow-up across tasks into the relevant specification or plan.

## Using historical records

During research and planning, consult older task records for context or evidence and check their conclusions against current code, resources, and maintained documentation. During implementation, use task records relevant to the current requirements and historical records they explicitly cite. Consult maintained documentation and source code as the task requires.

The current specification and plan should contain the decisions needed for implementation or cite the relevant evidence. If a new question requires a wider historical search, identify the question, investigate it, and update the basis for the current work before continuing.

## Revising content

Write each document so its reader can understand its scope, conclusions, required actions, and rationale without access to an earlier conversation.

- Organize maintained guidance around current behavior, requirements, and open questions. Revise the decision and the affected steps together. For example, once a value is settled, write “Set X to m.” Remove the discussion of who proposed earlier values.
- Keep the rationale, constraints, trade-offs, and consequences that still affect implementation or maintenance next to the decision they qualify.
- Organize reviews, audits, and issue reports around findings, reproduction conditions, the baseline, discrepancies, and verification evidence. Cite dated records for historical results.
- For each proposal, identify what it entails, its dependencies and limitations, and the decisions still needed.

## Progress records

Start any document that tracks implementation progress with a short status summary. This applies to checklists, task tables, plans, `progress.md` files, and Git-ignored work records.

Include the overall status, completed and remaining scope, current step, and blockers. When the task count is known, give both the completed count and the total. For example:

> Four of six tasks are complete. Archive validation is in progress. Error reporting and final verification remain. There are no blockers.

Update the summary and the detailed entries together when work changes state, pauses, is handed over, or ends. At closure, identify completed and cancelled work and give the scope and destination of any outstanding follow-up.
