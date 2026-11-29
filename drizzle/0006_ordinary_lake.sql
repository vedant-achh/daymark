CREATE TABLE "vouch_answers" (
	"token" text PRIMARY KEY NOT NULL,
	"verdict" text NOT NULL,
	"name" text NOT NULL,
	"phone_last4" text,
	"answered_at" timestamp with time zone NOT NULL,
	CONSTRAINT "vouch_answers_verdict" CHECK ("vouch_answers"."verdict" in ('yes', 'no')),
	CONSTRAINT "vouch_answers_name" CHECK (char_length("vouch_answers"."name") between 1 and 60),
	CONSTRAINT "vouch_answers_phone" CHECK ("vouch_answers"."phone_last4" is null or "vouch_answers"."phone_last4" ~ '^[0-9]{4}$')
);
--> statement-breakpoint
CREATE TABLE "vouch_links" (
	"token" text PRIMARY KEY NOT NULL,
	"worker_id" uuid NOT NULL,
	"employer_id" uuid NOT NULL,
	"name" text NOT NULL,
	"worker_name" text NOT NULL,
	"employer_name" text NOT NULL,
	"lang" text NOT NULL,
	"days" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vouch_links_token" CHECK ("vouch_links"."token" ~ '^[A-Za-z0-9_-]{43}$'),
	CONSTRAINT "vouch_links_name" CHECK (char_length("vouch_links"."name") between 1 and 60),
	CONSTRAINT "vouch_links_days" CHECK (jsonb_typeof("vouch_links"."days") = 'array' and jsonb_array_length("vouch_links"."days") between 1 and 124)
);
--> statement-breakpoint
ALTER TABLE "vouch_answers" ADD CONSTRAINT "vouch_answers_token_vouch_links_token_fk" FOREIGN KEY ("token") REFERENCES "public"."vouch_links"("token") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vouch_links" ADD CONSTRAINT "vouch_links_worker_id_workers_id_fk" FOREIGN KEY ("worker_id") REFERENCES "public"."workers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vouch_links" ADD CONSTRAINT "vouch_links_employer_id_employers_id_fk" FOREIGN KEY ("employer_id") REFERENCES "public"."employers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE FUNCTION vouch_answers_refuse_update() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'vouch answers are append-only';
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER vouch_answers_append_only BEFORE UPDATE ON vouch_answers
FOR EACH ROW EXECUTE FUNCTION vouch_answers_refuse_update();