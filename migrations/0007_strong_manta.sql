CREATE TABLE `transcript_segments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`material_id` text NOT NULL,
	`start_time` integer NOT NULL,
	`end_time` integer NOT NULL,
	`text_original` text NOT NULL,
	`text_translation` text,
	`word_timings` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (`material_id`) REFERENCES `audio_materials`(`id`) ON UPDATE no action ON DELETE no action
);
