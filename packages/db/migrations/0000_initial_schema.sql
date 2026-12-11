CREATE TYPE "public"."ai_task" AS ENUM('session_review', 'schedule_check', 'plan_builder', 'note_insights', 'equipment_scan', 'voice_to_sets');--> statement-breakpoint
CREATE TYPE "public"."block_type" AS ENUM('single', 'superset', 'circuit');--> statement-breakpoint
CREATE TYPE "public"."distance_unit" AS ENUM('yd', 'm');--> statement-breakpoint
CREATE TYPE "public"."equipment_kind" AS ENUM('barbell', 'ez_bar', 'dumbbell_handle', 'fixed_dumbbell', 'plate', 'kettlebell', 'sandbag', 'cable_stack', 'band', 'bench', 'rack', 'pullup_bar', 'landmine', 'heavy_bag', 'odd_object', 'other');--> statement-breakpoint
CREATE TYPE "public"."exercise_status" AS ENUM('priority', 'active', 'optional', 'daily', 'excluded');--> statement-breakpoint
CREATE TYPE "public"."goal_status" AS ENUM('active', 'achieved', 'abandoned');--> statement-breakpoint
CREATE TYPE "public"."goal_type" AS ENUM('maintain_strength', 'build_strength', 'build_endurance', 'strength_endurance', 'other');--> statement-breakpoint
CREATE TYPE "public"."insight_status" AS ENUM('open', 'applied', 'dismissed');--> statement-breakpoint
CREATE TYPE "public"."job_status" AS ENUM('pending', 'running', 'succeeded', 'failed');--> statement-breakpoint
CREATE TYPE "public"."limitation_status" AS ENUM('active', 'monitoring', 'resolved');--> statement-breakpoint
CREATE TYPE "public"."media_kind" AS ENUM('image', 'video', 'animation');--> statement-breakpoint
CREATE TYPE "public"."missed_day_policy" AS ENUM('ask', 'slide', 'skip');--> statement-breakpoint
CREATE TYPE "public"."movement_pattern" AS ENUM('push', 'pull', 'squat', 'hinge', 'lunge', 'carry', 'core', 'conditioning', 'mobility', 'recovery', 'other');--> statement-breakpoint
CREATE TYPE "public"."muscle_group" AS ENUM('chest', 'front_delts', 'side_delts', 'rear_delts', 'upper_back', 'lats', 'lower_back', 'biceps', 'triceps', 'forearms_grip', 'abs', 'obliques', 'glutes', 'quads', 'hamstrings', 'adductors', 'calves', 'neck', 'full_body');--> statement-breakpoint
CREATE TYPE "public"."muscle_involvement" AS ENUM('primary', 'secondary');--> statement-breakpoint
CREATE TYPE "public"."note_insight_kind" AS ENUM('intention', 'pain', 'equipment_limit', 'preference', 'pr', 'other');--> statement-breakpoint
CREATE TYPE "public"."note_source" AS ENUM('typed', 'voice', 'import');--> statement-breakpoint
CREATE TYPE "public"."post_kind" AS ENUM('tip', 'guide', 'product', 'announcement');--> statement-breakpoint
CREATE TYPE "public"."post_status" AS ENUM('draft', 'published', 'archived');--> statement-breakpoint
CREATE TYPE "public"."program_status" AS ENUM('draft', 'active', 'completed', 'archived');--> statement-breakpoint
CREATE TYPE "public"."record_source" AS ENUM('manual', 'ai_photo', 'ai_note', 'import');--> statement-breakpoint
CREATE TYPE "public"."review_status" AS ENUM('draft', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."schedule_source" AS ENUM('program', 'manual');--> statement-breakpoint
CREATE TYPE "public"."schedule_status" AS ENUM('planned', 'in_progress', 'completed', 'skipped', 'missed');--> statement-breakpoint
CREATE TYPE "public"."session_status" AS ENUM('in_progress', 'completed', 'abandoned');--> statement-breakpoint
CREATE TYPE "public"."set_scheme" AS ENUM('straight', 'drop', 'pyramid', 'timed_block', 'custom');--> statement-breakpoint
CREATE TYPE "public"."set_side" AS ENUM('both', 'left', 'right');--> statement-breakpoint
CREATE TYPE "public"."set_tag" AS ENUM('warmup', 'working', 'drop', 'extra', 'pr_attempt', 'test');--> statement-breakpoint
CREATE TYPE "public"."share_scope" AS ENUM('dashboard', 'chart');--> statement-breakpoint
CREATE TYPE "public"."system_role" AS ENUM('user', 'admin');--> statement-breakpoint
CREATE TYPE "public"."team_role" AS ENUM('owner', 'admin', 'member');--> statement-breakpoint
CREATE TYPE "public"."team_visibility" AS ENUM('full', 'progress_only', 'hidden');--> statement-breakpoint
CREATE TYPE "public"."weight_unit" AS ENUM('lb', 'kg');--> statement-breakpoint
CREATE TYPE "public"."workout_kind" AS ENUM('template', 'one_off');--> statement-breakpoint
CREATE TABLE "team_invites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"team_id" uuid NOT NULL,
	"email" text NOT NULL,
	"invited_by_user_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "team_invites_tokenHash_unique" UNIQUE("token_hash"),
	CONSTRAINT "team_invites_expiry_check" CHECK ("team_invites"."expires_at" > "team_invites"."created_at")
);
--> statement-breakpoint
CREATE TABLE "team_members" (
	"team_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" "team_role" DEFAULT 'member' NOT NULL,
	"visibility" "team_visibility" DEFAULT 'progress_only' NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "team_members_team_id_user_id_pk" PRIMARY KEY("team_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "teams" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"owner_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"auth_subject" text,
	"email" text NOT NULL,
	"display_name" text NOT NULL,
	"birth_date" date,
	"timezone" text DEFAULT 'UTC' NOT NULL,
	"weight_unit" "weight_unit" DEFAULT 'lb' NOT NULL,
	"distance_unit" "distance_unit" DEFAULT 'yd' NOT NULL,
	"primary_goal" text,
	"system_role" "system_role" DEFAULT 'user' NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_authSubject_unique" UNIQUE("auth_subject")
);
--> statement-breakpoint
CREATE TABLE "exercise_aliases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"exercise_id" uuid NOT NULL,
	"alias" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exercise_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "exercise_categories_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "exercise_equipment" (
	"exercise_id" uuid NOT NULL,
	"equipment_kind" "equipment_kind" NOT NULL,
	"is_required" boolean DEFAULT true NOT NULL,
	CONSTRAINT "exercise_equipment_exercise_id_equipment_kind_pk" PRIMARY KEY("exercise_id","equipment_kind")
);
--> statement-breakpoint
CREATE TABLE "exercise_media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"exercise_id" uuid NOT NULL,
	"kind" "media_kind" NOT NULL,
	"url" text NOT NULL,
	"title" text,
	"credit_name" text,
	"credit_url" text,
	"is_ai_generated" boolean DEFAULT false NOT NULL,
	"status" "review_status" DEFAULT 'draft' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exercise_muscles" (
	"exercise_id" uuid NOT NULL,
	"muscle" "muscle_group" NOT NULL,
	"involvement" "muscle_involvement" DEFAULT 'primary' NOT NULL,
	CONSTRAINT "exercise_muscles_exercise_id_muscle_pk" PRIMARY KEY("exercise_id","muscle")
);
--> statement-breakpoint
CREATE TABLE "exercises" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_user_id" uuid,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"category_id" uuid,
	"focus" text,
	"description" text,
	"form_cues" text,
	"movement_pattern" "movement_pattern" DEFAULT 'other' NOT NULL,
	"is_unilateral" boolean DEFAULT false NOT NULL,
	"tracks_reps" boolean DEFAULT true NOT NULL,
	"tracks_weight" boolean DEFAULT true NOT NULL,
	"tracks_distance" boolean DEFAULT false NOT NULL,
	"tracks_time" boolean DEFAULT false NOT NULL,
	"fatigue_cost" smallint DEFAULT 3 NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exercises_tracks_something_check" CHECK ("exercises"."tracks_reps" or "exercises"."tracks_weight" or "exercises"."tracks_distance" or "exercises"."tracks_time"),
	CONSTRAINT "exercises_fatigue_cost_check" CHECK ("exercises"."fatigue_cost" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "user_exercise_prefs" (
	"user_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"rating" smallint,
	"status" "exercise_status" DEFAULT 'active' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_exercise_prefs_user_id_exercise_id_pk" PRIMARY KEY("user_id","exercise_id"),
	CONSTRAINT "user_exercise_prefs_rating_check" CHECK ("user_exercise_prefs"."rating" between 1 and 6)
);
--> statement-breakpoint
CREATE TABLE "equipment_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_user_id" uuid NOT NULL,
	"team_id" uuid,
	"kind" "equipment_kind" NOT NULL,
	"name" text NOT NULL,
	"nominal_label" text,
	"weight_kg" numeric(8, 3),
	"quantity" integer DEFAULT 1 NOT NULL,
	"min_weight_kg" numeric(8, 3),
	"max_weight_kg" numeric(8, 3),
	"increment_kg" numeric(8, 3),
	"notes" text,
	"source" "record_source" DEFAULT 'manual' NOT NULL,
	"scan_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "equipment_items_quantity_check" CHECK ("equipment_items"."quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "equipment_scans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"image_url" text NOT NULL,
	"status" "job_status" DEFAULT 'pending' NOT NULL,
	"detected" jsonb,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "program_weeks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"program_id" uuid NOT NULL,
	"week_index" smallint NOT NULL,
	"week_template_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "programs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"start_date" date NOT NULL,
	"status" "program_status" DEFAULT 'draft' NOT NULL,
	"missed_day_policy" "missed_day_policy" DEFAULT 'ask' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scheduled_workouts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"program_id" uuid,
	"program_week_id" uuid,
	"workout_id" uuid,
	"scheduled_date" date NOT NULL,
	"original_date" date NOT NULL,
	"position" smallint DEFAULT 0 NOT NULL,
	"status" "schedule_status" DEFAULT 'planned' NOT NULL,
	"source" "schedule_source" DEFAULT 'program' NOT NULL,
	"label" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "week_template_days" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"week_template_id" uuid NOT NULL,
	"day_of_week" smallint NOT NULL,
	"position" smallint DEFAULT 0 NOT NULL,
	"workout_id" uuid,
	"label" text,
	CONSTRAINT "week_template_days_dow_check" CHECK ("week_template_days"."day_of_week" between 1 and 7)
);
--> statement-breakpoint
CREATE TABLE "week_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"notes" text,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workout_blocks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workout_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"block_type" "block_type" DEFAULT 'single' NOT NULL,
	"name" text,
	"rounds" smallint,
	"rest_seconds" integer
);
--> statement-breakpoint
CREATE TABLE "workout_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"block_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"set_scheme" "set_scheme" DEFAULT 'straight' NOT NULL,
	"target_sets" smallint,
	"target_reps_min" smallint,
	"target_reps_max" smallint,
	"target_weight_kg" numeric(8, 3),
	"target_weight_end_kg" numeric(8, 3),
	"target_distance_m" numeric(9, 2),
	"target_time_seconds" integer,
	"rest_seconds" integer,
	"notes" text,
	CONSTRAINT "workout_items_rep_range_check" CHECK ("workout_items"."target_reps_max" is null or "workout_items"."target_reps_min" is null or "workout_items"."target_reps_max" >= "workout_items"."target_reps_min")
);
--> statement-breakpoint
CREATE TABLE "workouts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_user_id" uuid NOT NULL,
	"kind" "workout_kind" DEFAULT 'template' NOT NULL,
	"parent_workout_id" uuid,
	"name" text NOT NULL,
	"focus_label" text,
	"description" text,
	"estimated_minutes" smallint,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session_exercises" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"workout_item_id" uuid,
	"position" integer NOT NULL,
	"group_label" text,
	"set_scheme" "set_scheme",
	"target_sets" smallint,
	"target_reps_min" smallint,
	"target_reps_max" smallint,
	"target_weight_kg" numeric(8, 3),
	"target_weight_end_kg" numeric(8, 3),
	"target_distance_m" numeric(9, 2),
	"target_time_seconds" integer,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"skipped" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session_sets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_exercise_id" uuid NOT NULL,
	"client_id" text,
	"set_number" smallint NOT NULL,
	"side" "set_side" DEFAULT 'both' NOT NULL,
	"tag" "set_tag" DEFAULT 'working' NOT NULL,
	"reps" smallint,
	"weight_kg" numeric(8, 3),
	"distance_m" numeric(9, 2),
	"time_seconds" integer,
	"rpe" numeric(3, 1),
	"is_personal_record" boolean DEFAULT false NOT NULL,
	"completed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "session_sets_reps_check" CHECK ("session_sets"."reps" is null or "session_sets"."reps" >= 0),
	CONSTRAINT "session_sets_rpe_check" CHECK ("session_sets"."rpe" is null or "session_sets"."rpe" between 1 and 10)
);
--> statement-breakpoint
CREATE TABLE "workout_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"client_id" text,
	"scheduled_workout_id" uuid,
	"workout_id" uuid,
	"name" text NOT NULL,
	"plan_snapshot" jsonb,
	"performed_on" date NOT NULL,
	"started_at" timestamp with time zone,
	"ended_at" timestamp with time zone,
	"status" "session_status" DEFAULT 'in_progress' NOT NULL,
	"feeling_score" smallint,
	"bodyweight_kg" numeric(8, 3),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "workout_sessions_feeling_check" CHECK ("workout_sessions"."feeling_score" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "ai_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"task" "ai_task" NOT NULL,
	"subject_id" uuid,
	"status" "job_status" DEFAULT 'pending' NOT NULL,
	"model" text,
	"input" jsonb,
	"output_markdown" text,
	"output_data" jsonb,
	"input_tokens" integer,
	"output_tokens" integer,
	"cost_usd" numeric(10, 6),
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "goals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"exercise_id" uuid,
	"goal_type" "goal_type" NOT NULL,
	"title" text,
	"target_sets" integer,
	"target_reps" integer,
	"target_weight_kg" numeric(8, 3),
	"target_distance_m" numeric(9, 2),
	"target_time_seconds" integer,
	"start_date" date NOT NULL,
	"target_date" date,
	"status" "goal_status" DEFAULT 'active' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "limitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"body_area" text NOT NULL,
	"description" text,
	"severity" integer,
	"status" "limitation_status" DEFAULT 'active' NOT NULL,
	"source" "record_source" DEFAULT 'manual' NOT NULL,
	"started_on" date,
	"resolved_on" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "limitations_severity_check" CHECK ("limitations"."severity" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "note_insights" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"note_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"exercise_id" uuid,
	"kind" "note_insight_kind" NOT NULL,
	"summary" text NOT NULL,
	"details" jsonb,
	"status" "insight_status" DEFAULT 'open' NOT NULL,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"session_id" uuid,
	"session_exercise_id" uuid,
	"exercise_id" uuid,
	"body" text NOT NULL,
	"source" "note_source" DEFAULT 'typed' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "supplement_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"schedule_item_id" uuid,
	"supplement_id" uuid NOT NULL,
	"taken_at" timestamp with time zone DEFAULT now() NOT NULL,
	"dose" numeric(10, 3),
	"unit" text
);
--> statement-breakpoint
CREATE TABLE "supplement_schedule_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"supplement_id" uuid NOT NULL,
	"slot_label" text NOT NULL,
	"time_of_day" time,
	"dose" numeric(10, 3) NOT NULL,
	"unit" text NOT NULL,
	"days_of_week" smallint[],
	"sort_order" smallint DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "supplement_schedule_dose_check" CHECK ("supplement_schedule_items"."dose" > 0)
);
--> statement-breakpoint
CREATE TABLE "supplements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_user_id" uuid,
	"name" text NOT NULL,
	"default_unit" text NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"name" text NOT NULL,
	"props" jsonb,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "content_deliveries" (
	"post_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"delivered_at" timestamp with time zone DEFAULT now() NOT NULL,
	"seen_at" timestamp with time zone,
	"clicked_at" timestamp with time zone,
	"dismissed_at" timestamp with time zone,
	CONSTRAINT "content_deliveries_post_id_user_id_pk" PRIMARY KEY("post_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "content_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"post_id" uuid NOT NULL,
	"label" text NOT NULL,
	"url" text NOT NULL,
	"is_affiliate" boolean DEFAULT false NOT NULL,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "content_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"author_user_id" uuid,
	"kind" "post_kind" NOT NULL,
	"status" "post_status" DEFAULT 'draft' NOT NULL,
	"title" text NOT NULL,
	"slug" text NOT NULL,
	"body_markdown" text NOT NULL,
	"hero_image_url" text,
	"has_affiliate_links" boolean DEFAULT false NOT NULL,
	"send_push" boolean DEFAULT false NOT NULL,
	"targeting" jsonb,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "content_posts_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "share_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"scope" "share_scope" NOT NULL,
	"config" jsonb,
	"token_hash" text NOT NULL,
	"title" text,
	"expires_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"view_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "share_links_tokenHash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "team_invites" ADD CONSTRAINT "team_invites_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_invites" ADD CONSTRAINT "team_invites_invited_by_user_id_users_id_fk" FOREIGN KEY ("invited_by_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_members" ADD CONSTRAINT "team_members_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_members" ADD CONSTRAINT "team_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teams" ADD CONSTRAINT "teams_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_aliases" ADD CONSTRAINT "exercise_aliases_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_equipment" ADD CONSTRAINT "exercise_equipment_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_media" ADD CONSTRAINT "exercise_media_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_muscles" ADD CONSTRAINT "exercise_muscles_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_category_id_exercise_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."exercise_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_exercise_prefs" ADD CONSTRAINT "user_exercise_prefs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_exercise_prefs" ADD CONSTRAINT "user_exercise_prefs_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "equipment_items" ADD CONSTRAINT "equipment_items_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "equipment_items" ADD CONSTRAINT "equipment_items_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "equipment_items" ADD CONSTRAINT "equipment_items_scan_id_equipment_scans_id_fk" FOREIGN KEY ("scan_id") REFERENCES "public"."equipment_scans"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "equipment_scans" ADD CONSTRAINT "equipment_scans_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_weeks" ADD CONSTRAINT "program_weeks_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_weeks" ADD CONSTRAINT "program_weeks_week_template_id_week_templates_id_fk" FOREIGN KEY ("week_template_id") REFERENCES "public"."week_templates"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "programs" ADD CONSTRAINT "programs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scheduled_workouts" ADD CONSTRAINT "scheduled_workouts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scheduled_workouts" ADD CONSTRAINT "scheduled_workouts_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scheduled_workouts" ADD CONSTRAINT "scheduled_workouts_program_week_id_program_weeks_id_fk" FOREIGN KEY ("program_week_id") REFERENCES "public"."program_weeks"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scheduled_workouts" ADD CONSTRAINT "scheduled_workouts_workout_id_workouts_id_fk" FOREIGN KEY ("workout_id") REFERENCES "public"."workouts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "week_template_days" ADD CONSTRAINT "week_template_days_week_template_id_week_templates_id_fk" FOREIGN KEY ("week_template_id") REFERENCES "public"."week_templates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "week_template_days" ADD CONSTRAINT "week_template_days_workout_id_workouts_id_fk" FOREIGN KEY ("workout_id") REFERENCES "public"."workouts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "week_templates" ADD CONSTRAINT "week_templates_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_blocks" ADD CONSTRAINT "workout_blocks_workout_id_workouts_id_fk" FOREIGN KEY ("workout_id") REFERENCES "public"."workouts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_items" ADD CONSTRAINT "workout_items_block_id_workout_blocks_id_fk" FOREIGN KEY ("block_id") REFERENCES "public"."workout_blocks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_items" ADD CONSTRAINT "workout_items_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workouts" ADD CONSTRAINT "workouts_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workouts" ADD CONSTRAINT "workouts_parent_workout_id_workouts_id_fk" FOREIGN KEY ("parent_workout_id") REFERENCES "public"."workouts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_exercises" ADD CONSTRAINT "session_exercises_session_id_workout_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."workout_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_exercises" ADD CONSTRAINT "session_exercises_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_exercises" ADD CONSTRAINT "session_exercises_workout_item_id_workout_items_id_fk" FOREIGN KEY ("workout_item_id") REFERENCES "public"."workout_items"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_sets" ADD CONSTRAINT "session_sets_session_exercise_id_session_exercises_id_fk" FOREIGN KEY ("session_exercise_id") REFERENCES "public"."session_exercises"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_sessions" ADD CONSTRAINT "workout_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_sessions" ADD CONSTRAINT "workout_sessions_scheduled_workout_id_scheduled_workouts_id_fk" FOREIGN KEY ("scheduled_workout_id") REFERENCES "public"."scheduled_workouts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_sessions" ADD CONSTRAINT "workout_sessions_workout_id_workouts_id_fk" FOREIGN KEY ("workout_id") REFERENCES "public"."workouts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_requests" ADD CONSTRAINT "ai_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goals" ADD CONSTRAINT "goals_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goals" ADD CONSTRAINT "goals_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "limitations" ADD CONSTRAINT "limitations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_insights" ADD CONSTRAINT "note_insights_note_id_notes_id_fk" FOREIGN KEY ("note_id") REFERENCES "public"."notes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_insights" ADD CONSTRAINT "note_insights_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_insights" ADD CONSTRAINT "note_insights_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_session_id_workout_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."workout_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_session_exercise_id_session_exercises_id_fk" FOREIGN KEY ("session_exercise_id") REFERENCES "public"."session_exercises"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplement_logs" ADD CONSTRAINT "supplement_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplement_logs" ADD CONSTRAINT "supplement_logs_schedule_item_id_supplement_schedule_items_id_fk" FOREIGN KEY ("schedule_item_id") REFERENCES "public"."supplement_schedule_items"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplement_logs" ADD CONSTRAINT "supplement_logs_supplement_id_supplements_id_fk" FOREIGN KEY ("supplement_id") REFERENCES "public"."supplements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplement_schedule_items" ADD CONSTRAINT "supplement_schedule_items_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplement_schedule_items" ADD CONSTRAINT "supplement_schedule_items_supplement_id_supplements_id_fk" FOREIGN KEY ("supplement_id") REFERENCES "public"."supplements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplements" ADD CONSTRAINT "supplements_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_events" ADD CONSTRAINT "app_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_deliveries" ADD CONSTRAINT "content_deliveries_post_id_content_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."content_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_deliveries" ADD CONSTRAINT "content_deliveries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_links" ADD CONSTRAINT "content_links_post_id_content_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."content_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_posts" ADD CONSTRAINT "content_posts_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "share_links" ADD CONSTRAINT "share_links_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "team_invites_team_idx" ON "team_invites" USING btree ("team_id");--> statement-breakpoint
CREATE INDEX "team_members_user_idx" ON "team_members" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_lower_idx" ON "users" USING btree (lower("email"));--> statement-breakpoint
CREATE UNIQUE INDEX "exercise_aliases_exercise_alias_idx" ON "exercise_aliases" USING btree ("exercise_id",lower("alias"));--> statement-breakpoint
CREATE INDEX "exercise_aliases_lower_idx" ON "exercise_aliases" USING btree (lower("alias"));--> statement-breakpoint
CREATE INDEX "exercise_media_exercise_idx" ON "exercise_media" USING btree ("exercise_id");--> statement-breakpoint
CREATE UNIQUE INDEX "exercises_library_slug_idx" ON "exercises" USING btree ("slug") WHERE "exercises"."owner_user_id" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "exercises_owner_slug_idx" ON "exercises" USING btree ("owner_user_id","slug") WHERE "exercises"."owner_user_id" is not null;--> statement-breakpoint
CREATE INDEX "exercises_category_idx" ON "exercises" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "equipment_items_owner_idx" ON "equipment_items" USING btree ("owner_user_id");--> statement-breakpoint
CREATE INDEX "equipment_items_team_idx" ON "equipment_items" USING btree ("team_id");--> statement-breakpoint
CREATE INDEX "equipment_scans_user_idx" ON "equipment_scans" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "program_weeks_index_idx" ON "program_weeks" USING btree ("program_id","week_index");--> statement-breakpoint
CREATE INDEX "programs_user_idx" ON "programs" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "scheduled_workouts_user_date_idx" ON "scheduled_workouts" USING btree ("user_id","scheduled_date");--> statement-breakpoint
CREATE INDEX "scheduled_workouts_program_idx" ON "scheduled_workouts" USING btree ("program_id");--> statement-breakpoint
CREATE INDEX "scheduled_workouts_workout_idx" ON "scheduled_workouts" USING btree ("workout_id");--> statement-breakpoint
CREATE UNIQUE INDEX "week_template_days_slot_idx" ON "week_template_days" USING btree ("week_template_id","day_of_week","position");--> statement-breakpoint
CREATE INDEX "week_templates_owner_idx" ON "week_templates" USING btree ("owner_user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "workout_blocks_position_idx" ON "workout_blocks" USING btree ("workout_id","position");--> statement-breakpoint
CREATE UNIQUE INDEX "workout_items_position_idx" ON "workout_items" USING btree ("block_id","position");--> statement-breakpoint
CREATE INDEX "workout_items_exercise_idx" ON "workout_items" USING btree ("exercise_id");--> statement-breakpoint
CREATE INDEX "workouts_owner_idx" ON "workouts" USING btree ("owner_user_id");--> statement-breakpoint
CREATE INDEX "workouts_parent_idx" ON "workouts" USING btree ("parent_workout_id");--> statement-breakpoint
CREATE INDEX "session_exercises_session_idx" ON "session_exercises" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "session_exercises_exercise_idx" ON "session_exercises" USING btree ("exercise_id");--> statement-breakpoint
CREATE INDEX "session_sets_exercise_idx" ON "session_sets" USING btree ("session_exercise_id","set_number");--> statement-breakpoint
CREATE UNIQUE INDEX "session_sets_client_idx" ON "session_sets" USING btree ("session_exercise_id","client_id") WHERE "session_sets"."client_id" is not null;--> statement-breakpoint
CREATE INDEX "workout_sessions_user_date_idx" ON "workout_sessions" USING btree ("user_id","performed_on");--> statement-breakpoint
CREATE UNIQUE INDEX "workout_sessions_client_idx" ON "workout_sessions" USING btree ("user_id","client_id") WHERE "workout_sessions"."client_id" is not null;--> statement-breakpoint
CREATE INDEX "ai_requests_user_idx" ON "ai_requests" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "ai_requests_subject_idx" ON "ai_requests" USING btree ("subject_id");--> statement-breakpoint
CREATE INDEX "goals_user_idx" ON "goals" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "limitations_user_idx" ON "limitations" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "note_insights_open_idx" ON "note_insights" USING btree ("user_id","exercise_id") WHERE "note_insights"."status" = 'open';--> statement-breakpoint
CREATE INDEX "notes_user_idx" ON "notes" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "notes_session_idx" ON "notes" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "notes_exercise_idx" ON "notes" USING btree ("user_id","exercise_id");--> statement-breakpoint
CREATE INDEX "supplement_logs_user_idx" ON "supplement_logs" USING btree ("user_id","taken_at");--> statement-breakpoint
CREATE INDEX "supplement_schedule_user_idx" ON "supplement_schedule_items" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "supplements_library_name_idx" ON "supplements" USING btree (lower("name")) WHERE "supplements"."owner_user_id" is null;--> statement-breakpoint
CREATE INDEX "app_events_name_time_idx" ON "app_events" USING btree ("name","occurred_at");--> statement-breakpoint
CREATE INDEX "content_deliveries_user_idx" ON "content_deliveries" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "content_links_post_idx" ON "content_links" USING btree ("post_id");--> statement-breakpoint
CREATE INDEX "content_posts_published_idx" ON "content_posts" USING btree ("published_at") WHERE "content_posts"."status" = 'published';--> statement-breakpoint
CREATE INDEX "share_links_user_idx" ON "share_links" USING btree ("user_id");