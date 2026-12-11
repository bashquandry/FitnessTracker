# Product spec

FitnessTracker is a mobile-first app for planning, running and reviewing strength and conditioning workouts. Its core promise: **open the app, see what you're doing today, log it set by set without friction, and get honest feedback on how you're progressing.**

It grew out of a spreadsheet plus a Google Form used for five months of real training. That history shaped every requirement below; where a requirement exists because the spreadsheet broke, it says so.

## 1. Users and accounts

- **Every person has their own login and profile.** Accounts are personal from day one.
- **Teams.** Any user can create a team and invite others: family, a training partner, a small group. A user can belong to several teams. "Team" is the product's word for this; avoid "family group" or "buddies".
- **Team visibility.** Teammates can view each other's stats. Each member chooses how much their team sees: *full*, *progress only* or *hidden*. Workout notes are **private by default**, even within a team.
- **Minors.** Profiles under 18 can belong to a team but can never be shared publicly or included in comparisons.
- **System admin.** A separate web admin app (not part of the user app) manages users, usage statistics, AI cost and published content.

## 2. Exercise library

- A **shared library** of exercises maintained by admins, plus **custom exercises** any user can add for themselves.
- Each exercise has: name, aliases, category (Push (Upper), Legs (Hinge), Carry / Functional…), focus description, movement pattern, primary and secondary muscles, fatigue cost, required equipment, and whether it's **unilateral** (one arm or leg at a time).
- **What gets measured** is per exercise and decides which inputs appear when logging: any combination of reps, weight, distance and time. Examples: Dumbbell Row (reps + weight), Pullups (reps), Farmer Carry (weight + distance), Bar Hang (time), Deadlift Hold (weight + time).
- **Media**, added over time: form images, video links (e.g. embedded YouTube from creator collaborations, with credit) and written form cues. AI-generated form images must pass human review before they are shown.
- **Per-user preferences** for each exercise: a rating (1–5, plus "5+" for favorites), a status (*priority*, *active*, *optional*, *daily*, *excluded*) and personal notes. Excluded exercises are never suggested by the AI.

> *Why aliases:* the spreadsheet log contains "Sandbag Shoulder" and "Sangbag Shoulder", "1-Arm Dumbbell Curl" and "Dumbbell Curl 1-Arm". Picking from a library prevents this going forward; aliases fix it during import.

## 3. Planning

Planning has four layers. Each layer **points to** the one below rather than copying it, so a change in one place flows everywhere it's used.

| Layer | What it is | Example |
| --- | --- | --- |
| **Workout** | A reusable set of exercises with targets, grouped into blocks | "Heavy Chest", "Light Chest", "Carry Day" |
| **Week template** | Which workout goes on which day of a week | "Week A": Mon Heavy Chest, Tue Pull, Wed rest… |
| **Program** | A sequence of week templates from a start date | 6 weeks: A, B, C, A, B, C |
| **Calendar** | The actual dated workouts generated from a program, or added by hand | Thu 2027-01-14: Heavy Chest |

### Workouts, blocks and slots

- A workout is a list of **blocks**. A block is a single exercise, a **superset** or a **circuit** (with rounds and rest).
- Each exercise in a block is a **slot** carrying the targets: sets, reps (a number or a range like 6–10), weight (or a start–end range for drop sets), distance, time and rest.
- Each slot has a **set scheme**: *straight sets*, *drop set*, *pyramid*, *timed block* or *custom*.
- **Targets live on the slot, not on the exercise.** The same exercise can be heavy in one workout and light in another. "Last time" is always computed from the log, never typed.

> *Why:* the spreadsheet had a single "Style" column trying to describe grouping (superset/circuit), set scheme (drop set) and measurement (timed) at once. They are separate concepts here.

### Editing plans

- Editing a workout updates **every future calendar day that uses it**.
- When swapping or changing an exercise, the user picks the scope:
  - **Just this day:** creates a one-off copy of the workout for that date only.
  - **This workout from now on:** edits the workout itself.
  - **Everywhere:** replaces the exercise in every workout the user owns.
- **Branching:** any workout can be forked into a new version ("Heavy Chest v2") that keeps a link to its parent. Either can be scheduled, and progress on each can be compared.
- **Past sessions never change** when a plan is edited. Each session stores a snapshot of the plan as it was when the session started.

### Missed days

- Each program has a missed-day policy: **ask** (default), **slide** or **skip**.
- **Slide** moves the missed workout to the next day and shifts every later workout in the program by one day.
- **Skip** marks the day missed; the calendar stays as it is.

## 4. Running a workout (the core experience)

The most important screens in the product. They must work one-handed, between sets, on a phone or tablet, **including with no signal** (see §11).

1. **Home / Today** shows today's workout (or rest day), tomorrow's, and any content cards. One tap starts the session.
2. **Session view** lists the day's exercises grouped by block, marking done, current and upcoming. **+ Add exercise** adds anything to today only. Ad-hoc exercises attach to no plan but still count in history and charts.
3. **Exercise view** shows:
   - the target, what was done last time (date included) and open notes for this exercise ("try 65 next time")
   - form media when available
   - the sets logged so far
