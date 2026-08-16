// Built-in exercise catalog. Rows are [name, equipment, muscles, kind?] where the
// first muscle listed is the primary mover and kind defaults to 'weight_reps'.

export const MUSCLES = [
  'Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps',
  'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Core', 'Forearms', 'Traps'
];

export const EQUIPMENT = [
  'Barbell', 'Dumbbell', 'Machine', 'Cable', 'Bodyweight', 'Kettlebell', 'Smith', 'Other'
];

// weight_reps      weight x reps
// bodyweight_reps  reps, with an optional added-weight field
// time             a duration, in seconds
export const KINDS = ['weight_reps', 'bodyweight_reps', 'time'];

const RAW = [
  // ---- Chest ----
  ['Barbell Bench Press', 'Barbell', 'Chest,Triceps,Shoulders'],
  ['Incline Barbell Bench Press', 'Barbell', 'Chest,Shoulders,Triceps'],
  ['Decline Barbell Bench Press', 'Barbell', 'Chest,Triceps'],
  ['Dumbbell Bench Press', 'Dumbbell', 'Chest,Triceps,Shoulders'],
  ['Incline Dumbbell Bench Press', 'Dumbbell', 'Chest,Shoulders,Triceps'],
  ['Decline Dumbbell Press', 'Dumbbell', 'Chest,Triceps'],
  ['Dumbbell Fly', 'Dumbbell', 'Chest'],
  ['Incline Dumbbell Fly', 'Dumbbell', 'Chest'],
  ['Cable Fly', 'Cable', 'Chest'],
  ['Low-to-High Cable Fly', 'Cable', 'Chest'],
  ['High-to-Low Cable Fly', 'Cable', 'Chest'],
  ['Pec Deck', 'Machine', 'Chest'],
  ['Machine Chest Press', 'Machine', 'Chest,Triceps'],
  ['Incline Machine Press', 'Machine', 'Chest,Shoulders'],
  ['Smith Machine Bench Press', 'Smith', 'Chest,Triceps'],
  ['Push-Up', 'Bodyweight', 'Chest,Triceps,Core', 'bodyweight_reps'],
  ['Incline Push-Up', 'Bodyweight', 'Chest,Triceps', 'bodyweight_reps'],
  ['Decline Push-Up', 'Bodyweight', 'Chest,Shoulders', 'bodyweight_reps'],
  ['Chest Dip', 'Bodyweight', 'Chest,Triceps', 'bodyweight_reps'],

  // ---- Back ----
  ['Deadlift', 'Barbell', 'Back,Hamstrings,Glutes'],
  ['Sumo Deadlift', 'Barbell', 'Back,Glutes,Quads'],
  ['Rack Pull', 'Barbell', 'Back,Traps'],
  ['Barbell Row', 'Barbell', 'Back,Biceps'],
  ['Pendlay Row', 'Barbell', 'Back,Biceps'],
  ['T-Bar Row', 'Barbell', 'Back,Biceps'],
  ['Meadows Row', 'Barbell', 'Back,Biceps'],
  ['Chest-Supported Row', 'Machine', 'Back,Biceps'],
  ['Seal Row', 'Barbell', 'Back,Biceps'],
  ['Dumbbell Row', 'Dumbbell', 'Back,Biceps'],
  ['Chest-Supported Dumbbell Row', 'Dumbbell', 'Back,Biceps'],
  ['Seated Cable Row', 'Cable', 'Back,Biceps'],
  ['Wide-Grip Seated Row', 'Cable', 'Back,Shoulders'],
  ['Single-Arm Cable Row', 'Cable', 'Back,Biceps'],
  ['Lat Pulldown', 'Cable', 'Back,Biceps'],
  ['Wide-Grip Lat Pulldown', 'Cable', 'Back,Biceps'],
  ['Close-Grip Lat Pulldown', 'Cable', 'Back,Biceps'],
  ['Neutral-Grip Lat Pulldown', 'Cable', 'Back,Biceps'],
  ['Straight-Arm Pulldown', 'Cable', 'Back'],
  ['Pull-Up', 'Bodyweight', 'Back,Biceps', 'bodyweight_reps'],
  ['Chin-Up', 'Bodyweight', 'Back,Biceps', 'bodyweight_reps'],
  ['Neutral-Grip Pull-Up', 'Bodyweight', 'Back,Biceps', 'bodyweight_reps'],
  ['Assisted Pull-Up', 'Machine', 'Back,Biceps'],
  ['Inverted Row', 'Bodyweight', 'Back,Biceps', 'bodyweight_reps'],
  ['Machine Row', 'Machine', 'Back,Biceps'],
  ['Machine Pullover', 'Machine', 'Back'],

  // ---- Shoulders ----
  ['Overhead Press', 'Barbell', 'Shoulders,Triceps'],
  ['Seated Barbell Overhead Press', 'Barbell', 'Shoulders,Triceps'],
  ['Push Press', 'Barbell', 'Shoulders,Triceps,Quads'],
  ['Dumbbell Shoulder Press', 'Dumbbell', 'Shoulders,Triceps'],
  ['Seated Dumbbell Shoulder Press', 'Dumbbell', 'Shoulders,Triceps'],
  ['Arnold Press', 'Dumbbell', 'Shoulders,Triceps'],
  ['Machine Shoulder Press', 'Machine', 'Shoulders,Triceps'],
  ['Smith Machine Overhead Press', 'Smith', 'Shoulders,Triceps'],
  ['Landmine Press', 'Barbell', 'Shoulders,Chest'],
  ['Lateral Raise', 'Dumbbell', 'Shoulders'],
  ['Cable Lateral Raise', 'Cable', 'Shoulders'],
  ['Machine Lateral Raise', 'Machine', 'Shoulders'],
  ['Front Raise', 'Dumbbell', 'Shoulders'],
  ['Cable Front Raise', 'Cable', 'Shoulders'],
  ['Rear Delt Fly', 'Dumbbell', 'Shoulders,Back'],
  ['Cable Rear Delt Fly', 'Cable', 'Shoulders,Back'],
  ['Reverse Pec Deck', 'Machine', 'Shoulders,Back'],
  ['Face Pull', 'Cable', 'Shoulders,Back'],
  ['Upright Row', 'Barbell', 'Shoulders,Traps'],

  // ---- Traps ----
  ['Barbell Shrug', 'Barbell', 'Traps'],
  ['Dumbbell Shrug', 'Dumbbell', 'Traps'],
  ['Cable Shrug', 'Cable', 'Traps'],
  ['Smith Machine Shrug', 'Smith', 'Traps'],

  // ---- Biceps ----
  ['Barbell Curl', 'Barbell', 'Biceps'],
  ['EZ-Bar Curl', 'Barbell', 'Biceps'],
  ['Dumbbell Curl', 'Dumbbell', 'Biceps'],
  ['Alternating Dumbbell Curl', 'Dumbbell', 'Biceps'],
  ['Hammer Curl', 'Dumbbell', 'Biceps,Forearms'],
  ['Incline Dumbbell Curl', 'Dumbbell', 'Biceps'],
  ['Preacher Curl', 'Barbell', 'Biceps'],
  ['Machine Preacher Curl', 'Machine', 'Biceps'],
  ['Cable Curl', 'Cable', 'Biceps'],
  ['Rope Hammer Curl', 'Cable', 'Biceps,Forearms'],
  ['Concentration Curl', 'Dumbbell', 'Biceps'],
  ['Spider Curl', 'Dumbbell', 'Biceps'],
  ['Reverse Curl', 'Barbell', 'Forearms,Biceps'],

  // ---- Triceps ----
  ['Close-Grip Bench Press', 'Barbell', 'Triceps,Chest'],
  ['Skull Crusher', 'Barbell', 'Triceps'],
  ['EZ-Bar Skull Crusher', 'Barbell', 'Triceps'],
  ['Overhead Dumbbell Extension', 'Dumbbell', 'Triceps'],
  ['Cable Overhead Extension', 'Cable', 'Triceps'],
  ['Triceps Pushdown', 'Cable', 'Triceps'],
  ['Rope Pushdown', 'Cable', 'Triceps'],
  ['Single-Arm Pushdown', 'Cable', 'Triceps'],
  ['Triceps Dip', 'Bodyweight', 'Triceps,Chest', 'bodyweight_reps'],
  ['Bench Dip', 'Bodyweight', 'Triceps', 'bodyweight_reps'],
  ['Diamond Push-Up', 'Bodyweight', 'Triceps,Chest', 'bodyweight_reps'],
  ['Triceps Kickback', 'Dumbbell', 'Triceps'],
  ['Machine Triceps Extension', 'Machine', 'Triceps'],

  // ---- Quads ----
  ['Back Squat', 'Barbell', 'Quads,Glutes,Core'],
  ['Front Squat', 'Barbell', 'Quads,Core'],
  ['Box Squat', 'Barbell', 'Quads,Glutes'],
  ['Pause Squat', 'Barbell', 'Quads,Glutes'],
  ['Smith Machine Squat', 'Smith', 'Quads,Glutes'],
  ['Hack Squat', 'Machine', 'Quads,Glutes'],
  ['Leg Press', 'Machine', 'Quads,Glutes'],
  ['Single-Leg Press', 'Machine', 'Quads,Glutes'],
  ['Leg Extension', 'Machine', 'Quads'],
  ['Belt Squat', 'Machine', 'Quads,Glutes'],
  ['Goblet Squat', 'Dumbbell', 'Quads,Glutes'],
  ['Bulgarian Split Squat', 'Dumbbell', 'Quads,Glutes'],
  ['Split Squat', 'Dumbbell', 'Quads,Glutes'],
  ['Walking Lunge', 'Dumbbell', 'Quads,Glutes'],
  ['Reverse Lunge', 'Dumbbell', 'Quads,Glutes'],
  ['Forward Lunge', 'Dumbbell', 'Quads,Glutes'],
  ['Step-Up', 'Dumbbell', 'Quads,Glutes'],
  ['Sissy Squat', 'Bodyweight', 'Quads', 'bodyweight_reps'],
  ['Kettlebell Goblet Squat', 'Kettlebell', 'Quads,Glutes'],

  // ---- Hamstrings ----
  ['Romanian Deadlift', 'Barbell', 'Hamstrings,Glutes,Back'],
  ['Dumbbell Romanian Deadlift', 'Dumbbell', 'Hamstrings,Glutes'],
  ['Stiff-Leg Deadlift', 'Barbell', 'Hamstrings,Glutes'],
  ['Single-Leg Romanian Deadlift', 'Dumbbell', 'Hamstrings,Glutes'],
  ['Lying Leg Curl', 'Machine', 'Hamstrings'],
  ['Seated Leg Curl', 'Machine', 'Hamstrings'],
  ['Standing Leg Curl', 'Machine', 'Hamstrings'],
  ['Nordic Curl', 'Bodyweight', 'Hamstrings', 'bodyweight_reps'],
  ['Good Morning', 'Barbell', 'Hamstrings,Back'],
  ['Glute-Ham Raise', 'Bodyweight', 'Hamstrings,Glutes', 'bodyweight_reps'],

  // ---- Glutes ----
  ['Hip Thrust', 'Barbell', 'Glutes,Hamstrings'],
  ['Barbell Glute Bridge', 'Barbell', 'Glutes'],
  ['Machine Hip Thrust', 'Machine', 'Glutes'],
  ['Cable Pull-Through', 'Cable', 'Glutes,Hamstrings'],
  ['Cable Glute Kickback', 'Cable', 'Glutes'],
  ['Hip Abduction Machine', 'Machine', 'Glutes'],
  ['Hip Adduction Machine', 'Machine', 'Quads,Glutes'],
  ['Kettlebell Swing', 'Kettlebell', 'Glutes,Hamstrings'],

  // ---- Calves ----
  ['Standing Calf Raise', 'Machine', 'Calves'],
  ['Seated Calf Raise', 'Machine', 'Calves'],
  ['Leg Press Calf Raise', 'Machine', 'Calves'],
  ['Smith Machine Calf Raise', 'Smith', 'Calves'],
  ['Single-Leg Calf Raise', 'Bodyweight', 'Calves', 'bodyweight_reps'],
  ['Dumbbell Calf Raise', 'Dumbbell', 'Calves'],

  // ---- Core ----
  ['Plank', 'Bodyweight', 'Core', 'time'],
  ['Side Plank', 'Bodyweight', 'Core', 'time'],
  ['Hollow Hold', 'Bodyweight', 'Core', 'time'],
  ['Dead Hang', 'Bodyweight', 'Forearms,Core', 'time'],
  ["Farmer's Carry", 'Dumbbell', 'Forearms,Traps,Core', 'time'],
  ['Hanging Leg Raise', 'Bodyweight', 'Core', 'bodyweight_reps'],
  ['Hanging Knee Raise', 'Bodyweight', 'Core', 'bodyweight_reps'],
  ['Cable Crunch', 'Cable', 'Core'],
  ['Crunch', 'Bodyweight', 'Core', 'bodyweight_reps'],
  ['Sit-Up', 'Bodyweight', 'Core', 'bodyweight_reps'],
  ['Decline Sit-Up', 'Bodyweight', 'Core', 'bodyweight_reps'],
  ['Ab Wheel Rollout', 'Other', 'Core', 'bodyweight_reps'],
  ['Russian Twist', 'Other', 'Core', 'bodyweight_reps'],
  ['Machine Crunch', 'Machine', 'Core'],
  ['Pallof Press', 'Cable', 'Core'],
  ['Back Extension', 'Bodyweight', 'Core,Glutes', 'bodyweight_reps'],

  // ---- Forearms ----
  ['Wrist Curl', 'Dumbbell', 'Forearms'],
  ['Reverse Wrist Curl', 'Dumbbell', 'Forearms'],
  ['Barbell Wrist Curl', 'Barbell', 'Forearms']
];

export function slugify(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export const PRESET_EXERCISES = RAW.map(([name, equipment, muscles, kind]) => ({
  id: slugify(name),
  name,
  equipment,
  muscles: muscles.split(','),
  kind: kind || 'weight_reps',
  custom: false
}));
