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

## Useful scripts

| Script               | What it does                              |
| -------------------- | ----------------------------------------- |
| `npm run check`      | Lint, type-check, format check and tests. |
| `npm run test`       | Tests with coverage.                      |
| `npm run test:watch` | Tests in watch mode.                      |
| `npm run format`     | Formats all files with Prettier.          |

Line endings are LF on every platform (see `.gitattributes`).
