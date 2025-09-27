-- Fix inconsistent field naming in audio_materials table
-- Change from snake_case to camelCase for consistency with TypeScript code

-- Step 1: Add new columns with camelCase names
ALTER TABLE audio_materials ADD COLUMN r2ObjectKey TEXT NOT NULL DEFAULT '';
ALTER TABLE audio_materials ADD COLUMN subtitleR2Key TEXT;

-- Step 2: Copy data from old columns to new columns
UPDATE audio_materials SET r2ObjectKey = r2_object_key;
UPDATE audio_materials SET subtitleR2Key = subtitle_r2_key;

-- Step 3: Drop the old columns
ALTER TABLE audio_materials DROP COLUMN r2_object_key;
ALTER TABLE audio_materials DROP COLUMN subtitle_r2_key;

-- Step 4: Fix the same inconsistency in file_uploads table
ALTER TABLE file_uploads ADD COLUMN r2ObjectKey TEXT NOT NULL DEFAULT '';
UPDATE file_uploads SET r2ObjectKey = r2_object_key;
ALTER TABLE file_uploads DROP COLUMN r2_object_key;