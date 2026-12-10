import { describe, expect, it } from "vitest";

import { inSlot, seatsLeft, slotProblem, slotState } from "./slot-rules";

const at = (h: number) => new Date(Date.UTC(2026, 11, 20, h));
const slot = { id: "s", startsAt: at(10), endsAt: at(11), capacity: 2, booked: 1 };

describe("exam slots", () => {
  it("states over time and seats", () => {
    expect(slotState(slot, at(9))).toBe("open");
    expect(slotState({ ...slot, booked: 2 }, at(9))).toBe("full");
    expect(slotState(slot, at(10))).toBe("running");
    expect(slotState(slot, at(11))).toBe("over");
    expect(slotState({ ...slot, capacity: null, booked: 999 }, at(9))).toBe("open");
    expect(seatsLeft(slot)).toBe(1);
    expect(seatsLeft({ ...slot, capacity: null })).toBeNull();
  });
  it("start only inside the booked slot", () => {
    expect(inSlot(slot, at(9))).toBe("wait");
    expect(inSlot(slot, new Date(at(10).getTime() + 1))).toBe("now");
    expect(inSlot(slot, at(11))).toBe("missed");
  });
  it("checks admin input", () => {
    const exam = { startsAt: at(8), endsAt: at(14) };
    expect(slotProblem({ startsAt: at(10), endsAt: at(11), capacity: 50 }, exam)).toBeNull();
    expect(slotProblem({ startsAt: at(11), endsAt: at(10), capacity: 50 }, exam)).toMatch(/end after/);
    expect(slotProblem({ startsAt: at(7), endsAt: at(9), capacity: null }, exam)).toMatch(/inside/);
    expect(slotProblem({ startsAt: at(10), endsAt: at(11), capacity: 0 }, exam)).toMatch(/Capacity/);
    expect(slotProblem({ startsAt: at(10), endsAt: at(11), capacity: 5 }, { startsAt: null, endsAt: null })).toMatch(/first/);
  });
});
