# CI/CD Setup Guide: GitHub & Docker Hub

This guide walks you through the one-time configuration required to activate your automated pipeline.

## 1. Docker Hub Configuration 🐳

You need a repository to store your Docker images and an Access Token for GitHub to log in.

### Step 1.1: Create Repository
1.  Log in to [Docker Hub](https://hub.docker.com/).
2.  Click **Create Repository**.
3.  **Name**: `medschedule` (or whatever you prefer, but it must match your `.github/workflows/release.yml`).
4.  **Visibility**: Public (free) or Private (requires paid plan).
5.  Click **Create**.

### Step 1.2: Generate Access Token
1.  Click on your profile picture (top right) -> **Account Settings**.
2.  Go to **Security** -> **New Access Token**.
3.  **Description**: `GitHub Actions MedSchedule`.
4.  **Access permissions**: `Read, Write, Delete`.
5.  Click **Generate**.
6.  **COPY THIS TOKEN IMMEDIATELY**. You won't see it again. This is your `DOCKERHUB_TOKEN`.

---

## 2. GitHub Configuration 🐙

You need to give GitHub the secrets to access Docker Hub.

### Step 2.1: Add Secrets
1.  Go to your repository on GitHub.
2.  Click **Settings** (top tabs).
3.  In the left sidebar, click **Secrets and variables** -> **Actions**.
4.  Click **New repository secret**.

Add the following three secrets:

| Name | Value | Description |
| :--- | :--- | :--- |
| `DOCKERHUB_USERNAME` | `diegoxdc99` | Your Docker Hub username (NOT your email). |
| `DOCKERHUB_TOKEN` | `dckr_pat_...` | The long token you copied from Docker Hub in Step 1.2. |
| `GH_TOKEN` | `github_pat_...` | GitHub token with write access to contents, issues and pull requests of this repository. |

### Step 2.2: (Optional) Branch Protection
To enforce "Senior" practices, prevent direct pushes to `main`.

1.  In **Settings**, go to **Branches**.
2.  Click **Add branch protection rule**.
3.  **Branch name pattern**: `main`.
4.  Check **Require status checks to pass before merging**.
    - Search for and select `build` (the name of the job in `ci.yml`).
5.  Check **Require a pull request before merging**.
6.  Click **Create**.

---

## 3. Verify Automation ✅

Now that everything is set up:

1.  Make a change in a simplified branch (e.g., `feature/setup-cicd`).
2.  Commit using `pnpm run commit` (Example: `docs: add setup guide`).
3.  Push the branch and open a Pull Request to `main`.
4.  Watch the **CI** workflow run automatically.
5.  Merge the PR.
6.  Watch the **Release** workflow run on `main`.
7.  Check Docker Hub to see your new image!
