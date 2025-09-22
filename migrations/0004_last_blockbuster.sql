ALTER TABLE `audio_materials` ADD `category` text NOT NULL;--> statement-breakpoint
ALTER TABLE `audio_materials` ADD `tags` text;--> statement-breakpoint
ALTER TABLE `audio_materials` ADD `difficulty` text NOT NULL;--> statement-breakpoint
ALTER TABLE `audio_materials` DROP COLUMN `transcript`;