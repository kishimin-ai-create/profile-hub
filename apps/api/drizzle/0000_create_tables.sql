CREATE TABLE `favourites` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`created_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	`updated_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`link` text NOT NULL,
	`display_order` integer NOT NULL,
	CONSTRAINT "favourites_link_check" CHECK(link LIKE 'http://_%' OR link LIKE 'https://_%')
);
--> statement-breakpoint
CREATE INDEX `favourites_display_order_index` ON `favourites` (`display_order`);--> statement-breakpoint
CREATE TABLE `portfolios` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`created_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	`updated_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	`section` text NOT NULL,
	`name` text NOT NULL,
	`summary` text NOT NULL,
	`technologies` text NOT NULL,
	`repository_url` text,
	`demo_url` text,
	`image_url` text,
	`display_order` integer NOT NULL,
	CONSTRAINT "portfolios_section_check" CHECK(section IN ('engineering', 'hobby'))
);
--> statement-breakpoint
CREATE INDEX `portfolios_section_display_order_index` ON `portfolios` (`section`,`display_order`);--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`created_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	`updated_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	`name` text NOT NULL,
	`title` text NOT NULL,
	`bio` text NOT NULL,
	`avatar` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `skills` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`created_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	`updated_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	`name` text NOT NULL,
	`display_order` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `skills_display_order_index` ON `skills` (`display_order`);--> statement-breakpoint
CREATE TABLE `social_links` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`created_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	`updated_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	`section` text NOT NULL,
	`kind` text NOT NULL,
	`url` text NOT NULL,
	`display_order` integer NOT NULL,
	CONSTRAINT "social_links_section_check" CHECK(section IN ('engineering', 'hobby'))
);
--> statement-breakpoint
CREATE INDEX `social_links_section_display_order_index` ON `social_links` (`section`,`display_order`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`created_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	`updated_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);