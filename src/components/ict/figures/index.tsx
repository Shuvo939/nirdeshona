import { DataChart } from "@/components/eng1/data-chart";
import { ArticleDots, SoundRow } from "@/components/eng2/article-figures";
import { DegreeBars, VoiceSwap } from "@/components/eng2/change-figures";
import { ChoiceScale, LetSteps, LookInside } from "@/components/eng2/phrase-figures";
import { NestedTime, PathArrows, PlaceBoxes, WordFan } from "@/components/eng2/preposition-figures";
import { WordBlocks, WordPair } from "@/components/eng2/vocab-figures";
import { RoadSigns } from "@/components/eng2/connector-figures";
import { ModSlots } from "@/components/eng2/modifier-figures";
import { RefArcs } from "@/components/eng2/pronoun-figures";
import { FormLadder, PageSheet, SentenceParts, TenseLine } from "@/components/eng2/figures";
import type { ComponentType } from "react";

import { CommThenNow, ELearning, EcommerceFlow, ExpertSystem, GvElements, IctComponents, OutsourceFreelance, RobotParts, SmartHome } from "./ch1a";
import { BiometricTypes, CryoProbe, DigitalDivide, DnaProtein, HackerHats, MalwareTypes, RecombinantDna, SatelliteTypes, VrDevices } from "./ch1b";
import { CultureExchange, DefenceNetwork, EOffice, EthicsRules, IctEconomy, IotArch, IotUses, MlLoop, NanoApproach, NewsFlow, ResearchNetwork, Streaming } from "./ch1c";
import { AnalogDigital, BandwidthPipes, CastTypes, CoaxLayers, CommSystem, DataPacket, FiberModes, MediaTree, MicrowaveLinks, Piconet, SerialParallel, Spectrum, TwistedPairFig, WifiHotspot, WimaxTower } from "./ch2a";
import { CloudUse, HubSwitch, HybridTopology, NetScale, NetShare, RouterPath } from "./ch2b";
import { BaseCounter, BcdBinary, BinarySwitch, BitGroups, ComplementSteps, FractionLadder, NumberHistory, SignedWheel, SignMagnitude } from "./ch3a";
import { AbsorbSwitch, AidVenn, CodePath, CounterFig, CounterWave, CpuRegisters, DemorganVenn, DualitySwap, EncoderKeys, FlipFlop, GateTree, GateWave, RegisterFig, RippleAdder, SevenSegment, SopBuilder, StairSwitch, SwitchGate, VoltLevels } from "./ch3b";
import { ColorMixer, DomainTree, FrameSplit, ImgRatio, ListMaker, Nesting, PageJourney, PageLayout, PathMap, SpanMaker, StaticDynamic, StructureMap, TableGrid, TapParts, UploadFlow } from "./ch4";
import { ArrayCells, CallStack, ExprTree, FlowLarger, FlowSymbols, FormatLab, FunctionCall, IfPath, LangLadder, LoopCycle, LoopStepper, MatrixCells, MemoryCells, OopObject, OpTry, StarGrid, StringCells, SwitchFall, ThreeStructures, TranslatorRace, TypeBox } from "./ch5";
import { CipherTable, CorpHub, CrosstabFlip, DbmsMiddle, ErDiagram, GroupPiles, IndexFinder, JoinMatch, JunctionTable, KeyFinder, KeyPair, LikeTry, QuerySteps, RelationKinds, RoleAccess, TableParts, TypePicker, WhereTry } from "./ch6";
import { LogicCircuit } from "./circuit";
import { HtmlView } from "./html-view";
import { CellNetwork, CloudModels, P2pCs, Topologies } from "./net";
import { NetDevices } from "./net-devices";
import { OpticalFiber, SyncAsync, TransmissionModes, WirelessRange } from "./comms";
import { HtmlTree } from "./code";
import { HalfAdder, MemoryUnits, PositionalValue } from "./digital";
import { AsciiBits, BinaryAdd, DivisionLadder, GateSymbols } from "./logic";
import { BoxModel, DnsFlow, TableSpan } from "./web";
import { BiometricFlow, DataInfo, GlobalVillage, IpBits, NanoScale, PhishingUrl, Telemedicine, VrLoop } from "./world";

