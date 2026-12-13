# AudienceGate

- Node 22 through nvm: `. ~/.nvm/nvm.sh && nvm use 22`. Forge CLI is installed globally under that Node.
- Checks: `npm test`, `npm run check`, `forge lint`.
- Deploy: `forge deploy --non-interactive -e development`, then `forge install --upgrade` when scopes change.
- `tsconfig.json` must not set `noEmit`; the Forge bundler needs emit.
- `api.asApp()` has no `requestTeamworkGraph`; use `api.asUser()`.
- Keep `src/core` free of Forge imports so it stays testable.
- Never claim an exact audience; every incomplete read must become a gap.
- Frontend resources must not import anything that reaches `node:crypto`; import `src/core/settings` and `src/core/types` only, never `src/core/index`.
