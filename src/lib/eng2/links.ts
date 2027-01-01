/*
 * Texts of the link lab: who does each pronoun stand for? {a Rafi} is a noun with its letter, [he=a~why] a pronoun
 * and its noun, [he=?~why] one that cannot be told; `fix` is the text made clear. All sentences are our own.
 */
type Source = { text: string; fix?: string };
export const LINK_TEXTS: Source[] = [
  { text: "{a Rina} lost {b the key}, but [she=a~she মানে একজন মেয়ে: Rina।] found [it=b~it মানে একটি জিনিস: the key।] again." },
  { text: "{a Rafi} told {b Karim} that [he=?~দুজনই ছেলে। পাশ কে করেছে, sentence-টি বলছে না।] had passed.", fix: "Rafi told Karim that Karim had passed." },
  { text: "{a The girls} watered {b the plants} because [they=b~শুকিয়ে যাচ্ছিল গাছ, মেয়েরা নয়। dry শব্দটিই বলে দেয়।] were dry." },
  { text: "{a The stone} hit {b the glass}, and [it=b~ভাঙে কাচ। অর্থ থেকে বোঝা যায়, তবু পরীক্ষায় the glass লেখাই নিরাপদ।] broke.", fix: "The stone hit the glass, and the glass broke." },
  { text: "{a My uncle} has {b a boat}. [He=a~He মানে একজন পুরুষ: My uncle।] painted [it=b~it মানে জিনিসটি: a boat।] blue." },
  { text: "{a The shop} was open, but [they=?~they কারা? দোকানে কারা, লেখাই নেই।] had no salt.", fix: "The shop was open, but the shopkeeper had no salt." },
  { text: "{a Mitu} met {b her aunt} when [she=?~Mitu, না খালা? দুজনেই she।] was coming from {c college}.", fix: "Mitu met her aunt when Mitu was coming from college." },
  { text: "{a The boys} thanked {b the old man} because [he=b~he একজন পুরুষ, The boys plural।] had helped [them=a~them plural: The boys।]." },
  { text: "{a Dhaka} is {b a big city}. [Its=a~Its মানে Dhaka-র।] {c streets} are busy, and [they=c~they plural: streets।] are never empty." },
  { text: "{a My brother} smokes. [This=?~This পেছনে noun নেই, আছে একটি পুরো কথা। সেই কাজের নাম লেখো।] worries {b my mother}.", fix: "My brother smokes. This habit worries my mother." },
  { text: "{a The farmer} sold {b his cow}, [which=b~which-এর ঠিক আগের noun: his cow।] gave a lot of {c milk}." },
  { text: "{a The bus} hit {b a tree}, and [it=?~বাস, না গাছ? দুটিই ভাঙতে পারে।] was badly damaged.", fix: "The bus hit a tree, and the bus was badly damaged." },
  { text: "{a Lipi} and {b Tuli} are {c sisters}. [They=c~They দুজনকে একসাথে বোঝায়: sisters।] share one {d room}, but [it=d~it singular, জিনিস: room।] is large." },
  { text: "{a The teacher} praised {b Sohel} because [he=b~প্রশংসা যে পায়, সে-ই ভালো করেছে।] had written well." },
];

export type LinkWord = { text: string; noun?: string; to?: string; why?: string };
export function wordsOfLink(s: Source): LinkWord[] {
  const out: LinkWord[] = [];
  for (const m of s.text.matchAll(/\{([a-z]) ([^}]+)\}|\[([^=\]]+)=([a-z?])~([^\]]+)\]|([^{[]+)/g)) {
    if (m[1]) out.push({ text: m[2], noun: m[1] });
    else if (m[3]) out.push({ text: m[3], to: m[4], why: m[5] });
    else out.push({ text: m[6] });
  }
  return out;
}