4. **Logging a set:**
   - one tap logs a set exactly as targeted
   - any field can be changed before logging
   - **+ Set** adds sets beyond the target
   - each set can be tagged: *warm-up*, *working*, *drop*, *extra*, *PR attempt*, *test*
   - unilateral exercises log **left and right** separately
5. **Talk to coach** (voice or text) at any point. Spoken input like "three sets of five at 100, then one at 110 as a test" is turned into sets for the user to confirm, and the words are kept as a note.
6. **Done → Next** moves to the next exercise. **Finish** ends the session and asks how it felt.

> *Why set-level logging:* the spreadsheet logged "3 sets × 10 @ 60" per row, so real workouts that went off-script produced ranges like `85-65`, splits like `35/32.5`, repeated rows, and one "Total Reps" of `277098` (a rep range parsed as a date). Each set is its own record here.

## 5. Progress and history

- Charts per exercise (top set, estimated 1RM, volume, distance or time over time), per workout and per category.
- **Left/right balance** for unilateral exercises, to track an imbalance closing.
- Weekly volume by category and muscle group (the spreadsheet's push/pull/arms/legs "Balance").
- Personal records detected automatically from logged sets.
- **Goals:** a target for an exercise (sets, reps, weight, distance or time) with a timeframe and a goal type (*maintain strength*, *build strength*, *build endurance*, *strength & endurance*), shown against actual progress.

## 6. AI coach

The AI interprets; code computes. Every number the AI reasons about (volume, fatigue load, progress against targets, loadable weights) is calculated by tested code and handed to the model as structured input.

| Feature | Input | Output |
| --- | --- | --- |
| **Session review** (on demand after Finish) | the session vs. targets, exercise history, notes, active limitations | what progressed, where effort exceeded plan, suggested targets for next time |
| **Schedule check** | weekly volume per muscle group, hard days in a row, limitation flags | fatigue warnings and specific swaps |
| **Plan builder** | goals, equipment, ratings, exclusions, limitations | a draft workout or program the user edits before saving |
| **Note insights** | the text of each note | tags: *intention* ("4×8 at 30 next time"), *pain*, *equipment limit*, *preference*, *PR* |

- **Intentions** resurface the next time that exercise comes up.
- **Pain mentions** build a history per body area, so the coach can spot patterns. The coach is honest about pain trends rather than only encouraging; the user can set how direct it is.
- The coach never changes a plan by itself. Every suggestion is a proposal the user accepts or dismisses.
- AI usage (tokens, cost) is recorded per request for the admin dashboard.

## 7. Equipment

- Each user lists their equipment: bars, dumbbell handles, plates, kettlebells, sandbags, cable stacks, bands, benches, racks.
- **Photo setup:** during onboarding or any time later, the user photographs their gear. The AI drafts an equipment list, and the user confirms or corrects it. Items whose weight can't be seen (sandbags, homemade gear) are asked about.
- Equipment can be shared with a team.
- **Plate math:** from the inventory, the app computes which weights can actually be loaded on each implement and suggests the nearest reachable weight.

> *Why:* the spreadsheet notes include "110 is the max I can get on the pin", "cannot get 65 pounds on the dumbbell" and "I can't get 75 lb spread across two dumbbells". Equipment limits are real constraints on progression.

## 8. Supplements

- A daily schedule of supplements by time slot (e.g. Morning 5:30, Post-workout, Mid-day, Evening, Bedtime) with dose and unit.
- Optional check-off logging of what was taken.

## 9. Content

Admins publish short posts from the admin app:

- **Kinds:** tip, guide (e.g. "Make your own sandbags"), product recommendation, announcement.
- Posts can contain links, including affiliate links. Posts with affiliate links show the required disclosure automatically.
- **Targeting:** everyone, or rules such as "users who own sandbags" or "users whose plan includes carries".
- Delivered as cards on the Home screen and optionally as push notifications. Views, clicks and dismissals are recorded.

## 10. Sharing and the web dashboard (later phase)

- The same login works on a web dashboard that presents stats and progress in richer views. Nothing is built or edited there.
- Users can create **share links** for a single chart or a whole dashboard, for social media. Links are private by default, revocable and optionally expiring.
- **Future (undecided):** anonymous comparisons, e.g. "someone on a similar workout hit a PR today". This depends on a consistent shared exercise library, which is why aliases and the shared library matter now.

## 11. Non-functional requirements

- **Mobile-first**, phone and tablet. Native app via Expo; no separate mobile website.
- **Offline logging:** sets save on the device first and sync when connectivity returns. No logged set is ever lost to a bad signal.
- **Units:** users choose lb or kg and yards or meters; storage is metric (see ADR 0004).
- **Privacy:** personal training data and notes are never committed to this public repository. Health-related notes are treated as sensitive.
- **History import:** the original spreadsheet log (~400 entries, March–August 2026) is imported into the owner's account. Import normalizes names through aliases and splits combined entries into sets on a best-effort basis; exact fidelity is not required.

## 12. Out of scope for now

- Social feeds, followers, public profiles beyond share links
- Nutrition and calorie tracking (beyond supplements)
- Wearable integrations
- Coach/client marketplaces

## Open questions

- Authentication provider (Neon Auth / Better Auth vs. others), decided before Phase 1 API work.
- Whether a team owner can manage a minor's plans.
- Push notification provider (Expo Push is the default assumption).
