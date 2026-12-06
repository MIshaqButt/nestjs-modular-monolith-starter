# Contributing to `nestjs-modular-monolith-starter`

Contributions, issues, and feature requests are welcome!

## Local Setup

```bash
npm install
npm run typecheck
npm test
npm run build
```

## Guidelines

- Keep modules decoupled via domain ports/interfaces.
- Add unit tests in `tests/` for any new service or guard behavior.
- Ensure `npm run typecheck`, `npm test`, and `npm run build` pass before opening a PR.
