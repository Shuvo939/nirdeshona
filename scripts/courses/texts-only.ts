/*
 * Files the Worker never contains: the courses' texts (they are published as files, docs/COURSE_FILES.md) and what the site doesn't
 * see at all. Everything else is code and needs a build. Not sure about a file? Then it is code.
 */
const TEXTS = [
  /^src\/lib\/[^/]+\/content\/.+\.ts$/,
  /^content\/ict\/.+\.txt$/, // what scripts/ict writes the lesson files from
];
const UNSEEN = [/^docs\//, /^[^/]+\.md$/, /^e2e\//, /\.test\.ts$/, /^playwright\.config\.ts$/, /^scripts\/(?:dev|loadtest)\//, /^\.github\/workflows\/(?:ci|loadtest)\.yml$/];

export const onlyTexts = (file: string) => [...TEXTS, ...UNSEEN].some((r) => r.test(file));
