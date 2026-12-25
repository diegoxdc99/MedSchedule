# Security Guidelines

## 1. General Security
- **OWASP Top 10**: Keep the OWASP Top 10 vulnerabilities in mind during development (Injection, Broken Auth, Sensitive Data Exposure, etc.).
- **Principle of Least Privilege**: Components and services should only have the access they strictly need.

## 2. Input Validation & Sanitization
- **Client-Side**: Validate all forms (email format, password strength, required fields).
- **Sanitization**: Never render raw HTML from untrusted sources. Use React's built-in protection (JSX) and avoid `dangerouslySetInnerHTML` unless absolutely necessary and sanitized.

## 3. Dependency Management
- **Audit**: Regularly run `npm audit` or `pnpm audit`.
- **Updates**: Keep dependencies up to date, especially those with known security vulnerabilities.
- **Lockfile**: Always commit `pnpm-lock.yaml` to ensure reproducible and secure builds.

## 4. Sensitive Data
- **No Hardcoded Secrets**: NEVER commit API keys, passwords, or tokens to git. Use `.env` files.
- **Local Storage**: Do not store sensitive data (PII, tokens) in LocalStorage/SessionStorage if possible. Use HttpOnly cookies or memory storage.
  - *Accepted exception*: the schedule (medication, patient name and doses) is kept in LocalStorage because the app has no backend. It never leaves the browser, and the **Clear** button removes it.

## 5. Network Security
- **HTTPS**: Start all URLs with `https://`.
- **Headers**: Implement secure headers (Content-Security-Policy, X-Frame-Options, etc.) in the deployment configuration (e.g., Nginx).
