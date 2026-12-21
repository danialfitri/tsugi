# Developer setup

You need **Node.js 26** (which includes npm) and **Git**.

## Windows

1. Install Node.js 26 from <https://nodejs.org> (or `winget install OpenJS.NodeJS`).
2. Install Git: `winget install --id Git.Git -e --scope user`.
3. Open a new terminal and check: `node --version` (should start with `v26`) and
   `git --version`.
4. Clone the repository, then in its folder run:

   ```sh
   npm ci
   npm run check
   ```

## macOS

1. Install Node.js 26 from <https://nodejs.org>, or with Homebrew: `brew install node@26`.
   With a version manager (`nvm`, `fnm`), run `nvm use` / `fnm use` in the repo: `.nvmrc`
   selects 26.
2. Git comes with the Xcode Command Line Tools: `xcode-select --install`.
3. Clone the repository, then in its folder run:

   ```sh
   npm ci
   npm run check
   ```

## Run the app

```sh
npm run dev
```

Then open <http://127.0.0.1:5173>. Data is kept in this browser's storage (IndexedDB) only.
`npm run build` makes the installable PWA in `apps/web/dist`, with a strict Content Security
Policy added to the page (the dev server leaves it out because hot reload needs inline scripts).

## End-to-end tests

`npm run e2e` builds the app, serves it and runs three Playwright tests on a phone-sized
screen. They need a browser:

- Use one you already have: set `PLAYWRIGHT_CHANNEL` to `msedge` (Windows) or `chrome`.
  - Windows PowerShell: `$env:PLAYWRIGHT_CHANNEL='msedge'; npm run e2e`
  - macOS: `PLAYWRIGHT_CHANNEL=chrome npm run e2e`
- Or download Playwright's own Chromium once with `npx playwright install chromium`.

The end-to-end tests are not part of `npm run check`.

## Useful scripts

| Script                  | What it does                                         |
| ----------------------- | ---------------------------------------------------- |
| `npm run check`         | Lint, type-check, format, data validation and tests. |
| `npm run dev`           | Starts the app at <http://127.0.0.1:5173>.           |
| `npm run build`         | Builds the PWA.                                      |
| `npm run e2e`           | End-to-end tests in a real browser.                  |
| `npm run test`          | Unit and component tests with coverage.              |
| `npm run test:watch`    | Tests in watch mode.                                 |
| `npm run validate:data` | Checks the generic schedule data.                    |
| `npm run format`        | Formats all files with Prettier.                     |

Line endings are LF on every platform (see `.gitattributes`).
