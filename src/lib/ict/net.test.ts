import { describe, expect, it } from "vitest";

import { build, linksNeeded, reachablePairs, sameNetwork, subnet, transferSeconds } from "./net";

describe("net", () => {
  it("works out subnets", () => {
    const s = subnet("192.168.1.130", 26)!;
    expect([s.network, s.broadcast, s.mask, s.first, s.last, s.hosts, s.cls, s.private]).toEqual(["192.168.1.128", "192.168.1.191", "255.255.255.192", "192.168.1.129", "192.168.1.190", 62, "C", true]);
    expect(subnet("10.0.0.1", 8)!.hosts).toBe(16777214);
    expect(subnet("300.1.1.1", 24)).toBeNull();
    expect(sameNetwork("192.168.1.10", "192.168.1.200", 24)).toBe(true);
    expect(sameNetwork("192.168.1.10", "192.168.2.10", 24)).toBe(false);
  });
  it("models topology failures", () => {
    const star = build("star", 4);
    expect(reachablePairs(star).ok).toBe(6);
    expect(reachablePairs(star, { nodes: ["SW"] }).ok).toBe(0);
    expect(reachablePairs(star, { nodes: ["PC1"] }).ok).toBe(3);
    const mesh = build("mesh", 5);
    expect(mesh.links.length).toBe(linksNeeded("mesh", 5));
    expect(reachablePairs(mesh, { links: [0] }).ok).toBe(10);
    const ring = build("ring", 4);
    expect(reachablePairs(ring, { links: [0] }).ok).toBe(6);
    expect(reachablePairs(ring, { links: [0] }, true).ok).toBeLessThan(12);
    const bus = build("bus", 4);
    expect(reachablePairs(bus, { nodes: ["B2"] }).ok).toBe(0);
    expect(reachablePairs(bus, { nodes: ["PC2"] }).ok).toBe(3);
    expect(transferSeconds(1_000_000, 8_000_000)).toBe(1);
  });
});
