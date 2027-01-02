import type { PgColumn, PgTable } from "drizzle-orm/pg-core";

import * as s from "@/lib/db/schema";

/*
 * What of a person's data goes into "Download my data" besides what exportAccount shapes by hand.
 * A table that holds something of a person is in exactly one place: written out in exportAccount, in MORE, or in
 * LEFT_OUT with the reason. export-tables.test.ts is red until a new table has its place.
 */

type More = { table: PgTable; /** The column with the person's id. */ by: PgColumn; /** Left out besides that column. */ without?: string[] };
const t = (table: PgTable, by: PgColumn, ...without: string[]): More => ({ table, by, without });

export const MORE: Record<string, More> = {
  knownDevices: t(s.knownDevices, s.knownDevices.userId, "deviceKey"),
  experiences: t(s.profileExperiences, s.profileExperiences.userId),
  following: t(s.userFollows, s.userFollows.followerId),
  blocked: t(s.userBlocks, s.userBlocks.blockerId),
  badges: t(s.userBadges, s.userBadges.userId, "awardedBy"),
  points: t(s.userPoints, s.userPoints.userId),
  roles: t(s.userRoles, s.userRoles.userId, "grantedBy"),
  files: t(s.media, s.media.uploadedBy, "moderation"),

  commentReactions: t(s.commentReactions, s.commentReactions.userId),
  reportsOnComments: t(s.commentReports, s.commentReports.userId),
  reports: t(s.reports, s.reports.reporterId, "handledBy"),
  answersInGroups: t(s.forumAnswers, s.forumAnswers.authorId),
  votesInGroups: t(s.forumVotes, s.forumVotes.userId),
  groups: t(s.groupMembers, s.groupMembers.userId),
  savedGroupPosts: t(s.threadBookmarks, s.threadBookmarks.userId),
  followedGroupPosts: t(s.threadFollows, s.threadFollows.userId),
  writerApplication: t(s.writerApplications, s.writerApplications.userId, "reviewedBy"),
  messagesToUs: t(s.contactMessages, s.contactMessages.userId, "ipHash"),
  surveyAnswers: t(s.surveyResponses, s.surveyResponses.userId, "ipHash"),

  quotesSent: t(s.quotes, s.quotes.submittedBy, "checkedBy", "trashedBy", "trashedFrom", "staffNote"),
  postsWrittenTogether: t(s.articleAuthors, s.articleAuthors.userId),
  quoteLikes: t(s.quoteLikes, s.quoteLikes.userId),
  quoteSaves: t(s.quoteSaves, s.quoteSaves.userId),
  quoteCollections: t(s.quoteCollections, s.quoteCollections.userId),
  quoteWriters: t(s.quoteAuthorFollows, s.quoteAuthorFollows.userId),

  competitions: t(s.competitionEntries, s.competitionEntries.userId),
  competitionCertificates: t(s.competitionCertificates, s.competitionCertificates.userId),
  examSlots: t(s.examSlotBookings, s.examSlotBookings.userId),
  exercises: t(s.exerciseAttempts, s.exerciseAttempts.userId),
  institutions: t(s.institutionMembers, s.institutionMembers.userId),
  followedCirculars: t(s.circularFollows, s.circularFollows.userId),

  finishedLessons: t(s.lessonProgress, s.lessonProgress.userId),
  courseProgress: t(s.kitProgress, s.kitProgress.userId),
  coursePapers: t(s.kitPapers, s.kitPapers.userId, "show", "asked"),
  courseChallenges: t(s.kitPasses, s.kitPasses.userId),
  courseSettings: t(s.kitPrefs, s.kitPrefs.userId),
  courseDays: t(s.kitActivity, s.kitActivity.userId),
  ictDays: t(s.ictActivity, s.ictActivity.userId),
  courseAccess: t(s.courseGrants, s.courseGrants.userId, "grantedBy", "note"),
  courseReviews: t(s.courseReviews, s.courseReviews.userId, "replyBy"),
  courseReviewVotes: t(s.courseReviewVotes, s.courseReviewVotes.voterId),
  courseWishlist: t(s.courseWishlist, s.courseWishlist.userId),
  noteSummaries: t(s.noteSummaries, s.noteSummaries.userId, "notesHash"),
  coachPlans: t(s.coachReports, s.coachReports.userId, "statsHash", "batch"),
  revisionCards: t(s.reviewCards, s.reviewCards.userId),
  revisionHistory: t(s.reviewLog, s.reviewLog.userId),
  studyDays: t(s.studyChecks, s.studyChecks.userId),

  purchases: t(s.purchases, s.purchases.userId, "decidedBy", "note"),
  creditsGiven: t(s.creditGrants, s.creditGrants.userId, "grantedBy", "note"),
  creditsHistory: t(s.creditLedger, s.creditLedger.userId),
  creditsUsed: t(s.creditCharges, s.creditCharges.userId, "key"),
  creditChoices: t(s.creditChoices, s.creditChoices.userId),
  monthlyUse: t(s.usageCounters, s.usageCounters.userId),

  notifications: t(s.notifications, s.notifications.userId),
  notificationChoices: t(s.notificationPrefs, s.notificationPrefs.userId),
  interests: t(s.feedInterests, s.feedInterests.userId),
  ownAi: t(s.userAiConnections, s.userAiConnections.userId, "encryptedKey", "iv", "keyVersion"),
  ownAiChoices: t(s.userAiSettings, s.userAiSettings.userId),

  // The tutor service that was closed: people's own words in it are still theirs.
  tuitionPosts: t(s.tuitionPosts, s.tuitionPosts.authorId),
  tuitionApplications: t(s.tuitionApplications, s.tuitionApplications.tutorId),
  tutorProfile: t(s.tutorProfiles, s.tutorProfiles.userId, "verifiedBy"),
  tutorReviews: t(s.tutorReviews, s.tutorReviews.userId),
};

/** A person's id is in them, but they aren't in the file, and why. Keys are the schema's names. */
export const LEFT_OUT: Record<string, string> = {
  accounts: "how they sign in: passwords and keys",
  sessions: "keys to the account; the devices themselves are in knownDevices",
  pushSubscriptions: "addresses that let somebody send notifications to their phone",
  conversations: "only who wrote with whom and when; their own messages are in messagesSent",
  aiCalls: "what a call of an AI cost us: no text of theirs",
  moderationEvents: "safety records; showing them teaches how to get round the filter",
  feedItemState: "what was on their screen and for how long; what came of it is in interests",
  feedMemoryTrash: "kept a few days only to undo clearing their interests",
  auditLog: "the staff's actions",
};

/** Columns that only say which of the staff made or changed something of the site: not a person's own data. */
export const STAFF_COLUMNS = /^(createdBy|updatedBy|editedBy|trashedBy|reviewedBy|reviewerId|checkedBy|checksApprovedBy|verifiedBy|requestedBy|grantedBy|awardedBy|handledBy|decidedBy|changedBy|replyBy|instructorId|by|firstBy|secondBy|followingId|blockedId|lastSenderId|startedBy)$/;
