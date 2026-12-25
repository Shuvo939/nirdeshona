import type { ComponentType } from "react";

import { CloudModels, NetDevices, Topologies } from "./net";
import { OpticalFiber, SyncAsync, TransmissionModes, WirelessRange } from "./comms";
import { CompileFlow, HtmlTree, TableRelation } from "./code";
import { HalfAdder, MemoryUnits, PositionalValue } from "./digital";

/** Every drawn diagram a lesson can place with { t: "figure", fig: "<id>" }. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const FIGURES: Record<string, ComponentType<any>> = {
  "transmission-modes": TransmissionModes,
  "sync-async": SyncAsync,
  "optical-fiber": OpticalFiber,
  "wireless-range": WirelessRange,
  topologies: Topologies,
  "net-devices": NetDevices,
  "cloud-models": CloudModels,
  positional: PositionalValue,
  "memory-units": MemoryUnits,
  "half-adder": HalfAdder,
  "html-tree": HtmlTree,
  "compile-flow": CompileFlow,
  "table-relation": TableRelation,
};

export { FIGURE_IDS } from "./ids";

export function Figure({ id, caption, props }: { id: string; caption?: string; props?: Record<string, unknown> }) {
  const F = FIGURES[id];
  if (!F) return null;
  return (
    <div className="flex flex-col gap-1.5">
      <F {...props} />
      {caption && <p className="px-1 text-sm text-muted-foreground">{caption}</p>}
    </div>
  );
}
