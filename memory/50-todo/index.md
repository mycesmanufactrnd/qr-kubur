# 50-todo - Folder Index

The task list, split by category. Started minimal — add more files here as real, tracked work items
surface (per the same anti-duplication discipline as the rest of this memory system: a todo item
lives here once, gets deleted once done).

- **[[pdpa-gaps|pdpa-gaps.md]]** -> Concrete, code-verified gaps between PDPA's Security/Retention
  principles and the current implementation (unencrypted PII fields, no retention policy, no
  self-service data-subject-request flow). Each item needs a decision before being worked on.
- **[[frontend-consistency-gaps|frontend-consistency-gaps.md]]** -> Admin pages still missing the
  mobile (`useIsNarrow`) view, the one misplaced mutations file, and the phased rollout of the
  mutation-hooks pattern to pages still calling `trpc.*` directly (Jenazah Case / Dead Person domain
  done, others outstanding) — existing conventions not yet applied everywhere.
- **[[ahli-kariah-module|ahli-kariah-module.md]]** -> Ahli Kariah after the 2026-11-30 move back
  to `deathcharitymember` (Google-linked registration, `qariahmember` removed): production deploy
  steps (drop table, hash backfill), the 2026-12-01 family-member design (`parentId` /
  `relationship`, max 10, pending-only self-delete), the held Reject decision, remaining unguarded
  death-charity endpoints, kariah PII gaps, and the orphan `qariah*` tables.
- **[[apple-sign-in-launch|apple-sign-in-launch.md]]** -> Apple sign-in is coded but hidden behind
  `VITE_APPLE_SIGN_IN_ENABLED`; pointer to the launch checklist (`markdown_files/APPLE_SIGN_IN.md`)
  plus the open code items (Google-only wording, iOS push, kariah re-link after a provider switch).

Parent: [[../index|memory root]].
