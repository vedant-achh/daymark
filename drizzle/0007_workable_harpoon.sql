ALTER TABLE "workers" ADD COLUMN "gender" text;--> statement-breakpoint
ALTER TABLE "workers" ADD COLUMN "district" text;--> statement-breakpoint
ALTER TABLE "workers" ADD COLUMN "pincode" text;--> statement-breakpoint
ALTER TABLE "workers" ADD COLUMN "phone" text;--> statement-breakpoint
ALTER TABLE "workers" ADD COLUMN "years_in_work" integer;--> statement-breakpoint
ALTER TABLE "workers" ADD CONSTRAINT "workers_gender" CHECK ("workers"."gender" is null or "workers"."gender" in ('female', 'male', 'other'));--> statement-breakpoint
ALTER TABLE "workers" ADD CONSTRAINT "workers_district" CHECK ("workers"."district" is null or char_length("workers"."district") between 1 and 60);--> statement-breakpoint
ALTER TABLE "workers" ADD CONSTRAINT "workers_pincode" CHECK ("workers"."pincode" is null or "workers"."pincode" ~ '^[1-9][0-9]{5}$');--> statement-breakpoint
ALTER TABLE "workers" ADD CONSTRAINT "workers_phone" CHECK ("workers"."phone" is null or "workers"."phone" ~ '^[6-9][0-9]{9}$');--> statement-breakpoint
ALTER TABLE "workers" ADD CONSTRAINT "workers_years" CHECK ("workers"."years_in_work" is null or "workers"."years_in_work" between 0 and 70);