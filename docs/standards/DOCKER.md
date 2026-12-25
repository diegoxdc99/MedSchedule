# Docker & Deployment Standards

## 1. Container Optimization
- **Multi-stage Builds**: Always use multi-stage builds to separate the build environment from the runtime environment.
  - *Stage 1*: Build (contains Node.js, source code, devDependencies).
  - *Stage 2*: Run (contains Nginx/Alpine and only the compiled `./dist` assets).
- **Minimal Base Images**: Use Alpine-based images (e.g., `node:26-alpine`, `nginx:alpine`) to reduce attack surface and image size.

## 2. Security Context
- **Non-Root User**: Avoid running containers as `root`. Create a specific user/group (e.g., `nginx`) or use the default non-root user provided by the image if applicable.
- **Privileged Mode**: Never run containers in `--privileged` mode unless strictly required and justified.

## 3. Dockerfile Best Practices
- **Layer Caching**: Order instructions to maximize cache hits (copy `package.json` and install dependencies *before* copying source code).
- **.dockerignore**: Maintain a comprehensive `.dockerignore` file to prevent unnecessary files (`node_modules`, `.git`, `.env`) from bloating the build context.

## 4. Environment Configuration
- **Environment Variables**: Use environment variables for configuration. Do not bake configuration into the image.
- **Example**: Provide a `.env.example` file for reference.

## 5. Orchestration
- **Docker Compose**: Use `docker-compose.yml` for local development orchestration.
- **Healthchecks**: Implement healthchecks in Docker Compose/Dockerfile to ensure services are actually ready.
