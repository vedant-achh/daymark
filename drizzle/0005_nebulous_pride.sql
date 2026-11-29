CREATE TABLE "hisaab_answers" (
	"document_id" uuid PRIMARY KEY NOT NULL,
	"verdict" text NOT NULL,
	"note" text,
	"answered_at" timestamp with time zone NOT NULL,
	CONSTRAINT "hisaab_answers_verdict" CHECK ("hisaab_answers"."verdict" in ('ok', 'wrong')),
	CONSTRAINT "hisaab_answers_note" CHECK ("hisaab_answers"."note" is null or ("hisaab_answers"."verdict" = 'wrong' and char_length("hisaab_answers"."note") between 1 and 280))
);
--> statement-breakpoint
CREATE TABLE "hisaab_links" (
	"token" text PRIMARY KEY NOT NULL,
	"document_id" uuid NOT NULL,
	"worker_id" uuid NOT NULL,
	"employer_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hisaab_links_document_id_unique" UNIQUE("document_id"),
	CONSTRAINT "hisaab_links_token" CHECK ("hisaab_links"."token" ~ '^[A-Za-z0-9_-]{43}$')
);
--> statement-breakpoint
ALTER TABLE "hisaab_answers" ADD CONSTRAINT "hisaab_answers_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hisaab_links" ADD CONSTRAINT "hisaab_links_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hisaab_links" ADD CONSTRAINT "hisaab_links_worker_id_workers_id_fk" FOREIGN KEY ("worker_id") REFERENCES "public"."workers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hisaab_links" ADD CONSTRAINT "hisaab_links_employer_id_employers_id_fk" FOREIGN KEY ("employer_id") REFERENCES "public"."employers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE FUNCTION hisaab_answers_refuse_update() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'hisaab answers are append-only';
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER hisaab_answers_append_only BEFORE UPDATE ON hisaab_answers
FOR EACH ROW EXECUTE FUNCTION hisaab_answers_refuse_update();