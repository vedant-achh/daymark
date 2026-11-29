CREATE TABLE "clips" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"worker_id" uuid NOT NULL,
	"card_id" uuid NOT NULL,
	"sha256" text NOT NULL,
	"mime" text NOT NULL,
	"ms" integer NOT NULL,
	"bytes" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "clips_card_id_unique" UNIQUE("card_id"),
	CONSTRAINT "clips_sha256" CHECK ("clips"."sha256" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "clips_ms" CHECK ("clips"."ms" between 1 and 30000),
	CONSTRAINT "clips_bytes" CHECK (octet_length("clips"."bytes") between 1 and 131072)
);
--> statement-breakpoint
CREATE TABLE "coworkers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"worker_id" uuid NOT NULL,
	"employer_id" uuid NOT NULL,
	"name" text NOT NULL,
	"phone" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "restore_codes" (
	"worker_id" uuid PRIMARY KEY NOT NULL,
	"hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "restore_codes_hash_unique" UNIQUE("hash"),
	CONSTRAINT "restore_codes_hash" CHECK ("restore_codes"."hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
ALTER TABLE "cards" ADD COLUMN "client_key" text;--> statement-breakpoint
ALTER TABLE "consents" ADD COLUMN "recordings" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "clip_sha256" text;--> statement-breakpoint
ALTER TABLE "clips" ADD CONSTRAINT "clips_worker_id_workers_id_fk" FOREIGN KEY ("worker_id") REFERENCES "public"."workers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clips" ADD CONSTRAINT "clips_card_id_cards_id_fk" FOREIGN KEY ("card_id") REFERENCES "public"."cards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coworkers" ADD CONSTRAINT "coworkers_worker_id_workers_id_fk" FOREIGN KEY ("worker_id") REFERENCES "public"."workers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coworkers" ADD CONSTRAINT "coworkers_employer_id_employers_id_fk" FOREIGN KEY ("employer_id") REFERENCES "public"."employers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "restore_codes" ADD CONSTRAINT "restore_codes_worker_id_workers_id_fk" FOREIGN KEY ("worker_id") REFERENCES "public"."workers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "cards_worker_client_key_idx" ON "cards" USING btree ("worker_id","client_key");--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_clip_sha256" CHECK ("entries"."clip_sha256" ~ '^[0-9a-f]{64}$');