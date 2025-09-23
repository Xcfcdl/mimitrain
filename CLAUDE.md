# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Mimi-Train (耳トレ) is a Japanese listening training platform with a "bring your own materials" approach. It's built as a full-stack application with:

- **Frontend**: Next.js 15+ (App Router) + TypeScript + Tailwind CSS + shadcn/ui
- **Backend**: Cloudflare Workers (Hono framework + Zod validation)
- **Database**: Cloudflare D1 (SQLite) with Drizzle ORM
- **Storage**: Cloudflare R2 for audio files and subtitles
- **Authentication**: JWT-based with role-based access control

## Development Commands

```bash
# Development
npm run dev              # Start Next.js development server
npm run wrangler:dev     # Start Cloudflare Workers development

# Build and Deploy
npm run build            # Build Next.js application
npm run start            # Start production Next.js server
npm run wrangler:deploy  # Deploy to Cloudflare Workers

# Code Quality
npm run lint             # Run ESLint

# Database Operations
npm run db:generate      # Generate Drizzle migrations
npm run db:migrate       # Apply migrations to D1 database
npm run db:studio        # Open Drizzle Studio (database GUI)
npm run db:push          # Push schema changes directly

# Batch Operations
npm run batch-upload     # Run podcast batch upload script
```

## Architecture Overview

### Core Application Structure

```
src/
├── app/                    # Next.js App Router
│   ├── (auth)/            # Authentication pages (login, register)
│   ├── admin/             # Admin dashboard and management
│   ├── dashboard/         # User dashboard
│   ├── api/               # API routes (Next.js + Cloudflare Workers)
│   └── globals.css        # Global styles with CSS variables
├── components/            # Reusable UI components
├── db/                    # Database schema and migrations
├── lib/                   # Utilities and configurations
└── index.ts               # Cloudflare Workers entry point
```

### Database Schema Architecture

The application uses a **unified material-based approach** that consolidates all audio content into a single table structure:

#### Core Tables

- **users**: User accounts with role-based access (`member`/`super_admin`)
- **activation_codes**: User activation system
- **audio_materials**: **Unified table for all audio content** (podcasts, JLPT materials, movies, etc.)
- **categories**: Material categorization (JLPT levels, podcast series, content types)
- **tags**: Flexible tagging system with many-to-many relationship
- **training_progress**: User progress tracking per material
- **training_sessions**: Complete training session records

#### Unified Audio Materials Structure

The `audio_materials` table serves as the central repository for all audio content:

```typescript
// Key fields in audio_materials table
{
  id: string                    // Unique material ID
  userId: string                // Owner of the material
  categoryId: string            // References categories.id
  title: string                 // Material title
  description?: string          // Optional description
  r2ObjectKey: string          // R2 storage key for audio file
  subtitleR2Key?: string       // R2 storage key for subtitle file
  difficulty: string           // 'beginner' | 'intermediate' | 'advanced'
  durationSeconds?: number     // Audio duration
  status: string               // 'processing' | 'ready' | 'error'

  // Podcast-specific fields (for series organization)
  seriesId?: string            // References categories.id (for podcast series)
  episodeNumber?: number       // Episode number within series
  originalFilename?: string    // Original uploaded filename
  metadata?: string            // JSON metadata (additional info)
}
```

#### Material Organization Strategy

1. **General Materials**: Use `categoryId` for broad categorization (JLPT N1, N2, etc.)
2. **Podcast Series**:
   - Podcast series stored as categories with `type='podcast'`
   - Individual episodes use `seriesId` to reference the series category
   - `episodeNumber` for ordering within series
3. **Flexible Tagging**: Use `material_tags` junction table for cross-cutting concerns

### API Architecture

The application runs on Cloudflare Workers using Hono framework:

- **Authentication**: JWT-based with middleware validation
- **Route Structure**: RESTful APIs under `/api/`
- **Data Validation**: Zod schemas for all inputs
- **Database**: Drizzle ORM with D1 SQLite
- **File Storage**: R2 bucket integration for audio/subtitle files

### Frontend Components

Key component categories:
- **UI Components**: shadcn/ui based components in `src/components/ui/`
- **Business Components**: Application-specific components like `AudioPlayer`, `SubtitlePanel`
- **Admin Components**: Data management, user management, file processing
- **Layout Components**: Authentication gates, navigation, error boundaries

## Key Development Patterns

### Database Operations

Always use Drizzle ORM with prepared statements. Here are common patterns for the unified material system:

