import { pgEnum } from "drizzle-orm/pg-core";

// ── Accounts ────────────────────────────────────────────────────────────────
export const systemRole = pgEnum("system_role", ["user", "admin"]);
export const weightUnit = pgEnum("weight_unit", ["lb", "kg"]);
export const distanceUnit = pgEnum("distance_unit", ["yd", "m"]);
export const teamRole = pgEnum("team_role", ["owner", "admin", "member"]);
/** How much of a member's data their teammates can see (spec §1). */
export const teamVisibility = pgEnum("team_visibility", ["full", "progress_only", "hidden"]);

// ── Exercise library ────────────────────────────────────────────────────────
export const movementPattern = pgEnum("movement_pattern", [
  "push",
  "pull",
  "squat",
  "hinge",
  "lunge",
  "carry",
  "core",
  "conditioning",
  "mobility",
  "recovery",
  "other",
]);
export const muscleGroup = pgEnum("muscle_group", [
  "chest",
  "front_delts",
  "side_delts",
  "rear_delts",
  "upper_back",
  "lats",
  "lower_back",
  "biceps",
  "triceps",
  "forearms_grip",
  "abs",
  "obliques",
  "glutes",
  "quads",
  "hamstrings",
  "adductors",
  "calves",
  "neck",
  "full_body",
]);
export const muscleInvolvement = pgEnum("muscle_involvement", ["primary", "secondary"]);
export const mediaKind = pgEnum("media_kind", ["image", "video", "animation"]);
export const reviewStatus = pgEnum("review_status", ["draft", "approved", "rejected"]);
/** The user's relationship to an exercise (the spreadsheet's "Status"). */
export const exerciseStatus = pgEnum("exercise_status", [
  "priority",
  "active",
  "optional",
  "daily",
  "excluded",
]);

// ── Equipment ───────────────────────────────────────────────────────────────
export const equipmentKind = pgEnum("equipment_kind", [
  "barbell",
  "ez_bar",
  "dumbbell_handle",
  "fixed_dumbbell",
  "plate",
  "kettlebell",
  "sandbag",
  "cable_stack",
  "band",
  "bench",
  "rack",
  "pullup_bar",
  "landmine",
  "heavy_bag",
  "odd_object",
  "other",
]);
export const recordSource = pgEnum("record_source", ["manual", "ai_photo", "ai_note", "import"]);

// ── Planning ────────────────────────────────────────────────────────────────
/** template = reusable workout; one_off = a single-day copy (ADR 0003). */
export const workoutKind = pgEnum("workout_kind", ["template", "one_off"]);
export const blockType = pgEnum("block_type", ["single", "superset", "circuit"]);
export const setScheme = pgEnum("set_scheme", ["straight", "drop", "pyramid", "timed_block", "custom"]);
export const programStatus = pgEnum("program_status", ["draft", "active", "completed", "archived"]);
export const missedDayPolicy = pgEnum("missed_day_policy", ["ask", "slide", "skip"]);
export const scheduleStatus = pgEnum("schedule_status", [
  "planned",
  "in_progress",
  "completed",
  "skipped",
  "missed",
]);
export const scheduleSource = pgEnum("schedule_source", ["program", "manual"]);

// ── Sessions ────────────────────────────────────────────────────────────────
export const sessionStatus = pgEnum("session_status", ["in_progress", "completed", "abandoned"]);
export const setSide = pgEnum("set_side", ["both", "left", "right"]);
export const setTag = pgEnum("set_tag", ["warmup", "working", "drop", "extra", "pr_attempt", "test"]);

// ── Goals, notes, coach ─────────────────────────────────────────────────────
export const goalType = pgEnum("goal_type", [
  "maintain_strength",
  "build_strength",
  "build_endurance",
  "strength_endurance",
  "other",
]);
export const goalStatus = pgEnum("goal_status", ["active", "achieved", "abandoned"]);
export const noteSource = pgEnum("note_source", ["typed", "voice", "import"]);
export const noteInsightKind = pgEnum("note_insight_kind", [
  "intention",
  "pain",
  "equipment_limit",
  "preference",
  "pr",
  "other",
]);
export const insightStatus = pgEnum("insight_status", ["open", "applied", "dismissed"]);
export const limitationStatus = pgEnum("limitation_status", ["active", "monitoring", "resolved"]);
export const aiTask = pgEnum("ai_task", [
  "session_review",
  "schedule_check",
  "plan_builder",
  "note_insights",
  "equipment_scan",
  "voice_to_sets",
]);
export const jobStatus = pgEnum("job_status", ["pending", "running", "succeeded", "failed"]);

// ── Content and sharing ─────────────────────────────────────────────────────
export const postKind = pgEnum("post_kind", ["tip", "guide", "product", "announcement"]);
export const postStatus = pgEnum("post_status", ["draft", "published", "archived"]);
export const shareScope = pgEnum("share_scope", ["dashboard", "chart"]);
