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

# Development Database Setup
npx tsx scripts/setup-dev-db-simple.ts  # Reset and setup local development database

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
│   ├── api/               # API routes (simplified unified architecture)
│   │   ├── upload/        # Unified file upload endpoints
│   │   ├── series/        # Series management APIs
│   │   ├── materials/     # Material management APIs
│   │   └── auth/          # Authentication APIs
│   └── globals.css        # Global styles with CSS variables
├── components/            # Reusable UI components
├── db/                    # Database schema and migrations
├── lib/                   # Utilities and configurations
│   ├── db/queries/        # Unified data management layer
│   └── api/               # API utilities and middleware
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

The application uses a **simplified unified architecture** with direct Next.js API routes:

- **Authentication**: JWT-based with middleware validation via `getRequestUserId()`
- **Route Structure**: RESTful APIs under `/api/` with simplified patterns
- **Data Validation**: Zod schemas for all inputs
- **Database**: Direct Drizzle ORM access (no proxy pattern overhead)
- **File Storage**: R2 bucket integration for audio/subtitle files

#### Key API Endpoints

- `POST /api/upload` - Single file upload with validation
- `POST /api/upload/batch` - Batch file upload with metadata
- `GET /api/series` - List series with pagination
- `GET /api/series/[id]` - Get series details
- `GET /api/series/[id]/materials` - Get materials in a series
- `GET /api/materials/[id]` - Get material details
- `GET /api/materials/[id]/transcript` - Get material transcript
- `GET /api/materials/[id]/progress` - Get user progress for material

### Frontend Components

Key component categories:
- **UI Components**: shadcn/ui based components in `src/components/ui/`
- **Business Components**: Application-specific components like `AudioPlayer`, `SubtitlePanel`
- **Admin Components**: Data management, user management, file processing
- **Layout Components**: Authentication gates, navigation, error boundaries

## Key Development Patterns

### Database Operations

Use the **unified data management layer** in `src/lib/db/queries/materials.ts` for all database operations:

```typescript
// Import unified query functions
import {
  getMaterialsByUser,
  getSeriesList,
  getSeriesById,
  getSeriesMaterials,
  createMaterial,
  updateMaterial,
  deleteMaterial,
} from '@/lib/db/queries/materials';

// Get materials for a user with pagination
const materials = await getMaterialsByUser(userId, {
  pagination: { page: 1, limit: 20 },
  search: 'japanese',
  difficulty: 'intermediate'
});

// Get series list with pagination
const series = await getSeriesList(userId, {
  pagination: { page: 1, limit: 10 }
});

// Get series details
const seriesDetails = await getSeriesById(userId, seriesId);

// Get materials in a series
const seriesMaterials = await getSeriesMaterials(seriesId, {
  pagination: { page: 1, limit: 50 }
});

// Create a new material
const newMaterial = await createMaterial(userId, {
  title: 'Episode 15: Advanced Grammar',
  description: 'Advanced Japanese grammar lesson',
  categoryId: generalPodcastCategoryId,
  seriesId: specificSeriesCategoryId,
  episodeNumber: 15,
  difficulty: 'intermediate',
  r2ObjectKey: 'audio/episode-15.mp3',
  subtitleR2Key: 'audio/episode-15.json',
});
```

The unified layer handles:
- Database abstraction (D1 for production, SQLite for development)
- Pagination and search
- Error handling and fallbacks
- Consistent response formats
- Series and material relationships

### API Route Structure

All API routes follow this simplified pattern:
- Direct database access via unified data management layer
- Authentication via `getRequestUserId()` helper
- Input validation with Zod schemas
- Consistent error handling with proper HTTP status codes

#### Example API Route Pattern

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getRequestUserId } from '@/lib/api/user';
import { getSeriesList } from '@/lib/db/queries/materials';
import { extractPaginationParams } from '@/lib/utils/pagination';

export async function GET(request: NextRequest) {
  try {
    // Authentication
    const userId = getRequestUserId(request);
    if (!userId) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const pagination = extractPaginationParams(request);
    const result = await getSeriesList(userId, { pagination });
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error in series API:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

### File Upload Processing

The application provides **unified upload endpoints** with comprehensive validation:

#### Single File Upload

```typescript
// POST /api/upload
const formData = new FormData();
formData.append('file', audioFile);
formData.append('fileType', 'audio');
formData.append('categoryId', categoryId);
formData.append('title', 'My Audio Lesson');
formData.append('difficulty', 'intermediate');

const response = await fetch('/api/upload', {
  method: 'POST',
  body: formData,
});
```

#### Batch File Upload

```typescript
// POST /api/upload/batch
const formData = new FormData();
files.forEach(file => formData.append('files', file));

const metadata = {
  files: [
    { title: 'Lesson 1', difficulty: 'beginner' },
    { title: 'Lesson 2', difficulty: 'intermediate' }
  ],
  defaultCategory: categoryId,
  createSeries: { name: 'My Course', description: 'Course description' }
};

formData.append('metadata', JSON.stringify(metadata));

const response = await fetch('/api/upload/batch', {
  method: 'POST',
  body: formData,
});
```

#### Upload Features
- **File Validation**: Audio (MP3, WAV, OGG, M4A) and subtitle (JSON, SRT, VTT) support
- **Size Limits**: 100MB per file, 50 files per batch
- **R2 Storage**: Automatic cloud storage integration
- **Database Integration**: Automatic material and series creation
- **Progress Tracking**: File upload status monitoring
- **Error Handling**: Detailed error messages for failed uploads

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
3. Set up environment variables in `.env.development`:
   ```env
   NODE_ENV=development
   DEV_DB_PATH=./dev.sqlite
   NEXT_PUBLIC_WORKER_URL=http://localhost:53090
   ```
4. Setup local development database: `npx tsx scripts/setup-dev-db-simple.ts`
5. Start development servers:
   - Terminal 1: `npm run dev` (Next.js on port 3001)
   - Terminal 2: `npm run wrangler:dev` (Cloudflare Workers on port 53090)

## Testing and Quality Assurance

- **Linting**: ESLint configuration for TypeScript and React
- **Type Checking**: Strict TypeScript configuration
- **Database**: Use `npm run db:studio` for database inspection
- **Local Testing**: Use Wrangler dev environment for full-stack testing

## Important Notes

### Architecture Improvements (2024)

- **Simplified Unified Architecture**: Removed complex proxy patterns for direct database access
- **Unified Data Management**: Single source of truth in `src/lib/db/queries/materials.ts`
- **Consistent Field Naming**: Fixed database schema to use camelCase consistently (`r2ObjectKey`, `subtitleR2Key`)
- **Enhanced Upload System**: New unified upload endpoints with validation and batch support
- **Improved Error Handling**: Standardized error responses across all APIs

### Legacy System Notes

- **Unified Material System**: All audio content (podcasts, JLPT materials, movies, vlogs) is stored in the `audio_materials` table
- **Migration History**: The codebase migrated from separate `podcast_series`/`podcast_episodes` tables to the unified system (migrations 0009-0011)
- **Podcast Organization**:
  - Series information stored as categories with `type='podcast'`
  - Episodes linked via `seriesId` field pointing to series category
  - Maintains episode ordering with `episodeNumber` field
- **R2 Storage Structure**: Audio files organized by content type (`audio/`, `subtitle/`, etc.)
- **Cloudflare Integration**: Heavy reliance on Cloudflare ecosystem (Workers, D1, R2)
- **File Processing**: Batch upload endpoints in `/api/upload/` for content management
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