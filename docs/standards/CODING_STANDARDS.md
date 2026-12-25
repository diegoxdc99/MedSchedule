# Coding Standards & Best Practices

## 1. Core Principles
- **Senior Mindset**: Analyze requirements before coding. Identify edge cases, potential performance bottlenecks, and maintainability concerns.
- **Architectural Integrity**: Adhere to the existing project structure. Improvements are welcome but must be discussed and justified.
- **"Clean Code"**: Code must be self-documenting, modular, and easy to test.
- **Strict Typing**: TypeScript is not optional. `any` is forbidden.

## 2. React & TypeScript Guidelines
- **Functional Components**: Use functional components with hooks. Avoid class components.
- **Hooks Rules**: Follow strict rules of hooks. Custom hooks should be extracted for reusable logic.
- **Props Interface**: Define a specific `interface` for component props (don't use inline types).
- **State Management**: Prefer local state for simple components. Use Context or external stores only when necessary (avoid prop drilling).

## 3. Project Structure
- `src/components`: UI Components (atomic design preferred).
- `src/hooks`: Custom React hooks.
- `src/utils`: Helper functions and logic independent of UI.
- `src/types`: Shared TypeScript interfaces and types.
- `src/api`: API integration code (if applicable).

## 4. Naming Conventions
- **Files**: `PascalCase.tsx` for components, `camelCase.ts` for utilities/hooks.
- **Variables/Functions**: `camelCase` (e.g., `handleSubmit`, `userData`).
- **Interfaces/Types**: `PascalCase` (e.g., `UserProps`, `ApiResponse`).
- **Constants**: `UPPER_SNAKE_CASE` for global constants.

## 5. Error Handling
- **Graceful Degradation**: The UI should never break completely. Use Error Boundaries.
- **User Feedback**: Always provide visual feedback for errors (toasts, alerts, helper text).
- **Logging**: Log errors to console in development, but ensure sensitive data is not logged in production.

## 6. Testing
- Write unit tests for complex logic (using Vitest).
- Ensure critical paths are covered.
