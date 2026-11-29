CREATE TABLE "collection_clear_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"amount" integer NOT NULL,
	"deposit_id" integer NOT NULL,
	"previous_last_reset_at" timestamp,
	"cleared_at" timestamp DEFAULT now() NOT NULL,
	"undone_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "collection_clear_events" ADD CONSTRAINT "collection_clear_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;