/*
 * Flowcharts for the flowchart lab: boxes and arrows, plus a tiny interpreter that walks the boxes
 * with the student's input values, so each step shows where we are and what the variables hold.
 */
export type FBox = { id: string; kind: "start" | "end" | "io" | "process" | "decision"; text: string; x: number; y: number; next?: string; yes?: string; no?: string };
export type Flow = { label: string; inputs: { name: string; value: number }[]; boxes: FBox[]; run: (v: Record<string, number>) => { box: string; vars: Record<string, number>; out?: string }[] };

const step = (box: string, vars: Record<string, number>, out?: string) => ({ box, vars: { ...vars }, out });

export const FLOWS: Record<string, Flow> = {
  largest3: {
    label: "তিনটি সংখ্যার বড়টি",
    inputs: [
      { name: "A", value: 12 },
      { name: "B", value: 30 },
      { name: "C", value: 7 },
    ],
    boxes: [
      { id: "s", kind: "start", text: "শুরু", x: 160, y: 20, next: "in" },
      { id: "in", kind: "io", text: "A, B, C ইনপুট", x: 160, y: 80, next: "d1" },
      { id: "d1", kind: "decision", text: "A > B ?", x: 160, y: 150, yes: "d2", no: "d3" },
      { id: "d2", kind: "decision", text: "A > C ?", x: 60, y: 230, yes: "oa", no: "oc" },
      { id: "d3", kind: "decision", text: "B > C ?", x: 260, y: 230, yes: "ob", no: "oc" },
      { id: "oa", kind: "io", text: "বড় = A", x: 20, y: 320, next: "e" },
      { id: "oc", kind: "io", text: "বড় = C", x: 160, y: 320, next: "e" },
      { id: "ob", kind: "io", text: "বড় = B", x: 300, y: 320, next: "e" },
      { id: "e", kind: "end", text: "শেষ", x: 160, y: 400 },
    ],
    run: (v) => {
      const out = [step("s", v), step("in", v), step("d1", v)];
      if (v.A > v.B) {
        out.push(step("d2", v));
        out.push(v.A > v.C ? step("oa", v, `বড় = ${v.A}`) : step("oc", v, `বড় = ${v.C}`));
      } else {
        out.push(step("d3", v));
        out.push(v.B > v.C ? step("ob", v, `বড় = ${v.B}`) : step("oc", v, `বড় = ${v.C}`));
      }
      out.push(step("e", v));
      return out;
    },
  },
  "sum-n": {
    label: "১ থেকে n পর্যন্ত যোগ",
    inputs: [{ name: "n", value: 4 }],
    boxes: [
      { id: "s", kind: "start", text: "শুরু", x: 160, y: 20, next: "in" },
      { id: "in", kind: "io", text: "n ইনপুট", x: 160, y: 80, next: "init" },
      { id: "init", kind: "process", text: "sum = 0, i = 1", x: 160, y: 145, next: "d" },
      { id: "d", kind: "decision", text: "i ≤ n ?", x: 160, y: 215, yes: "add", no: "out" },
      { id: "add", kind: "process", text: "sum = sum + i, i = i + 1", x: 300, y: 290, next: "d" },
      { id: "out", kind: "io", text: "sum দেখাও", x: 60, y: 290, next: "e" },
      { id: "e", kind: "end", text: "শেষ", x: 60, y: 370 },
    ],
    run: (v) => {
      const n = Math.max(0, Math.min(12, Math.floor(v.n)));
      const vars: Record<string, number> = { n };
      const out = [step("s", vars), step("in", vars)];
      vars.sum = 0;
      vars.i = 1;
      out.push(step("init", vars));
      for (;;) {
        out.push(step("d", vars));
        if (!(vars.i <= n)) break;
        vars.sum += vars.i;
        vars.i += 1;
        out.push(step("add", vars));
      }
      out.push(step("out", vars, `sum = ${vars.sum}`));
      out.push(step("e", vars));
      return out;
    },
  },
  "even-odd": {
    label: "জোড় না বিজোড়",
    inputs: [{ name: "n", value: 7 }],
    boxes: [
      { id: "s", kind: "start", text: "শুরু", x: 160, y: 20, next: "in" },
      { id: "in", kind: "io", text: "n ইনপুট", x: 160, y: 80, next: "r" },
      { id: "r", kind: "process", text: "r = n mod 2", x: 160, y: 145, next: "d" },
      { id: "d", kind: "decision", text: "r = 0 ?", x: 160, y: 215, yes: "ev", no: "od" },
      { id: "ev", kind: "io", text: "জোড়", x: 60, y: 300, next: "e" },
      { id: "od", kind: "io", text: "বিজোড়", x: 260, y: 300, next: "e" },
      { id: "e", kind: "end", text: "শেষ", x: 160, y: 380 },
    ],
    run: (v) => {
      const vars: Record<string, number> = { n: Math.floor(v.n) };
      const out = [step("s", vars), step("in", vars)];
      vars.r = ((vars.n % 2) + 2) % 2;
      out.push(step("r", vars), step("d", vars));
      out.push(vars.r === 0 ? step("ev", vars, `${vars.n} জোড়`) : step("od", vars, `${vars.n} বিজোড়`));
      out.push(step("e", vars));
      return out;
    },
  },
};
