import type { ComponentType } from "react";

import { CellNetwork, CloudModels, NetDevices, P2pCs, Topologies } from "./net";
import { OpticalFiber, SyncAsync, TransmissionModes, WirelessRange } from "./comms";
import { CompileFlow, HtmlTree, TableRelation } from "./code";
import { HalfAdder, MemoryUnits, PositionalValue } from "./digital";
import { IndexPointer, QueryFilter, TableAnatomy } from "./data";
import { AsciiBits, BinaryAdd, BoolVenn, DivisionLadder, GateSymbols } from "./logic";
import { ArrayCells, ExprTree, FlowLarger, FunctionCall, LoopCycle, MemoryCells } from "./prog";
import { BoxModel, DnsFlow, SiteStructures, TableSpan } from "./web";
import { BiometricFlow, DataInfo, GlobalVillage, IpBits, NanoScale, PhishingUrl, Telemedicine, VrLoop } from "./world";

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
  "cell-network": CellNetwork,
  "p2p-cs": P2pCs,
  positional: PositionalValue,
  "memory-units": MemoryUnits,
  "half-adder": HalfAdder,
  "html-tree": HtmlTree,
  "compile-flow": CompileFlow,
  "table-relation": TableRelation,
  "global-village": GlobalVillage,
  "data-info": DataInfo,
  telemedicine: Telemedicine,
  "nano-scale": NanoScale,
  "vr-loop": VrLoop,
  biometric: BiometricFlow,
  phishing: PhishingUrl,
  "ip-bits": IpBits,
  venn: BoolVenn,
  gates: GateSymbols,
  "binary-add": BinaryAdd,
  "division-ladder": DivisionLadder,
  ascii: AsciiBits,
  "site-structures": SiteStructures,
  "box-model": BoxModel,
  "table-span": TableSpan,
  dns: DnsFlow,
  "flow-larger": FlowLarger,
  "memory-cells": MemoryCells,
  "loop-cycle": LoopCycle,
  "array-cells": ArrayCells,
  "function-call": FunctionCall,
  "expr-tree": ExprTree,
  "table-anatomy": TableAnatomy,
  "index-pointer": IndexPointer,
  "query-filter": QueryFilter,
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
