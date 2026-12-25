# CI/CD & Automation Guide

This project uses **Semantic Release** and **GitHub Actions** to automate versioning, changelog generation, and Docker image publishing.

## 🚀 Workflow Overview

1.  **Develop**: Create a branch for your feature or fix.
2.  **Commit**: Use `pnpm run commit` to create standardized commit messages (e.g., `feat: add new login screen`).
3.  **Pull Request**: Open a PR to `main`.
    - The **CI** workflow triggers automatically to run linting, tests with minimum coverage (see `vitest.config.ts`) and the build.
4.  **Merge**: When the PR is merged into `main`:
    - The **Release** workflow triggers.
    - **Semantic Release** analyzes the commits since the last tag.
    - If a release is warranted (feat/fix/perf), it:
        - Bumps the version (e.g., 1.0.0 -> 1.1.0).
        - Generates/Updates `CHANGELOG.md`.
        - Creates a GitHub Release.
        - Publishes the Docker image to Docker Hub.

## 🔑 Required Secrets

To enable the automation, ensure the following secrets are set in GitHub (Settings > Secrets and variables > Actions):

| Secret Name | Description |
| :--- | :--- |
| `DOCKERHUB_USERNAME` | Your Docker Hub username. |
| `DOCKERHUB_TOKEN` | Your Docker Hub access token (Read/Write/Delete). |

Releases use the `GITHUB_TOKEN` that GitHub Actions creates for each run, so there is no personal token to renew. If `main` gets branch protection, that token must be allowed to push the release commit.

## 🛠️ Tools Used

- **[Semantic Release](https://github.com/semantic-release/semantic-release)**: Fully automated version management and package publishing.
- **[Commitizen](https://github.com/commitizen/cz-cli)**: Command line utility to create standardized commit messages.
- **[Husky](https://typicode.github.io/husky/#/)**: Git hooks to enforce commit message standards (`commitlint`).

## 🧰 Toolchain Versions

- **Node.js**: `.node-version` (used by `fnm`/`nvm`-style managers and by GitHub Actions). The Dockerfile base image must match it.
- **pnpm**: `packageManager` in `package.json` (used by GitHub Actions and the Dockerfile).
- **TypeScript**: kept below 6.1 until `typescript-eslint` supports newer versions.

## 📦 Docker Support

The application is automatically built and pushed to Docker Hub on every release.
- **Image**: `diegoxdc99/medschedule` (Update this in `release.yml` if different)
- **Tags**: `:latest`, `:<version>`
- **Platforms**: `linux/amd64` (Standard x86) and `linux/arm64` (Apple Silicon, Raspberry Pi).

