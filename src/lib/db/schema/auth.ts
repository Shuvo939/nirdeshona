import { boolean, date, index, integer, jsonb, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

/*
 * Better Auth tables (users, sessions, accounts, verifications).
 * Better Auth owns authentication; our own tables (profiles, roles, ...) own the rest.
 */

export const userRole = pgEnum("user_role", ["student", "teacher", "editor", "admin", "super_admin"]);

export const users = pgTable("users", {
  id: text().primaryKey(),
  name: text().notNull(),
  // Public profile slug (/u/<username>); lowercase a–z, 0–9, "_" and "."; null = the id is used.
  username: text().unique(),
  email: text().notNull().unique(),
  emailVerified: boolean().notNull().default(false),
  image: text(),
  role: userRole().notNull().default("student"),
  locale: text().notNull().default("bn"),
  banned: boolean().notNull().default(false),
  banReason: text(),
  bannedAt: timestamp({ withTimezone: true }),
  // A temporary block ends by itself at this time (null = until lifted).
  banExpires: timestamp({ withTimezone: true }),
  // Private note staff keep about the account (never shown to the user).
  staffNote: text(),
  lastSignInAt: timestamp({ withTimezone: true }),
  // Approved to write for the blog (writer application accepted). Editors and above may always write.
  writerSince: timestamp({ withTimezone: true }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: text().primaryKey(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    token: text().notNull().unique(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    ipAddress: text(),
    userAgent: text(),
    // Staff sessions need an emailed code before staff powers apply (lib/auth/staff-code.ts).
    twoFactorVerifiedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId)],
);

/** The current 6-digit sign-in code for a staff session (hashed; one per session). */
export const loginCodes = pgTable("login_codes", {
  sessionId: text()
    .primaryKey()
    .references(() => sessions.id, { onDelete: "cascade" }),
  codeHash: text().notNull(),
  attempts: integer().notNull().default(0),
  expiresAt: timestamp({ withTimezone: true }).notNull(),
  sentAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const accounts = pgTable(
  "accounts",
  {
    id: text().primaryKey(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accountId: text().notNull(),
    providerId: text().notNull(),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: timestamp({ withTimezone: true }),
    refreshTokenExpiresAt: timestamp({ withTimezone: true }),
    scope: text(),
    password: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId)],
);

export const verifications = pgTable(
  "verifications",
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.identifier)],
);

/** Our own profile data, separate from Better Auth's user row. */
/** People following people (LinkedIn/Medium style): follower sees the followed person's posts and writing first. */
export const userFollows = pgTable(
  "user_follows",
  {
    followerId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    followingId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.followerId, t.followingId] }), index().on(t.followingId)],
);

/** A member's experience on their profile (LinkedIn-style): jobs, tutoring, volunteering, leadership… */
export const profileExperiences = pgTable(
  "profile_experiences",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text().notNull(),
    org: text().notNull(),
    /** job | tutoring | volunteer | internship | leadership | other */
    kind: text().notNull().default("job"),
    location: text(),
    /** "YYYY-MM" */
    startsOn: text().notNull(),
    /** "YYYY-MM"; null = still doing it */
    endsOn: text(),
    description: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId)],
);

export const profiles = pgTable("profiles", {
  userId: text()
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  bio: text(),
  phone: text(), // private, never shown publicly
  institution: text(),
  levelSlug: text(), // e.g. "class-9", "hsc", "admission"
  district: text(),
  avatarKey: text(), // R2 object key
  /** Profile cover picture (R2 key under covers/), LinkedIn-style; none = the quiet default cover. */
  coverKey: text(),
  // Onboarding: who they are and what they came for (shapes the dashboard).
  accountType: text(), // "general" | "student" | "teacher"
  groupSlug: text(), // "science" | "commerce" | "humanities" (students, class 9+)
  interests: text().array(), // section slugs plus "exams" / "courses"
  // Study plan from onboarding (all optional): what they aim for and how they like to study.
  goal: text(), // "board" | "admission" | "job" | "skills" | "teach" | "explore"
  targetExamAt: date({ mode: "string" }), // the exam they are working towards (countdown on their home)
  dailyMinutes: integer(), // their own daily study target
  studyTime: text(), // "morning" | "noon" | "evening" | "night"
  subjectSlugs: text().array(), // the subjects they chose (SSC/HSC: lib/syllabus/choices.ts), else the ones they focus on; empty = all
  // Layout and display choices (lib/prefs/defs.ts normalises it; unknown keys are ignored).
  prefs: jsonb().$type<Record<string, unknown>>().notNull().default({}),
  // Optional parent or guardian address (students); only ever used for summaries the student turns on.
  guardianEmail: text(),
  // Who may start a private conversation: "all" | "tutors" (verified tutors and staff) | "none".
  messagesFrom: text().notNull().default("all"),
  onboardedAt: timestamp({ withTimezone: true }),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/** Why people left (no personal data kept): read by admins to improve the site. */
export const accountDeletions = pgTable("account_deletions", {
  id: uuid().primaryKey().defaultRandom(),
  reason: text().notNull(),
  note: text(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/**
 * Devices (browser + OS) an account has signed in from. Staff get a security e-mail only the first
 * time a sign-in comes from a device that isn't listed here.
 */
export const knownDevices = pgTable(
  "known_devices",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    deviceKey: text().notNull(),
    label: text(),
    firstSeen: timestamp({ withTimezone: true }).notNull().defaultNow(),
    lastSeen: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.deviceKey] })],
);