/** Every drawn diagram a lesson can place with { t: "figure", fig: "<id>" }. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const FIGURES: Record<string, ComponentType<any>> = {
  "html-view": HtmlView,
  "page-journey": PageJourney,
  "tap-parts": TapParts,
  "domain-tree": DomainTree,
  "static-dynamic": StaticDynamic,
  "structure-map": StructureMap,
  "nesting": Nesting,
  "color-mixer": ColorMixer,
  "path-map": PathMap,
  "img-ratio": ImgRatio,
  "list-maker": ListMaker,
  "table-grid": TableGrid,
  "span-maker": SpanMaker,
  "page-layout": PageLayout,
  "frame-split": FrameSplit,
  "upload-flow": UploadFlow,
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
  "global-village": GlobalVillage,
  "data-info": DataInfo,
  telemedicine: Telemedicine,
  "nano-scale": NanoScale,
  "vr-loop": VrLoop,
  biometric: BiometricFlow,
  phishing: PhishingUrl,
  "ip-bits": IpBits,
  gates: GateSymbols,
  "binary-add": BinaryAdd,
  "division-ladder": DivisionLadder,
  ascii: AsciiBits,
  "box-model": BoxModel,
  "table-span": TableSpan,
  dns: DnsFlow,
  "flow-larger": FlowLarger,
  "memory-cells": MemoryCells,
  "loop-cycle": LoopCycle,
  "array-cells": ArrayCells,
  "function-call": FunctionCall,
  "expr-tree": ExprTree,
  "ict-components": IctComponents,
  "gv-elements": GvElements,
  "comm-then-now": CommThenNow,
  "outsource-freelance": OutsourceFreelance,
  "e-learning": ELearning,
  "smart-home": SmartHome,
  "ecommerce-flow": EcommerceFlow,
  "expert-system": ExpertSystem,
  "robot-parts": RobotParts,
  "vr-devices": VrDevices,
  "cryo-probe": CryoProbe,
  "satellite-types": SatelliteTypes,
  "biometric-types": BiometricTypes,
  "dna-protein": DnaProtein,
  "recombinant-dna": RecombinantDna,
  "hacker-hats": HackerHats,
  "malware-types": MalwareTypes,
  "digital-divide": DigitalDivide,
  "iot-arch": IotArch,
  "iot-uses": IotUses,
  "research-network": ResearchNetwork,
  "e-office": EOffice,
  "news-flow": NewsFlow,
  "streaming": Streaming,
  "culture-exchange": CultureExchange,
  "defence-network": DefenceNetwork,
  "nano-approach": NanoApproach,
  "ml-loop": MlLoop,
  "ict-economy": IctEconomy,
  "ethics-rules": EthicsRules,
  "comm-system": CommSystem,
  "analog-digital": AnalogDigital,
  "data-packet": DataPacket,
  "bandwidth-pipes": BandwidthPipes,
  "serial-parallel": SerialParallel,
  "cast-types": CastTypes,
  "media-tree": MediaTree,
  "twisted-pair": TwistedPairFig,
  "coax-layers": CoaxLayers,
  "fiber-modes": FiberModes,
  "spectrum": Spectrum,
  "microwave-links": MicrowaveLinks,
  "piconet": Piconet,
  "wifi-hotspot": WifiHotspot,
  "wimax-tower": WimaxTower,
  "net-share": NetShare,
  "net-scale": NetScale,
  "hub-switch": HubSwitch,
  "router-path": RouterPath,
  "hybrid-topology": HybridTopology,
  "cloud-use": CloudUse,
  "number-history": NumberHistory,
  "binary-switch": BinarySwitch,
  "base-counter": BaseCounter,
  "fraction-ladder": FractionLadder,
  "bit-groups": BitGroups,
  "sign-magnitude": SignMagnitude,
  "complement-steps": ComplementSteps,
  "signed-wheel": SignedWheel,
  "bcd-binary": BcdBinary,
  "logic-circuit": LogicCircuit,
  "volt-levels": VoltLevels,
  "switch-gate": SwitchGate,
  "gate-wave": GateWave,
  "gate-tree": GateTree,
  "demorgan-venn": DemorganVenn,
  "duality": DualitySwap,
  "sop-builder": SopBuilder,
  "stair-switch": StairSwitch,
  "absorb-switch": AbsorbSwitch,
  "aid-venn": AidVenn,
  "encoder-keys": EncoderKeys,
  "seven-segment": SevenSegment,
  "ripple-adder": RippleAdder,
  "flip-flop": FlipFlop,
  "register": RegisterFig,
  "counter": CounterFig,
  "counter-wave": CounterWave,
  "cpu-registers": CpuRegisters,
  "code-path": CodePath,
  "lang-ladder": LangLadder,
  "translator-race": TranslatorRace,
  "flow-symbols": FlowSymbols,
  "three-structures": ThreeStructures,
  "oop-object": OopObject,
  "type-box": TypeBox,
  "format-lab": FormatLab,
  "op-try": OpTry,
  "if-path": IfPath,
  "switch-fall": SwitchFall,
  "loop-stepper": LoopStepper,
  "star-grid": StarGrid,
  "matrix-cells": MatrixCells,
  "string-cells": StringCells,
  "call-stack": CallStack,
  "table-parts": TableParts,
  "dbms-middle": DbmsMiddle,
  "type-picker": TypePicker,
  "key-finder": KeyFinder,
  "relation-kinds": RelationKinds,
  "junction-table": JunctionTable,
  "er-diagram": ErDiagram,
  "query-steps": QuerySteps,
  "where-try": WhereTry,
  "like-try": LikeTry,
  "group-piles": GroupPiles,
  "join-match": JoinMatch,
  "index-finder": IndexFinder,
  "role-access": RoleAccess,
  "cipher-table": CipherTable,
  "key-pair": KeyPair,
  "corp-hub": CorpHub,
  "crosstab-flip": CrosstabFlip,
  "data-chart": DataChart,
  "tense-line": TenseLine,
  "sentence-parts": SentenceParts,
  "form-ladder": FormLadder,
  "page-sheet": PageSheet,
  "article-dots": ArticleDots,
  "sound-row": SoundRow,
  "nested-time": NestedTime,
  "place-boxes": PlaceBoxes,
  "path-arrows": PathArrows,
  "word-fan": WordFan,
  "choice-scale": ChoiceScale,
  "let-steps": LetSteps,
  "look-inside": LookInside,
  "voice-swap": VoiceSwap,
  "degree-bars": DegreeBars,
  "ref-arcs": RefArcs,
  "mod-slots": ModSlots,
  "road-signs": RoadSigns,
  "word-pair": WordPair,
  "word-blocks": WordBlocks,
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