```typescript
// Query all materials for a user
const userMaterials = await db.select()
  .from(audioMaterials)
  .where(eq(audioMaterials.userId, userId));

// Query podcast episodes in a series
const seriesEpisodes = await db.select()
  .from(audioMaterials)
  .where(and(
    eq(audioMaterials.seriesId, seriesId),
    isNotNull(audioMaterials.episodeNumber)
  ))
  .orderBy(audioMaterials.episodeNumber);

// Query materials by category (e.g., JLPT N3)
const jlptMaterials = await db.select()
  .from(audioMaterials)
  .innerJoin(categories, eq(audioMaterials.categoryId, categories.id))
  .where(eq(categories.name, 'JLPT N3'));

// Create a new podcast episode
await db.insert(audioMaterials).values({
  id: nanoid(),
  userId: userId,
  categoryId: generalPodcastCategoryId,  // General podcast category
  seriesId: specificSeriesCategoryId,    // Specific series category
  episodeNumber: 15,
  title: 'Episode 15: Advanced Grammar',
  r2ObjectKey: 'podcasts/series-123/episode-15.mp3',
  subtitleR2Key: 'podcasts/series-123/episode-15.json',
  difficulty: 'intermediate',
  status: 'ready'
});
```

### API Route Structure

All API routes follow this pattern:
- Input validation with Zod schemas
- Authentication/authorization checks
- Business logic execution
- Consistent error handling

### File Upload Processing

The application supports batch file uploads with:
- Audio file validation (MP3, WAV, etc.)
- Subtitle file parsing (SRT, VTT)
- R2 storage integration
- Metadata extraction and database insertion

### Authentication Flow

- JWT tokens issued by Cloudflare Workers
- Role-based access control (`super_admin` vs `member`)
- Protected routes with middleware validation
- Activation code system for user registration

## Environment Configuration

### Required Environment Variables

Configure in `wrangler.toml` or Cloudflare Dashboard:

```toml
[vars]
JWT_SECRET = "your-jwt-secret-here"
ENVIRONMENT = "development"

[[d1_databases]]
binding = "DB"
database_name = "mimi-train-db"

[[r2_buckets]]
binding = "BUCKET"
bucket_name = "mimi-train-storage"
```

### Local Development Setup

1. Install dependencies: `npm install`
2. Configure `wrangler.toml` with your D1 database ID and R2 bucket
3. Set up environment variables
4. Run database migrations: `npm run db:migrate`
5. Start development: `npm run dev`

## Testing and Quality Assurance

- **Linting**: ESLint configuration for TypeScript and React
- **Type Checking**: Strict TypeScript configuration
- **Database**: Use `npm run db:studio` for database inspection
- **Local Testing**: Use Wrangler dev environment for full-stack testing

## Important Notes

- **Unified Material System**: All audio content (podcasts, JLPT materials, movies, vlogs) is stored in the `audio_materials` table
- **Migration History**: The codebase migrated from separate `podcast_series`/`podcast_episodes` tables to the unified system (migrations 0009-0011)
- **Podcast Organization**:
  - Series information stored as categories with `type='podcast'`
  - Episodes linked via `seriesId` field pointing to series category
  - Maintains episode ordering with `episodeNumber` field
- **R2 Storage Structure**: Audio files organized by content type (`podcasts/`, `jlpt/`, etc.)
- **Cloudflare Integration**: Heavy reliance on Cloudflare ecosystem (Workers, D1, R2)
- **File Processing**: Batch upload scripts in `/scripts/` directory for content management
- **Admin Features**: Comprehensive admin panel for user and content management
- **Mobile Responsive**: UI built with Tailwind CSS for responsive design

## Common Pitfalls

- Always validate file uploads before R2 storage
- Use parameterized queries to prevent SQL injection
- Check user authentication and authorization on protected routes
- Handle Cloudflare Workers runtime limitations (CPU time, memory)
- Use proper error handling for async database operations

### Material System Specific Pitfalls

- **Series vs Category Confusion**: Remember that podcast series are stored as categories with `type='podcast'`, while `seriesId` in materials points to these series categories
- **Episode Numbering**: Always check for existing episode numbers when creating new podcast episodes to avoid conflicts
- **R2 Key Patterns**: Maintain consistent R2 storage paths (`podcasts/{seriesId}/{filename}` for podcasts, `jlpt/{level}/{filename}` for JLPT materials)
- **Metadata Field**: The `metadata` field contains JSON strings - always parse/stringify when reading/writing
- **Null Series ID**: Non-podcast materials should have `seriesId` and `episodeNumber` as null