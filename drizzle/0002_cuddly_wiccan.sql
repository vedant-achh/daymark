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
ALTER TABLE "agent_usage" ADD CONSTRAINT "agent_usage_worker_id_workers_id_fk" FOREIGN KEY ("worker_id") REFERENCES "public"."workers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agent_usage_device_at_idx" ON "agent_usage" USING btree ("device","at");--> statement-breakpoint
CREATE INDEX "agent_usage_conversation_id_idx" ON "agent_usage" USING btree ("conversation_id");