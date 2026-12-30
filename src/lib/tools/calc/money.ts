/* Loans, savings and buying and selling. Pure; every formula is checked in calc.test.ts. */

/** The same amount every month on what is still owed (how banks count an EMI). */
export function emiOf(principal: number, yearly: number, months: number): number {
  const i = yearly / 1200;
  if (months <= 0) return 0;
  if (i === 0) return principal / months;
  return (principal * i) / (1 - (1 + i) ** -months);
}

export type LoanRow = { month: number; pay: number; interest: number; principal: number; left: number };
/** Month by month; `extra` is paid on top each month and ends the loan sooner. */
export function loanPlan(principal: number, yearly: number, months: number, extra = 0): { emi: number; rows: LoanRow[]; interest: number; total: number } {
  const i = yearly / 1200;
  const emi = emiOf(principal, yearly, months);
  const rows: LoanRow[] = [];
  let left = principal;
  let interest = 0;
  for (let m = 1; m <= months && left > 0.005; m++) {
    const int = left * i;
    const pay = m === months ? left + int : Math.min(emi + extra, left + int);
    left = Math.max(0, left + int - pay);
    interest += int;
    rows.push({ month: m, pay, interest: int, principal: pay - int, left });
  }
  return { emi, rows, interest, total: principal + interest };
}

/** A "flat" rate is counted on the whole loan to the end: what it really is, as the yearly rate banks give. */
export function flatLoan(principal: number, flat: number, months: number): { emi: number; interest: number; total: number; real: number } {
  const interest = (principal * flat * months) / 1200;
  const emi = (principal + interest) / months;
  let [lo, hi] = [0, 400];
  for (let k = 0; k < 80; k++) {
    const mid = (lo + hi) / 2;
    if (emiOf(principal, mid, months) < emi) lo = mid;
    else hi = mid;
  }
  return { emi, interest, total: principal + interest, real: (lo + hi) / 2 };
}

/** The same amount put in at the start of each month (DPS), interest added monthly. */
export function dps(monthly: number, yearly: number, months: number): { put: number; interest: number; total: number } {
  const i = yearly / 1200;
  const total = i ? (monthly * ((1 + i) ** months - 1) * (1 + i)) / i : monthly * months;
  const put = monthly * months;
  return { put, interest: total - put, total };
}

/** One amount kept (FDR). `times`: how often a year the interest is added; 0 = never (simple interest). */
export function fixed(amount: number, yearly: number, months: number, times: 0 | 1 | 2 | 4 | 12): { put: number; interest: number; total: number } {
  const y = months / 12;
  const total = times ? amount * (1 + yearly / 100 / times) ** (times * y) : amount * (1 + (yearly * y) / 100);
  return { put: amount, interest: total - amount, total };
}

export type Trade = { buy: number; other: number; qty: number };
/** Per piece `buy` and `sell`; `other` is spent on the whole lot (transport, packing). */
export function tradeOf({ buy, other, qty }: Trade, sell: number) {
  const cost = buy * qty + other;
  const profit = sell * qty - cost;
  return { cost, income: sell * qty, profit, percent: cost ? (profit / cost) * 100 : null, margin: sell ? (profit / (sell * qty)) * 100 : null, each: qty ? cost / qty : 0 };
}
/** The price of one for a wanted profit (percent of the cost). */
export const priceFor = ({ buy, other, qty }: Trade, percent: number) => ((buy * qty + other) * (1 + percent / 100)) / qty;
/** What it was bought for, from the selling price and the profit made on it. */
export const costFrom = (sell: number, percent: number) => sell / (1 + percent / 100);
