# Tsugi

**Tsugi** (次, "next") is a free, open-source, local-first car and motorcycle maintenance tracker.
It answers one question: **what is due next?**

- Works offline as an installable web app (PWA).
- Your data stays on your device. No account, no telemetry.
- Plain, versioned export so your records are always yours.

> Status: early development. Nothing to install yet.

## Repository layout

| Path                 | What it is                                              |
| -------------------- | ------------------------------------------------------- |
| `apps/web`           | The web app (placeholder for now).                      |
| `packages/schema`    | `@tsugi/schema`: data shapes and validation.            |
| `packages/scheduler` | `@tsugi/scheduler`: works out when each service is due. |
| `docs/`              | Decisions and developer setup.                          |

## Quick start for developers

See [docs/dev-setup.md](docs/dev-setup.md). In short:

```sh
npm ci
npm run check
```

## Licence

Code: [Apache-2.0](LICENSE). Maintenance data (service intervals and similar): CC BY 4.0.
See [docs/decisions.md](docs/decisions.md).
