import { sql } from "drizzle-orm";
import { boolean, date, index, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";

/*
 * Surveys (Step 21). Editors build a short questionnaire (choice, rating and text questions, kept as JSON on the
 * survey); people answer on /surveys/<slug>. "members" surveys take one answer per signed-in account, "all" surveys
 * also take guests (captcha + a salted IP hash). Choice and rating results can be shown to people who answered;
 * text answers are only for staff. Once a survey has answers its questions can be reworded or added to, never
 * removed or changed in kind, so old answers keep their meaning.
 */

export type SurveyOption = { id: string; bn: string; en: string };
export type SurveyQuestion = {
  id: string;
  kind: "single" | "multi" | "rating" | "short" | "long";
  bn: string;
  en: string;
  required: boolean;
  options: SurveyOption[];
};
export type SurveyAnswer = string | string[] | number;

export const surveys = pgTable(
  "surveys",
  {
    id: uuid().primaryKey().defaultRandom(),
    slug: text().notNull().unique(),
    titleBn: text().notNull(),
    titleEn: text().notNull().default(""),
    introBn: text().notNull().default(""), // Markdown shown above the questions
    introEn: text().notNull().default(""),
    questions: jsonb().$type<SurveyQuestion[]>().notNull().default([]),
    audience: text().notNull().default("all"), // all | members
    showResults: boolean().notNull().default(true), // choice/rating totals for people who answered
    closesOn: date({ mode: "string" }), // last Dhaka day; null = open until closed
    status: text().notNull().default("draft"), // draft | open | closed
    createdBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.status, t.createdAt)],
);

export const surveyResponses = pgTable(
  "survey_responses",
  {
    id: uuid().primaryKey().defaultRandom(),
    surveyId: uuid()
      .notNull()
      .references(() => surveys.id, { onDelete: "cascade" }),
    userId: text().references(() => users.id, { onDelete: "set null" }),
    ipHash: text(), // guests only, for the per-sender limit
    answers: jsonb().$type<Record<string, SurveyAnswer>>().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index().on(t.surveyId, t.createdAt),
    uniqueIndex()
      .on(t.surveyId, t.userId)
      .where(sql`${t.userId} is not null`),
    index().on(t.surveyId, t.ipHash, t.createdAt),
  ],
);
