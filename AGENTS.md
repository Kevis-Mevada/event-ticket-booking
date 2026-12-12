# Project rules: Event Ticket Booking System (Django + DRF + PostgreSQL, React + Tailwind)

## Working style
- Be concise. Use as few tokens as possible. No long explanations unless I ask.
- Verify before acting: read the relevant files and run `git status` first. State in 2-3 lines what exists before changing anything.
- Do not rewrite working code from scratch. Say what works, what limits it, then make the smallest improvement.
- Do one small step at a time, then stop and wait for my next instruction.
- Never invent requirements. If something is unclear, ask one question.

## TDD (mandatory)
- Red: write a failing test first and show it fails. Stop for my commit.
- Green: write the minimum code to pass. Stop for my commit.
- Refactor only with all tests passing.
- Never write feature code without a failing test first.

## Architecture
- Thin views, business logic in `services.py`, SOLID, clear names, short docstrings.
- Booking and cancel must use `transaction.atomic()` + `select_for_update()`.
- Clear, consistent error messages for every rejected request.
- Secrets only in `.env`, never committed.

## Git
- Never commit or push by yourself. Give me the commit message instead.
- Conventional Commits: test:, feat:, refactor:, chore:, docs:
- If you generated the code, remind me to add the Co-authored-by trailer.

## Before finishing every task
Review your own work like a skeptical expert: list what could be wrong, what you assumed, and what I should verify. Keep it to 5 lines max.
