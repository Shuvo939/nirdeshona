/* Short texts for the rearranging lab, our own; not the practice sets, so nothing of those is given away. Safe for the browser. Written in the right order. */
export type OrderText = { name: string; lines: { t: string; clue: string; from?: string }[]; /** The order they are printed in. */ print: number[] };

export const ORDER_TEXTS: OrderText[] = [
  {
    name: "নাম ও pronoun",
    print: [3, 0, 4, 2, 1],
    lines: [
      { t: "Sumi found a wounded kite on the roof.", clue: "Sumi" },
      { t: "She carried it to her room and washed its wing.", clue: "it", from: "a wounded kite" },
      { t: "Her brother brought a box to keep the bird in.", clue: "the bird", from: "it" },
      { t: "For ten days they fed it small fish.", clue: "they", from: "Her brother" },
      { t: "On the eleventh morning the box was empty.", clue: "the eleventh morning", from: "ten days" },
    ],
  },
  {
    name: "Connector",
    print: [2, 4, 1, 0, 3],
    lines: [
      { t: "A cycle is a cheap means of transport.", clue: "A cycle is" },
      { t: "Besides, it keeps the rider fit.", clue: "Besides", from: "cheap" },
      { t: "However, our busy roads are not safe for it.", clue: "However", from: "keeps the rider fit" },
      { t: "Every month many riders are hurt for this reason.", clue: "this reason", from: "not safe" },
      { t: "So the city should build separate lanes.", clue: "So", from: "are hurt" },
    ],
  },
  {
    name: "সময় ও ঘটনা",
    print: [4, 2, 0, 3, 1],
    lines: [
      { t: "A small boy dropped his only coin into a drain.", clue: "A small boy" },
      { t: "He knelt down and tried to reach it with a stick.", clue: "it", from: "his only coin" },
      { t: "After an hour the stick broke.", clue: "the stick", from: "a stick" },
      { t: "Just then a sweeper came by and lifted the cover.", clue: "Just then", from: "broke" },
      { t: "The boy got back his coin and shared his nuts with the man.", clue: "the man", from: "a sweeper" },
    ],
  },
  {
    name: "কথোপকথন",
    print: [1, 3, 0, 4, 2],
    lines: [
      { t: "A customer picked up an old clock in a shop.", clue: "A customer" },
      { t: "\"How much is it?\" she asked the shopkeeper.", clue: "it", from: "an old clock" },
      { t: "\"Two hundred taka, but it does not work,\" he answered.", clue: "answered", from: "asked" },
      { t: "\"I know,\" she said, \"my father sold it to you last year.\"", clue: "I know", from: "does not work" },
      { t: "Hearing this, the man gave her the clock for nothing.", clue: "Hearing this", from: "my father sold it" },
    ],
  },
];
