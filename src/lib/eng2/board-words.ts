import { PREP_PHRASES, PREPS, type Prep } from "./prepositions";
import { WORDS, type Word } from "./vocab";

/*
 * What the boards really asked: question 2 (prepositions) and question 11 (synonym, antonym) of the papers we could read,
 * 2017 to 2024. Only facts are kept here, which gap wanted what in which paper; the passages are not ours and stay out.
 * There was no such paper in 2020 and 2021. A new paper is one more line, and every count follows.
 *
 * Paper: board and year, "+" between papers that had the same question. 2018 had two papers for all boards (A, B).
 * Prepositions: ten gaps, "answer" or "answer:word that decides it" ("/" between answers that are both right, "_" for a space).
 */
const PREP_PAPERS = `
DB24|from of:rule for of in in in of/about:careful in as:such
RB24|in:instrumental about:bring of:devoid to:contribute in:role of on:emphasis with:provide in:interest with:treat
CtgB24|with/by:beset to:add beyond:go of:lack for:responsible of:devoid for against:action of:walk with:cooperate
BB24|from:derive of:aware to:indifferent for:passion without after:run to:confine without over:mastery from/of:benefit
JB24|of for of by out:drop to:confine in of/for:opportunity in to:vulnerable
CB24|among of with/to:connect across/beyond to:addicted like to:used on behind:lag from:aloof
DinB24|to:known from:pass_away from:escape into:roll to:common for:mourn for:die into:sink from:save for:ready
MB24|in in of:part_and_parcel_of to:cruel through:go for from/by with beyond:beyond_description of:instead_of
Alim24+CB23+DinB19|of:form of of at:look at:wonder to:point in:presence about:detail from:take_away of:appreciation
DB23|to:accustomed to:addicted to:averse to:cling to:used about/of:doubtful of:conscious of:boastful with:behave to:attend
RB23|on:pity around with:fill for:love from from into from into:fall of:relieve
SB23+CtgB23|for/to:curse to:hindrance for into:sink for:respect of:devoid to:stick by:abide on:effect against:stand
BB23|of:speak_ill to/in:inclination to in:indulge on:effect of into:burst at of:aware up:give
JB23|on:rely with:share of:glimpse to:guide in/of around in from on:effect of:one
DinB23|in:problem to:victim for/behind:reason for into on:carry from:free in on:effect in:in_this_respect
MB23|in in out in for:homesick of in in to:belong beyond
DB22|on in across/around for/up_to to/for:useful in out from:made for/to:good by/on
BB22|in:problem from:suffer by:abide in to:in_proportion_to under:under_control in:in_this_regard among with:with_a_view_to for
CtgB22|about:bring in:revolution from in/within on:dependent of in like to for
CB22|on:rely with:share of:glimpse to:guide of/in around in from on:effect of:one
DinB22|off:off_the_coast_of by:form on/in from:come besides on:based of from to/for:important from/with
JB22|at over:preside with:start of:one out:read on/about:speech in:regular to:attentive in:take_part_in against:movement
MB22|of:architect in:role of from to:according with under:under_control before/in in after:hanker
RB22|at:at_the_age_of off:marry at for/in after with:help to:pertain on/about:discussion to:related from
SB22|to:familiar of:feeling in out:stretch to:confine for:theme of:of_one's_own from:borrow at:look for:difficult
DB19|as:work to:known from:suffer of:deprive for:long after:hanker by with:satisfied for:responsible on/upon:depend
RB19|behind/over into/to for:prepare of at/to:nod into:burst with with:fill in in:die
CtgB19|to:attentive to:indifferent by:by_rote for:hunt for:thirst to:confine of:aware of/around to:listen by:abide
BB19|on outside/near past/towards to:listen in of/about:tell on/in to/towards till/until in/at:arrive
SB19|for:look inside/in across/on under out about:about_to on at:point to:opposite without
CB19|of to/for between/among:relationship for:for_example in/inside on:on_top_of in in of/about with/to
JB19|in:inherent to/for:attachment for:love for:noted from:different into:sink of:worthy of:unaware for:celebrated upon/on:look_down
A18|to:useful for:essential from:protect by by/along in to:add with:provide in:take of:take_care_of
B18|of/about:idea with:teem of with by/through with:associated in/at with:communicate around/across to:prejudicial
DB17|in:role in:in_short around of for of/among for:for_lack_of of:importance in of:matter
RB17|in in through:go of:example to:happen around/in of:tributary into:flow through with:link
CtgB17|in:born at:at_the_age_of of/among for:award to:contribution in:include of/in to:married of:member on
BB17|about:know to:write with as/for:select on/into:get at with after/on at with
SB17|of:catch_sight_of to/with:talk in:in_a_hurry of:one at/in with:intimacy from:separate of:completion for:bleed with:meet
JB17|for:impossible in:in_store_for from:conceal like for of:ignorant in/on of of:ignorant for/in
CB17|for/through of of against:fight to:surrender of:number in/during:die after of in:in_memory_of
DinB17|in on:on_the_way_to to over for:care down:break of:a_good_deal_of in:in_difficulty on in
`;
/* Synonyms and antonyms: "word+" its synonym was asked, "word-" its antonym. */
const WORD_PAPERS = `
DB24|all-,dream+,generally-,appear-,sleep-,short+,long+,sometimes-,night+,really+,romantic-,horrible+,extremely+,nightmare-
RB24|ideal-,obedient-,derail+,right+,materialize+,worthy+,zeal+,devote+,regular-,leisure-,frugal-,noble-,squander+,unfortunately-
CtgB24|pleasant-,beneficial-,regularly-,advisable+,appear+,best-,quiet-,environment+,beast+,serene+,impressed+,jovial-,temper+,rest-
BB24|never-,weak-,discourage-,frustrating+,interest+,ability-,dream+,best-,success-,achieve+,mentor+,instruct-,countless+,growth+
JB24|modern-,different-,method+,develop-,curious+,observation+,mere+,knowledge+,alert-,latent+,talent+,more-,support-,guide-
CB24|common-,calamity+,violent+,deep-,inside-,chance+,occur+,active-,frequently-,responsible-,development+,reduce-,aware+,gravity+
DinB24|dangerous+,mortifying-,cause+,major-,fatal-,injurious+,impede-,normal+,inside-,hinder+,poisonous+,unlimited-,avoid-,peaceful-
MB24|success-,great-,importance+,outcome+,intention+,trust-,respect-,eager-,prove+,overcome+,value+,deed+,praise-,sincere+
Alim24|though+,harmful+,people+,cabin+,logic-,clear-,many+,incurable-,money+,ill-,passive-,more+,believe+,enjoyable-
DB23|good-,writer+,speaker+,recitation+,impossible-,lazy-,main-,sincerity+,seriousness+,consideration+,serious-,possible-,intention+,shine+
RB23|optimistic-,success-,hard+,guideline+,understand+,important-,diligent+,rely+,honesty-,help-,peak+,harbour+,laborious-,shine+
CtgB23|writer+,good-,speaker+,recitation+,impossible+,lazy-,sincerity-,seriousness+,consideration+,possible-,intention+,shine+,suffer+,unhappiness-
SB23|popular-,effect+,touch+,friend-,means+,connected-,help+,make+,unknown-,easy-,thrive+,harass+,teenager-,spend+
BB23|hospitality+,friendly-,generous+,treatment+,entertainment-,stranger-,encourage+,travel+,having+,self-centred-,etiquette+,peace-,amity-,cultivate+
JB23|curse-,retard+,illiterate-,darkness-,goal+,conservative-,little+,unconscious+,whole+,success-,responsibility+,measure+,poor-,remove+
CB23|basic+,essential+,development+,condition+,inaccessibility-,illiterate+,sanitation+,population+,healthy-,teach-,spend-,enable-,properly+,ability-
DinB23|create+,extend-,insult-,criticize-,unable-,close+,early-,return+,help+,everyone-,harmful-,effect+,counsellor+,trained-
MB23|good-looking+,dark+,flawless+,shiny-,slender-,graceful+,stylishly-,appreciate-,worry-,notice-,talent+,beauty-,ambition+,intelligence+
DB19|outer-,proletarian+,launch+,prepare+,begin-,faultless-,nausea+,discomfort-,maintain+,later-
RB19|dynamic-,plan-,aim+,direction+,profession+,suit-,aptitude-,vary+,educate+,citizen-
CtgB19|fascinating-,interest+,impatient-,immoral+,contain+,illogical-,indifferent+,perfect-,instructive+,ethical-
SB19|good-looking+,dark+,flawless+,shiny-,slender-,graceful+,stylishly-,appreciate-,notice-,ambition+
BB19|require+,proficiency-,wonder+,tested+,equally-,disappointing+,presumably-,qualify-,obviously-,wrong+
CB19|different+,seek+,eager-,observation+,mere-,alert+,latent-,instructor+,guide-,way+
JB19|virtue+,a lot+,courteous-,discourtesy+,win-,enemy+,ensure+,anger-,remove+,cordiality-
DinB19|ideal+,master+,make-,method+,convincing-,praise-,mistake+,angry-,simple-,moral+
A18|unique-,mighty-,humanity+,reliable-,valuable-,ritual+,worthless+,loneliness+,ailment+,happiness-
B18|friend-,need-,sympathy+,prove+,false-,harm-,laugh-,pleasure+,bring+,knowledge-,idea+,everlasting+,throughout+,life-
DB17|popular-,form+,entertainment+,organize+,sponsor+,multinational-,pay-,watch+,maximum-,recognition-
RB17|obviously+,prestige+,national+,unique-,native-,variety+,emerge-,control-,important+,intelligibility-
CtgB17|liberation+,brutal-,massacre+,human-,located-,call+,surround+,start-,kill+,largest-
BB17+JB17|success-,job+,great-,because+,know+,follow-,rule+,never-,victory+,desirable-
SB17|fertile+,industrious-,ceaselessly+,lazy+,love-,strong+,moving-,respect+,grateful-,devotion+
CB17|people+,conservative-,early-,believe+,world+,all-,poverty-,suffering+,overcome+,same-
DinB17|perplexing-,upsetting-,imperialism+,evil-,sooner-,chuck+,better-,theoretically+,secretly+,oppressor+
`;
const BOARD: Record<string, [string, string]> = {
  DB: ["ঢাকা", "Dhaka"], RB: ["রাজশাহী", "Rajshahi"], CtgB: ["চট্টগ্রাম", "Chattogram"], BB: ["বরিশাল", "Barishal"], JB: ["যশোর", "Jashore"], CB: ["কুমিল্লা", "Cumilla"],
  DinB: ["দিনাজপুর", "Dinajpur"], MB: ["ময়মনসিংহ", "Mymensingh"], SB: ["সিলেট", "Sylhet"], Alim: ["আলিম", "Alim"], A: ["সব বোর্ড (ক)", "All boards (A)"], B: ["সব বোর্ড (খ)", "All boards (B)"],
};
const digits = (s: string) => s.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]);
export const paperName = (id: string, en = false) => {
  const [, b, y] = /^(\D+)(\d+)$/.exec(id)!;
  return en ? `${BOARD[b][1]} 20${y}` : `${BOARD[b][0]} ২০${digits(y)}`;
};
export const yearOf = (id: string) => 2000 + Number(id.slice(-2));

