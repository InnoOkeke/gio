# GIO specs: the records Kiro's workflow agents wrote

GIO's bigger features were built through Kiro workflows in the Kiro IDE. A planner (or designer) agent explored the code and wrote the plan, a coder agent built one feature item at a time, and reviewer agents checked the result. Each folder here is the record of one of those runs, copied from the workflow's working folder (`.agents/tasks/`) with local file paths made relative. The text is what the agents wrote. Nothing was rewritten for the submission.

## How to read a folder

| File | What it is |
|---|---|
| `task.json` | The task as given to the workflow, and the order of its feature items |
| `context.json` | The constraints every agent in the run had to follow (project steering, environment, checks) |
| `plan.md` or `design.md` | The plan: requirements, decisions with the options that were rejected, and the ordered work |
| `features/FEAT-00n.json` or `featN.md/json` | One feature item: acceptance criteria, the checks that prove it, its status and the coder's findings |
| `review.md`, `review.json`, `verdict.json`, `findings.md` | The reviewer's verdict and the issues it found |

In Kiro's own spec terms, the plan holds the requirements and the design, and the feature items are the task list.

## The runs

| Folder | Feature | What is recorded |
|---|---|---|
| [phase1-safety](phase1-safety/) | Kid-safe AI filter (local blocklist, then a Qwen SAFE/UNSAFE check that fails closed), privacy page for parents, a daily AI cap that survives restarts | Review |
| [gio-personality-rewards](gio-personality-rewards/) | Gio's name, moods and reactions, nine friends, shell stickers, the garden and a calm streak | Plan, three feature items, verdict |
| [adventure-map](adventure-map/) | The quest list becomes a map of islands: units of three quests, mastery by gold stars, spaced reviews, migration of saved progress | Plan, three feature items, review, verdict |
| [gio-adventure](gio-adventure/) | Gio's Adventure, a game played with code: worlds, levels, bosses, rescued friends | Design (read-only investigation before any code) |
| [gio-adventure-logic](gio-adventure-logic/) | The adventure engine, its words and levels, built in three steps | Three feature items with reviews, findings |
| [pwa-offline](pwa-offline/) | Installable offline app for low-cost phones: service worker, install and update prompts, offline behaviour | Plan with decision record, three feature items, review, verdict |
| [languages](languages/) | Nigerian Pidgin, French and Spanish: language setting, Logo command words in each language, all screen text | Plan, three feature items (the third, AI and voice in other languages, was stopped and moved to the roadmap) |

Smaller changes were made directly in a chat session with the agent, without a workflow.
