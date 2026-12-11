/**
 * Knowledge the spreadsheet doesn't carry explicitly: how each exercise is measured,
 * whether it's one-sided, its movement pattern, and which names are really the same
 * exercise. This is library data, not personal data, so it is committed.
 */

type Pattern =
  | "push"
  | "pull"
  | "squat"
  | "hinge"
  | "lunge"
  | "carry"
  | "core"
  | "conditioning"
  | "mobility"
  | "recovery"
  | "other";

/** Misspellings and variant names → the canonical exercise name. */
export const ALIASES: Record<string, string> = {
  "Sangbag Shoulder": "Sandbag Shoulder",
  "1-Arm Dumbbell Curl": "Dumbbell Curl 1-Arm",
  "1-Arm Farmer Carry": "Farmer Carry 1-Arm",
  "1-Arm Landmine Row": "Landmine 1-Arm Row",
  "Tricep Pushdowns 2": "Tricep Pushdowns",
  Flexability: "Flexibility",
};

/** Names in the Exercises sheet that are not exercises. */
export const NOT_EXERCISES = new Set(["Rest"]);

/** Category names to merge. */
export const CATEGORY_FIXES: Record<string, string> = {
  Triceps: "Arms (Triceps)",
};

/** A category for exercises the sheet left uncategorized. */
export const MISSING_CATEGORY: Record<string, string> = {
  "Bar Hang": "Core/Grip",
  "Barbell Squat": "Legs (Squat)",
  "Bench Rear Delt Rows": "Shoulder Health",
  Deadlift: "Legs (Hinge)",
  "Landmine 1-Arm Row": "Pull (Upper)",
  "Landmine Anti-Rotation Swings": "Core",
  "Landmine Row": "Pull (Upper)",
  "No-Money Band Pulls": "Shoulder Health",
  Pullups: "Pull (Upper)",
  "Sandbag Shoulder": "Carry / Functional",
  "Scapular Pullups": "Shoulder Health",
  "Decline Bench Situps": "Core",
  Situps: "Core",
  "Straight-Arm Lat Pulldown": "Pull (Upper)",
  "Lat Bench Pullovers": "Pull (Upper)",
  "Heavy Prayers": "Push (Upper)",
  Flexibility: "Mobility",
};

export const PATTERN_BY_CATEGORY: Record<string, Pattern> = {
  "Push (Upper)": "push",
  "Push (Lower)": "push",
  "Shoulders and Triceps": "push",
  "Arms (Triceps)": "push",
  "Pull (Upper)": "pull",
  "Arms (Biceps)": "pull",
  "Biceps and Back": "pull",
  "Shoulder Health": "pull",
  "Legs (Squat)": "squat",
  "Legs (Hinge)": "hinge",
  "Carry / Functional": "carry",
  Core: "core",
  "Core/Grip": "core",
  Conditioning: "conditioning",
  "Full Body Power": "hinge",
  Mobility: "mobility",
  Recovery: "recovery",
};

/** Pattern overrides where the category is misleading. */
export const PATTERN_OVERRIDES: Record<string, Pattern> = {
  Lunges: "lunge",
  "Reverse Lunges": "lunge",
  "Split Squats": "lunge",
};

/** One arm or leg at a time: these log left and right separately. */
export const UNILATERAL = new Set([
  "Dumbbell Row 1-Arm",
  "Heavy Dumbbell Row",
  "Dumbbell Curl 1-Arm",
  "Farmer Carry 1-Arm",
  "Landmine 1-Arm Row",
  "Tricep Pushdown 1-Arm",
  "Single-leg Deadlift",
  "Split Squats",
  "Suitcase Deadlifts",
]);

interface Tracks {
  reps: boolean;
  weight: boolean;
  distance: boolean;
  time: boolean;
}

const TIME_ONLY: Tracks = { reps: false, weight: false, distance: false, time: true };
const WEIGHT_TIME: Tracks = { reps: false, weight: true, distance: false, time: true };
const CARRY: Tracks = { reps: false, weight: true, distance: true, time: false };
const BODYWEIGHT: Tracks = { reps: true, weight: false, distance: false, time: false };
export const DEFAULT_TRACKS: Tracks = { reps: true, weight: true, distance: false, time: false };

/** What each exercise measures, when not the default reps + weight. */
export const TRACKS: Record<string, Tracks> = {
  "Bar Hang": TIME_ONLY,
  Plank: TIME_ONLY,
  "Heavy Bag": TIME_ONLY,
  Flexibility: TIME_ONLY,
  "Deadlift Holds": WEIGHT_TIME,
  "Farmer Carries": CARRY,
  "Farmer Carry 1-Arm": CARRY,
  "Sandbag Front Carry": CARRY,
  "Sandbag Shoulder": CARRY,
  "Push-up Plus": BODYWEIGHT,
  "Hanging Crunches": BODYWEIGHT,
  "Ab Wheel": BODYWEIGHT,
  "Scapular Pullups": BODYWEIGHT,
  Pullups: BODYWEIGHT,
  "Reverse Grip Pullups": BODYWEIGHT,
  Situps: BODYWEIGHT,
  "Incline Push-ups": BODYWEIGHT,
};

/** Recovery demand 1–5 (default 3), used later by the schedule check. */
export const FATIGUE: Record<string, number> = {
  Deadlift: 5,
  "Barbell Squat": 5,
  "Barbell Press": 4,
  "Romanian Deadlifts": 4,
  "Suitcase Deadlifts": 4,
  "Farmer Carries": 4,
  "Sandbag Front Carry": 4,
  "Sandbag Bear Hug Squat": 4,
  "Sandbag Clean and Press": 4,
  "Face Pulls (Band)": 1,
  "No-Money Band Pulls": 1,
  "Push-up Plus": 1,
  "Scapular Pullups": 1,
  "Heavy Prayers": 1,
  "Band Rotation Pulls": 1,
  Plank: 1,
  "Bar Hang": 1,
  Flexibility: 1,
  "Barbell Curls": 2,
  "Dumbbell Curls": 2,
  "Dumbbell Curl 1-Arm": 2,
  "Tricep Pushdowns": 2,
  "Tricep Pushdown 1-Arm": 2,
  "Tricep Extensions": 2,
  "Pec Crossover Raises": 2,
  "Bench Rear Delt Rows": 2,
};

export function canonicalName(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, " ");
  return ALIASES[trimmed] ?? trimmed;
}

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[()]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
