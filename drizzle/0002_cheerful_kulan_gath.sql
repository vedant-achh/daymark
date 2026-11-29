CREATE TABLE "agent_usage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"worker_id" uuid NOT NULL,
	"device" text NOT NULL,
	"kind" text NOT NULL,
	"conversation_id" text,
	"chars" integer,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "consents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"worker_id" uuid NOT NULL,
	"on" boolean NOT NULL,
	"notice_version" text NOT NULL,
	"notice_hash" text NOT NULL,
	"how" text NOT NULL,
	"said" text,
	"mode" text NOT NULL,
	"shown" text NOT NULL,
	"at" timestamp with time zone NOT NULL,
	CONSTRAINT "consents_words_kept" CHECK ("consents"."how" <> 'words' or "consents"."said" is not null)
);
--> statement-breakpoint
CREATE TABLE "deletions" (
	"worker_id" uuid PRIMARY KEY NOT NULL,
	"requested_at" timestamp with time zone NOT NULL,
	"delete_after" timestamp with time zone NOT NULL,
	"how" text NOT NULL,
	"said" text,
	"mode" text NOT NULL,
	CONSTRAINT "deletions_after_request" CHECK ("deletions"."delete_after" > "deletions"."requested_at"),
	CONSTRAINT "deletions_words_kept" CHECK ("deletions"."how" <> 'words' or "deletions"."said" is not null)
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"worker_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"lang" text NOT NULL,
	"title" text NOT NULL,
	"covers_from" date,
	"covers_to" date,
	"last_receipt" text,
	"model" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "documents_covers" CHECK (("documents"."covers_from" is null) = ("documents"."covers_to" is null) and "documents"."covers_from" <= "documents"."covers_to"),
	CONSTRAINT "documents_last_receipt" CHECK ("documents"."last_receipt" ~ '^[0-9a-f]{8}$')
);
--> statement-breakpoint
CREATE TABLE "pack_answers" (
	"worker_id" uuid NOT NULL,
	"field" text NOT NULL,
	"value" text NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "pack_answers_worker_id_field_pk" PRIMARY KEY("worker_id","field")
);
--> statement-breakpoint
ALTER TABLE "agent_usage" ADD CONSTRAINT "agent_usage_worker_id_workers_id_fk" FOREIGN KEY ("worker_id") REFERENCES "public"."workers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consents" ADD CONSTRAINT "consents_worker_id_workers_id_fk" FOREIGN KEY ("worker_id") REFERENCES "public"."workers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deletions" ADD CONSTRAINT "deletions_worker_id_workers_id_fk" FOREIGN KEY ("worker_id") REFERENCES "public"."workers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_worker_id_workers_id_fk" FOREIGN KEY ("worker_id") REFERENCES "public"."workers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pack_answers" ADD CONSTRAINT "pack_answers_worker_id_workers_id_fk" FOREIGN KEY ("worker_id") REFERENCES "public"."workers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agent_usage_device_at_idx" ON "agent_usage" USING btree ("device","at");--> statement-breakpoint
CREATE INDEX "agent_usage_conversation_id_idx" ON "agent_usage" USING btree ("conversation_id");