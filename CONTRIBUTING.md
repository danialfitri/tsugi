# Contributing to Tsugi

Thanks for your interest. Tsugi is young, so the process is light.

1. Read [docs/dev-setup.md](docs/dev-setup.md) to get a working checkout.
2. Open an issue before starting large changes.
3. Keep changes small and focused, with tests.
4. Run `npm run format`, then `npm run check` (and `npm run e2e` for app changes), before
   opening a pull request.
   Both must pass.
5. Use [Conventional Commits](https://www.conventionalcommits.org/) for commit messages
   (`feat:`, `fix:`, `docs:`, `chore:`, `test:`, `ci:`).

## Guides

See [docs/contributing](docs/contributing/README.md) for step-by-step guides: fluid and part
categories, explainers, triage rules and scenarios, fault codes, model packs (future) and
translating. The architecture is described in [docs/architecture.md](docs/architecture.md).

## Code style

- TypeScript, strict mode. No `any`.
- Short functions (ESLint enforces at most 40 lines and complexity 10).
- Pure logic lives in `packages/`, with no I/O.
- Prettier formats everything; do not hand-format.

## Original work only

Only contribute work you wrote yourself or that is under a compatible open licence. Do not
copy material from employers, paid manuals or other proprietary sources.

By contributing you agree that your contribution is licensed under Apache-2.0 (code) or
CC BY 4.0 (maintenance data), and that you follow our [Code of Conduct](CODE_OF_CONDUCT.md).
