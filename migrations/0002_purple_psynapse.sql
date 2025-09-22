CREATE TABLE `ab_loops` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`material_id` text NOT NULL,
	`name` text NOT NULL,
	`start_time_seconds` integer NOT NULL,
	`end_time_seconds` integer NOT NULL,
	`loop_count` integer DEFAULT 0,
	`created_at` text DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`material_id`) REFERENCES `audio_materials`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `subtitles` (
	`id` text PRIMARY KEY NOT NULL,
	`material_id` text NOT NULL,
	`start_time_seconds` integer NOT NULL,
	`end_time_seconds` integer NOT NULL,
	`text` text NOT NULL,
	`sequence` integer NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (`material_id`) REFERENCES `audio_materials`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `training_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`material_id` text NOT NULL,
	`training_mode` text NOT NULL,
	`duration_seconds` integer NOT NULL,
	`completion_rate` integer DEFAULT 0,
	`playback_speed` integer DEFAULT 100,
	`loops_completed` integer DEFAULT 0,
	`notes` text,
	`started_at` text DEFAULT CURRENT_TIMESTAMP,
	`completed_at` text,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`material_id`) REFERENCES `audio_materials`(`id`) ON UPDATE no action ON DELETE no action
);
