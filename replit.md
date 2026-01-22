# Chord Inversion Trainer

## Overview

A configurable chord inversion drill tool for musicians. Users select which chords and inversions to practice, configure session parameters (question count, duration, manual/timer mode), then the app displays random chord prompts for practice. The application tracks completed sessions in a database for history purposes.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight client-side routing)
- **State Management**: TanStack React Query for server state, React useState/localStorage for local state
- **Styling**: Tailwind CSS with shadcn/ui component library (New York style)
- **Animations**: Framer Motion for smooth transitions between training states
- **Build Tool**: Vite with path aliases (@/ for client/src, @shared for shared)

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript (ESM modules)
- **API Design**: RESTful endpoints defined in shared/routes.ts with Zod validation
- **Database ORM**: Drizzle ORM with PostgreSQL dialect

### Data Flow
1. Setup page stores training settings in localStorage
2. Training page reads settings, generates random chord questions client-side
3. On session completion, Summary page posts session stats to backend
4. Backend persists session to PostgreSQL via Drizzle

### Key Design Patterns
- **Shared Schema**: Database schema and API contracts defined in /shared, imported by both client and server
- **Type-Safe API**: Zod schemas validate both request inputs and response outputs
- **Component Library**: shadcn/ui components with custom music-specific variants (MusicCheckbox, MusicSlider, MusicSwitch)

## External Dependencies

### Database
- **PostgreSQL**: Primary data store, connection via DATABASE_URL environment variable
- **Drizzle ORM**: Schema management and queries
- **drizzle-kit**: Database migrations via `db:push` command

### Frontend Libraries
- **@tanstack/react-query**: Server state management and caching
- **framer-motion**: Animation library for chord transitions
- **canvas-confetti**: Celebration effects on session completion
- **@radix-ui/***: Accessible UI primitives (used by shadcn/ui)
- **wouter**: Minimal client-side router

### Development Tools
- **Vite**: Frontend bundler with HMR
- **esbuild**: Server bundling for production
- **tsx**: TypeScript execution for development