const lines = (s: string) => s.trim().split("\n").map((l) => l.split("|")).map(([ids, rest]) => ({ ids: ids.split("+"), rest }));
export const PREP_ROWS = lines(PREP_PAPERS).map(({ ids, rest }) => ({
  ids,
  gaps: rest.split(" ").map((g) => {
    const [p, w] = g.split(":");
    return { p: p.replace(/_/g, " ").split("/"), w: w?.replace(/_/g, " ") };
  }),
}));
export const WORD_ROWS = lines(WORD_PAPERS).map(({ ids, rest }) => ({ ids, words: rest.split(",").map((x) => ({ w: x.slice(0, -1), side: (x.endsWith("+") ? "same" : "opposite") as "same" | "opposite" })) }));
/** Papers read, each board and year once. */
export const PAPERS = { prep: new Set(PREP_ROWS.flatMap((r) => r.ids)).size, words: new Set(WORD_ROWS.flatMap((r) => r.ids)).size };

export type PrepRow = Prep & { papers: string[] };
export type WordRow = Word & { papers: { id: string; side: "same" | "opposite" }[] };
const newest = (a: string, b: string) => yearOf(b) - yearOf(a) || a.localeCompare(b);
/** Each pair of the store with the papers that asked it. */
export const PREP_LIST: PrepRow[] = [...PREPS, ...PREP_PHRASES].map((x) => ({ ...x, papers: [...new Set(PREP_ROWS.filter((r) => r.gaps.some((g) => g.w === x.w && x.p.split(" / ").some((p) => g.p.includes(p)))).flatMap((r) => r.ids))].sort(newest) }));
export const WORD_LIST: WordRow[] = WORDS.map((x) => ({ ...x, papers: WORD_ROWS.flatMap((r) => { const y = r.words.find((a) => a.w === x.w); return y ? r.ids.map((id) => ({ id, side: y.side })) : []; }).sort((a, b) => newest(a.id, b.id)) }));
/** How often each preposition was an answer; a gap with two right answers counts for the first. */
export const PREP_ANSWERS: [string, number][] = [...PREP_ROWS.reduce((m, r) => { for (const g of r.gaps) m.set(g.p[0], (m.get(g.p[0]) ?? 0) + r.ids.length); return m; }, new Map<string, number>())].sort((a, b) => b[1] - a[1]);
