/*
 * Every table of the database that is NOT read by a connector, and why. A new table must be put here or in a
 * connector, or CI fails (registry.test.ts): forgetting it can't mean "shown".
 */
export const NOT_READ: Record<string, string> = Object.fromEntries(
  (
    [
      // Asked for one by one, under its own rules, never copied.
      ["Asked live under the exam rules (lib/help/bank.ts): never a question of an exam running or to come", "questions question_options answer_keys question_sources"],
      ["Read live for the person who asks, only their own", "exam_attempts attempt_answers grading_results review_cards enrollments lesson_progress ict_progress ict_activity ict_challenge_passes ict_prefs kit_progress kit_activity kit_passes kit_prefs kit_papers credit_ledger credit_grants credit_charges credit_choices subscriptions purchases course_grants certificates notifications notification_prefs circular_follows study_plans study_tasks study_sessions study_focus user_points user_badges competition_entries exam_slot_bookings thread_follows user_follows group_members quote_author_follows course_wishlist bookmarks thread_bookmarks question_bookmarks question_folders quote_likes quote_saves"],
      ["The heart of Disha itself, not content", "disha_shards disha_fills disha_replies disha_reports disha_config disha_tests disha_test_runs disha_working ai_batches content_seeds content_index embeddings question_vectors content_changes content_sync help_searches"],
      // Never.
      ["Private: somebody's own words, files or conversations", "messages conversations disha_chats own_cards lesson_notes note_summaries tool_docs tool_runs study_checks practice_sets coach_reports quote_collections quote_collection_items ict_projects ict_shares contact_messages job_applications writer_applications survey_responses course_reviews course_review_votes comments comment_reactions comment_reports comment_translations doc_feedback help_feedback reports moderation_events exercise_attempts review_log"],
      ["Who people are and how they sign in", "user_ai_connections user_ai_settings users accounts sessions verifications login_codes known_devices used_tokens profiles profile_experiences user_roles user_blocks push_subscriptions account_deletions institutions institution_members"],
      ["Exam papers and marking", "ai_eval_samples ai_eval_runs ai_eval_items exam_questions exam_slots exam_patterns rubrics grading_jobs grading_reviews grading_verdicts grading_shadows paper_imports qgen_jobs question_ai_meta question_revisions question_explanations exercises competition_certificates"],
      ["How the site runs", "ad_campaigns ad_config ad_stats ai_alerts ai_calls ai_free_use writing_checks ai_tasks audit_log email_log email_suppressions site_settings usage_counters view_hits media page_layouts site_texts translation_jobs moderation_terms credit_prices quote_fonts quote_days feed_interests feed_item_state feed_memory_trash feed_priority feed_uses"],
      ["Part of something that is read", "posts series tags article_tags article_authors article_reactions help_article_versions quote_tags course_announcements forum_votes"],
      ["Of a service that was removed; kept, not shown", "forum_answers tutor_profiles tutor_reviews tuition_posts tuition_applications"],
    ] as const
  ).flatMap(([why, tables]) => tables.split(" ").map((t) => [t, why])),
);
