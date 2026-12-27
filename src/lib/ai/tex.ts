/*
 * Formulas inside a JSON reply (pure). Models often forget to double the backslash of a LaTeX
 * command: "\frac" then reads as a form feed and "rac", "\sqrt" breaks the whole reply. The
 * commands are put back before the reply is parsed; a real "\n" or "\t" stays what it is.
 */

/** Commands that begin like a JSON escape (\b \f \n \r \t \u). Short ones that are likelier a new line are left out. */
const COMMANDS = new Set(
  (
    "bar beta because begin beth between big Big bigg bigl bigr bigcap bigcup binom bmod bm boldsymbol bot bowtie box boxed bullet " +
    "flat forall frac frown " +
    "nabla natural nearrow neg neq newline nleq ngeq nmid nolimits nonumber not notin nparallel nsim nsubseteq nwarrow " +
    "rangle rbrace rceil rfloor rho right rightarrow rightharpoonup rightleftharpoons rm root rvert " +
    "tan tanh tau tbinom text textbf textit textrm tfrac therefore theta tilde times to top triangle triangleq " +
    "underbrace underline underset uparrow updownarrow uplus upsilon"
  ).split(" "),
);

export function mendTex(reply: string): string {
  if (!reply.includes("\\")) return reply;
  return reply.replace(/\\(?:\\|([a-zA-Z]+)|([\s\S])|$)/g, (m, word: string | undefined, sign: string | undefined) => {
    if (word === undefined) return sign === undefined || /["/]/.test(sign) ? m : `\\${m}`;
    if (COMMANDS.has(word)) return `\\${m}`;
    if (word[0] === "u") return m;
    return /^[bfnrt]/.test(word) ? m : `\\${m}`;
  });
}
