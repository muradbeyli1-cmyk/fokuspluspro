import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
  boolean,
  jsonb,
  real,
  index,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  role: text("role").notNull(), // 'specialist' | 'parent'
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  centerName: text("center_name"),
  title: text("title"),
  phone: text("phone"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const authSessions = pgTable("auth_sessions", {
  token: text("token").primaryKey(),
  userId: integer("user_id").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
});

export const children = pgTable(
  "children",
  {
    id: serial("id").primaryKey(),
    specialistId: integer("specialist_id").notNull(),
    parentId: integer("parent_id"),
    fullName: text("full_name").notNull(),
    birthDate: text("birth_date").notNull(), // YYYY-MM-DD
    gender: text("gender").notNull(), // 'male' | 'female'
    parentName: text("parent_name"),
    parentPhone: text("parent_phone"),
    referral: text("referral"),
    inviteCode: text("invite_code").notNull().unique(),
    isDemo: boolean("is_demo").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("children_specialist_idx").on(t.specialistId), index("children_parent_idx").on(t.parentId)],
);

export const sessionRuns = pgTable(
  "session_runs",
  {
    id: serial("id").primaryKey(),
    childId: integer("child_id").notNull(),
    sessionNo: integer("session_no").notNull(),
    mode: text("mode").notNull(), // 'center' | 'home' | 'online'
    status: text("status").notNull().default("in_progress"),
    parentPresent: boolean("parent_present").default(false).notNull(),
    observerName: text("observer_name"),
    note: text("note"),
    startedAt: timestamp("started_at").defaultNow().notNull(),
    completedAt: timestamp("completed_at"),
    totalSec: integer("total_sec").default(0).notNull(),
  },
  (t) => [index("runs_child_idx").on(t.childId)],
);

export const taskResults = pgTable(
  "task_results",
  {
    id: serial("id").primaryKey(),
    runId: integer("run_id").notNull(),
    childId: integer("child_id").notNull(),
    sessionNo: integer("session_no").notNull(),
    taskIdx: integer("task_idx").notNull(),
    taskKey: text("task_key").notNull(),
    mode: text("mode").notNull(),
    domain: text("domain").notNull(),
    title: text("title").notNull(),
    ageGroup: text("age_group").notNull(),
    score: real("score").notNull(),
    metrics: jsonb("metrics").$type<Record<string, number>>().notNull(),
    durationSec: real("duration_sec").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("results_child_idx").on(t.childId), index("results_run_idx").on(t.runId)],
);

export const onlineLinks = pgTable("online_links", {
  token: text("token").primaryKey(),
  childId: integer("child_id").notNull(),
  sessionNo: integer("session_no").notNull(),
  createdBy: integer("created_by").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  completedAt: timestamp("completed_at"),
});
