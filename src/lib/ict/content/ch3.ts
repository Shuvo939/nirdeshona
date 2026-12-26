import type { Chapter } from "../types";
import { binaryAddSub, binOctHex, fromDecimal, numberHistory, numberKinds, numberSystem, signedNumbers, toDecimal, twosComplement } from "./ch3/a-number";
import { boardCq3 } from "./bank/board-cq/ch3";
import { short3 } from "./bank/ch3";
import { cq3 } from "./bank/cq/ch3";
import { asciiUnicode, bcdCode } from "./ch3/b-codes";
import { booleanAlgebra, booleanSimplify, booleanTheorems, deMorgan, truthTables } from "./ch3/c-boolean";
import { basicGates, logicCircuits, universalGates, xorXnor } from "./ch3/d-gates";
import { counter, decoder, encoder, flipFlop, fullAdder, halfAdder, register } from "./ch3/e-devices";
import { digitalProblems, octalHexArithmetic } from "./ch3/f-exam";

export const ch3: Chapter = {
  n: 3,
  slug: "number-system-digital-device",
  title: "সংখ্যা পদ্ধতি ও ডিজিটাল ডিভাইস",
  en: "Number Systems & Digital Devices",
  blurb: "বাইনারি থেকে হেক্সাডেসিমাল, পূরক, কোড, বুলিয়ান অ্যালজেবরা, লজিক গেট আর ডিজিটাল সার্কিট — নিজের হাতে রূপান্তর আর সার্কিট বানিয়ে।",
  intro:
    "কম্পিউটার সব তথ্য রাখে কেবল দুটি অবস্থায় — চালু (১) আর বন্ধ (০)। এই অধ্যায়ে দেখব কীভাবে সংখ্যা, অক্ষর আর সিদ্ধান্ত এই দুই অঙ্কে লেখা হয়, আর কীভাবে লজিক গেট জুড়ে যোগ করা, তুলনা করা বা তথ্য মনে রাখার যন্ত্র বানানো যায়। বোর্ড পরীক্ষায় এই অধ্যায় থেকে সৃজনশীল আর বহুনির্বাচনী দুই রকম প্রশ্নই নিয়মিত আসে।",
  objectives: [
    "বিভিন্ন সংখ্যা পদ্ধতির ভিত্তি ও স্থানীয় মান ব্যাখ্যা করতে পারবে",
    "এক সংখ্যা পদ্ধতি থেকে অন্যটিতে ধাপে ধাপে রূপান্তর করতে পারবে",
    "বাইনারি যোগ ও ২-এর পরিপূরক পদ্ধতিতে বিয়োগ করতে পারবে",
    "BCD, ASCII ও Unicode কোডের পার্থক্য বলতে পারবে",
    "বুলিয়ান উপপাদ্য ও ডি মরগানের সূত্র প্রয়োগ করে রাশি সরল করতে পারবে",
    "লজিক গেট দিয়ে সার্কিট বানিয়ে সত্যক সারণি তৈরি করতে পারবে",
    "হাফ অ্যাডার, ফুল অ্যাডার, এনকোডার, ডিকোডার, রেজিস্টার ও কাউন্টারের কাজ বুঝতে পারবে",
  ],
  labs: ["number", "arith", "encoding", "boolean", "gates", "circuit"],
  lessons: [
    numberHistory,
    numberSystem,
    numberKinds,
    toDecimal,
    fromDecimal,
    binOctHex,
    binaryAddSub,
    octalHexArithmetic,
    signedNumbers,
    twosComplement,
    bcdCode,
    asciiUnicode,
    booleanAlgebra,
    booleanTheorems,
    truthTables,
    deMorgan,
    booleanSimplify,
    basicGates,
    universalGates,
    xorXnor,
    logicCircuits,
    encoder,
    decoder,
    halfAdder,
    fullAdder,
    flipFlop,
    register,
    counter,
    digitalProblems,
  ],
  cq: [...boardCq3, ...cq3],
  short: short3,
};
