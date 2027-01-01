import { wordOf } from "../../vocab";
import { asSets } from "./set";

/* Question 11 of the model tests (../synonym-sets.ts has the format), made from the course's store of words: [brave+] asks for a synonym, [brave-] for an antonym. */
const PREFIX = /^(un|in|im|il|ir|dis|mis)/;
const mark = (text: string) =>
  text.replace(/\[([A-Za-z-]+?)([+-])\]/g, (_, shown: string, side: string) => {
    const w = wordOf(shown);
    const same = side === "+";
    const answers = same ? w?.same : w?.opposite;
    if (!w || !answers?.length) throw new Error(`no ${same ? "synonym" : "antonym"} of ${shown} in the store`);
    const rule = !same && answers.some((a) => a.replace(PREFIX, "") === w.w || a === w.w.replace(/ful$/, "less")) ? "prefix" : w.kind === "p" ? "person" : w.kind === "v" ? "verb" : w.kind === "n" ? "noun" : "thing";
    return `{${shown} (${same ? "synonym" : "antonym"})|${answers.join("|")}#${rule}@${w.bn}~${w.w}:${same ? "same" : "opposite"}}`;
  });

export const MODEL_SYNONYMS = asSets(([
  ["A nurse in the flood", "Selina is a [brave+] nurse in a [small-] hospital. She is [gentle-] to every patient. During the flood she did not [leave+] her ward. The road was [dangerous-], and the water was [deep-]. Her [courage+] gave new hope to the sick. She never talks about her own [success-]. People [respect+] her and will always [remember-] her work."],
  ["The sea", "The sea is [huge+] and full of [strange+] things. Sometimes it is [calm-], and sometimes it is [violent+]. Near the shore it is [shallow-]. Fishermen [begin+] their work before sunrise and face every [danger-] together. The sea can [destroy-] a boat in a minute, but it also gives us [plentiful+] fish. We must [protect+] it from dirt."],
  ["A good speech", "A good speech should be [short-] and [clear-]. The speaker must be [confident-]. He should [avoid+] [difficult-] words. He should not [hide+] the truth or [insult+] anybody. A [polite-] word can [win-] many hearts. A [useful+] example does more than a hundred lines."],
  ["Poverty", "Poverty is a [terrible+] curse. A [poor-] man cannot [enjoy+] his life. He has to [suffer+] from hunger, and he cannot [educate+] his children. He thinks of the [future-] with fear. But poverty is not [permanent-]. An [industrious+] man can [overcome+] it. He only needs some [knowledge-] and a little help."],
  ["A park in the city", "A park is a [necessary-] part of a city. Its [beautiful+] trees give us [fresh-] air. Old people go there for a [quiet+] hour, and children [love-] to run there. It is a [safe-] place in the morning. But some people [pollute+] it. They [damage+] the plants and [disobey-] the rules. The city should [maintain+] its parks well."],
  ["An old capital", "This is an [ancient-] city, and it is [famous+] for its history. A [mighty+] king ruled here. The [whole+] city was inside a [strong-] wall. Traders from [distant+] lands would [arrive-] here every day. Then the city began to [decay+]. Its [glory+] is gone now. We should [save+] what is left."],
  ["Anger", "Anger is our [enemy-]. An [angry+] man cannot think well. He may say [foolish-] things and [damage+] his good name. He has no [control+] over his tongue. A [wise+] man stays [patient-] and [silent-]. He is always ready to [forgive+]. So there is [peace-] in his house."],
  ["On the road", "We do not travel for [pleasure+] only. Travelling can [extend+] our knowledge and change a [narrow-] mind. We meet [friendly-] people and eat [delicious+] food. We see [modern-] cities and [old-] villages. A [curious+] traveller asks many questions. He does not [fear+] a hard road. He is [thankful+] for every new day."],
  ["A true leader", "A [great+] leader does not [exploit+] his people. He is [honest-] and never breaks his word. He knows how to [encourage-] the weak and [oppose+] the wrong. His words are [simple-], but his thoughts are [noble+]. He is [humble-] even after a [victory-]. So people [trust+] him."],
  ["When the rain comes", "After a [long-] summer we wait for the rain. The [thick-] clouds come and cover the sky. The [hot-] earth becomes cool, and the [dry-] fields turn green. Farmers are [happy+]. But a [sudden+] flood may come too. It can [stop-] all work and [increase-] the [suffering+] of the poor. So we should be [careful-] in the rainy season."],
] as [string, string][]).map(([t, x]) => [t, mark(x)]));
