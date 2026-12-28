# Form Frontend

React frontend for the GDG Form Service.

## Setup

```bash
# Install dependencies
bun install

# Create local env
cp .env.example .env.local

# Run development server
bun run dev
```

## Tests

Run `bun run test --run` for a single Vitest pass or `bun run test` for watch mode.

Public form pages hide inputs and submission controls when a form is inactive,
has not started, or has passed its deadline. Availability messages reuse the
existing Turkish submission-error copy. Client checks improve the display flow;
backend submission validation remains authoritative. Date boundaries are
inclusive, ISO timezone offsets are respected, and timezone-naive API datetimes
are interpreted as UTC to match the backend.

## Environment

```bash
VITE_FORM_SERVICE_URL=http://localhost:8002
```

## Project Structure

```
src/
├── components/      # Reusable components
├── pages/           # Page components
├── hooks/           # Custom hooks
├── utils/           # Helper functions
├── types/           # TypeScript types
├── services/        # API calls
└── App.tsx
```

## Code Quality

```bash
# Lint code
bun run lint

# Fix lint issues
bun run lint:fix

# Format code
bun run format
```
