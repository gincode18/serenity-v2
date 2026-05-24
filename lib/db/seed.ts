import { config } from "dotenv";
config({ path: ".env.local" });

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { sql } from "drizzle-orm";
import path from "node:path";
import { activities } from "./schema";

const ACTIVITIES = [
  {
    title: "Meditation",
    description: "A mindful practice to reduce stress and increase awareness",
    category: "mental",
    recommendedMoods: ["anxious", "stressed", "overwhelmed"],
    difficultyLevel: "beginner",
    estimatedDuration: 15,
    tags: ["mindfulness", "relaxation"],
  },
  {
    title: "Running",
    description: "Outdoor cardiovascular exercise to boost mood and energy",
    category: "physical",
    recommendedMoods: ["energetic", "motivated", "stressed"],
    difficultyLevel: "intermediate",
    estimatedDuration: 45,
    tags: ["fitness", "outdoor"],
  },
  {
    title: "Journaling",
    description: "Expressive writing to process emotions and reflect",
    category: "mental",
    recommendedMoods: ["reflective", "emotional", "processing"],
    difficultyLevel: "beginner",
    estimatedDuration: 20,
    tags: ["self-reflection", "emotional-processing"],
  },
  {
    title: "Group Yoga Class",
    description: "Social and physical activity promoting wellness",
    category: "social",
    recommendedMoods: ["social", "energetic", "peaceful"],
    difficultyLevel: "intermediate",
    estimatedDuration: 60,
    tags: ["fitness", "social", "wellness"],
  },
  {
    title: "Nature Walk",
    description: "Peaceful outdoor activity to connect with nature",
    category: "physical",
    recommendedMoods: ["peaceful", "reflective", "stressed"],
    difficultyLevel: "beginner",
    estimatedDuration: 30,
    tags: ["outdoor", "mindfulness"],
  },
  {
    title: "Art Therapy",
    description: "Creative expression for emotional release",
    category: "mental",
    recommendedMoods: ["creative", "emotional", "processing"],
    difficultyLevel: "beginner",
    estimatedDuration: 45,
    tags: ["creativity", "self-expression"],
  },
] as const;

const dbPath = process.env.DATABASE_PATH || "./data/serenity.db";
const sqlite = new Database(path.resolve(dbPath));
const db = drizzle(sqlite);

// Insert any activity whose title isn't already present. Catalog is small, so iterate.
let inserted = 0;
for (const a of ACTIVITIES) {
  const existing = sqlite
    .prepare("SELECT id FROM activities WHERE title = ?")
    .get(a.title);
  if (existing) continue;
  db.insert(activities)
    .values({
      title: a.title,
      description: a.description,
      category: a.category,
      recommendedMoods: [...a.recommendedMoods],
      difficultyLevel: a.difficultyLevel,
      estimatedDuration: a.estimatedDuration,
      tags: [...a.tags],
    })
    .run();
  inserted++;
}

const total = sqlite.prepare("SELECT COUNT(*) AS n FROM activities").get() as { n: number };
console.log(`Seed complete. Inserted ${inserted} new, ${total.n} total activities.`);

sqlite.close();
