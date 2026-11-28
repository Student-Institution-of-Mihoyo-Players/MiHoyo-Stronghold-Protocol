> [!IMPORTANT]
> Select a change type and fill out the sections below. Write "None" if empty or "N/A" if not applicable. Chinese PRs and issues remain welcome (`欢迎使用中文或英文提交 PR`).

## Change Type

- [ ] fix: bug fix
- [ ] feature: new feature
- [ ] docs: documentation
- [ ] refactor: refactoring
- [ ] test: tests
- [ ] chore: maintenance

## Summary

> [!NOTE]
> Clearly state the problem, motivation, and scope.

- Description:
- Expected effect:
- Related Issue / PR:

## Sources & Assumptions

> [!NOTE]
> For gameplay/rule changes, cite official data fields, PRTS / official game wikis, or in-game verification; list any unconfirmed details and how they were handled under `[ASSUMED]` here and in code comments.

- Sources:
- `[ASSUMED]`:

## Verification

> [!NOTE]
> Run targeted tests, `npm run ci`, and `npm run golden`, and record exact results (and why anything was skipped or not run). Explain any golden changes and scenarios; refactors must not change golden results, and intentional gameplay changes must run `npm run golden:update` in the same commit. Attach screenshots for UI changes.

- Verification method:
- Targeted tests:
- `npm run ci`:
- `npm run golden`:
- Golden changes:
- Screenshots / recordings:

## Applicability

- Not applicable:
- Reason:

## Checklist

> [!IMPORTANT]
> Final check: review your changes and only tick completed items.

- [ ] This PR covers a single topic
- [ ] Ran targeted tests, `npm run ci`, and `npm run golden`, and recorded exact results
- [ ] Updated docs alongside any rule changes and ran docs checks
- [ ] If touching an operator/character kit, only one character is changed and a checked Fidelity checklist is included
