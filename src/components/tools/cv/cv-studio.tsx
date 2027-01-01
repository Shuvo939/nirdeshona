"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";

import { useAccount } from "@/components/account/account-provider";
import { toast } from "@/components/community/toast";
import { Check, ChevronDown, CircleAlert, CloudOff, CloudUpload, FileDown, FileText, FileUp, FolderOpen, History, Lightbulb, Loader2, Maximize2, Minimize2, Redo2, Sparkles, Undo2, Wand2, ZoomIn, ZoomOut } from "@/components/icons";
import { PdfDocument } from "@/components/pdf/pdf";
import { confirmNow } from "@/components/ui/confirm";
import { Overlay } from "@/components/ui/sheet";
import { takeFiles, takeOver } from "@/lib/browser/draft";
import { useHistory } from "@/lib/browser/history";
import { lockScroll } from "@/lib/browser/scroll-lock";
import { saveFile } from "@/lib/browser/zip";
import type { Locale } from "@/lib/i18n/config";
import type { CvText } from "@/lib/i18n/cv-studio";
import { advice } from "@/lib/tools/cv/advice";
import { factsOf } from "@/lib/tools/cv/ai";
import { fileName, isBlank, MAX, newDoc, newSection, uid, type Doc, type DocKind, type Lang } from "@/lib/tools/cv/model";
import { magic } from "@/lib/tools/cv/magic";
import { templateOf } from "@/lib/tools/cv/templates";
import { readCv } from "@/lib/tools/cv/import";
import { withSkill } from "@/lib/tools/cv/match";
import { TIGHTER } from "@/lib/tools/cv/pages";
import { pageCss, sheetOf } from "@/lib/tools/cv/paper";
import { accountShelfKey, dropDoc, keepDoc, mergeCloud, nextTitle, openDoc, putDoc, readShelf, SHELF_KEY, writeShelf, type Shelf } from "@/lib/tools/cv/store";
import { sample } from "@/lib/tools/cv/words";
import { taskPath } from "@/lib/tools/studios";
import { cn } from "@/lib/utils";

import { AiHelp, AskProvider, type Ask } from "./ai-help";
import { BringSheet, Brought, MatchButton, MatchSheet, type Read } from "./bring";
import { DesignPanel, DesignTabs, type DesignPart } from "./design";
import { docName, FilesSheet, KIND_ICON, versionName } from "./files";
import { DeskSide, useDesk } from "../base/desk";
import { MakeBar, PaperLang, SaveRow } from "../base/make-bar";
import { PartTools } from "./part-tools";
import { keepOriginal, PhotoEditor } from "./photo-editor";
import { SignEditor } from "./sign-editor";
import { scopeOf } from "./style-panel";
import { fill, iconBtn, softBtn } from "../base/parts";
import { Fit, usePages } from "./sheet";
import { photoUrl, WritePanel } from "./write";

const PATH = { cv: taskPath("cv/make"), biodata: taskPath("cv/biodata"), letter: taskPath("cv/cover-letter") } as const;
const KINDS = ["cv", "biodata", "letter"] as const;
const kindIn = (query: string): DocKind => {
  const k = new URLSearchParams(query).get("kind");
  return k === "biodata" || k === "letter" ? k : "cv";
};
/** A link inside the site to another kind (the menu, a search) comes to this same open page. */
function KindInAddress({ onKind }: { onKind: (k: DocKind) => void }) {
  const kind = kindIn(useSearchParams().toString());
  const tell = useRef(onKind);
  useEffect(() => {
    tell.current = onKind;
  });
  useEffect(() => tell.current(kind), [kind]);
  return null;
}

/** A letter starts with today's date and the usual words round it. */
function fresh(kind: DocKind, lang: Lang, base = newDoc(kind, lang)): Doc {
  if (kind !== "letter") return base;
  const bn = base.lang === "bn";
  const date = new Intl.DateTimeFormat(bn ? "bn-BD" : "en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date());
  return { ...base, letter: { ...base.letter, date, hello: bn ? "জনাব," : "Dear Sir or Madam,", bye: bn ? "বিনীত," : "Yours faithfully," } };
}

const stamped = (d: Doc): Doc => ({ ...d, at: Date.now() });

/** What the server draws, before this device's own work is read: nothing random, so both sides agree. */
function placeholder(kind: DocKind, lang: Lang): Doc {
  const d = newDoc(kind, lang);
  return { ...d, id: "", sections: d.sections.map((s, i) => ({ ...s, id: `s${i}` })) };
}

/**
 * CVs, marriage biodata and cover letters, all on one page: a file knows what it is. Computers: the paper in the
 * middle, writing and design at the right. Phones: one of them at a time, chosen in the bar at the bottom.
 * Every change is kept on this device by itself; the shelf is read again before each writing, so two open tabs
 * do not write over each other's files.
 */
export function CvStudio({ locale, T }: { locale: Locale; T: CvText }) {
  const work = useHistory<Doc>(() => placeholder("cv", locale));
  const doc = work.now;
  const kind = doc.kind;
  const shelf = useRef<Shelf>({ open: {}, docs: [], kept: [] });
  const [docs, setDocs] = useState<Doc[]>([]);
  const [kept, setKept] = useState<string[]>([]);
  /** Has the account the latest of what it keeps? */
  const [sent, setSent] = useState(true);
  const account = useAccount();
  const me = account.user?.id ?? null;
  const known = !!me || account.status === "ready";
  /** Whose shelf is open now: what is waiting is saved for that person, whoever comes next. */
  const owner = useRef<string | null>(null);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState<"" | "saving" | "saved" | "failed">("");
  /** The example is only looked at: the person's own document waits, untouched. */
  const [example, setExample] = useState<Doc | null>(null);
  const [view, setView] = useState<"write" | "design" | "page">("write");
  const [part, setPart] = useState("person");
  const [sheet, setSheet] = useState<"" | "files" | "save" | "bring" | "match">("");
  /** The circular the CV is held against. */
  const [job, setJob] = useState("");
  /** The file just read from an old CV: what to look at is said until it is closed. */
  const [brought, setBrought] = useState<{ id: string; rest: string; seen: boolean } | null>(null);
  const wide = useDesk();
  const [side, setSide] = useState<DesignPart>("templates");
  /** What the design panel is about: the page, its head, its foot or a section. */
  const [scope, setScope] = useState("page");
  /** The section pressed on the page: its little toolbar stands by it. */
  const [picked, setPicked] = useState("");
  const [editor, setEditor] = useState<{ file: File | null } | "sign" | null>(null);
  const [zoom, setZoom] = useState(1);
  const [full, setFull] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const [printing, setPrinting] = useState(false);
  const [busy, setBusy] = useState(false);
  const paper = useRef<HTMLDivElement>(null);

  const num = (n: number) => new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB").format(n);
  const shown = example ?? doc;
  const pages = usePages(shown);
  const blank = isBlank(doc);

  /* ---- keeping */
  const got = (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  };
  /** The shelf as it is on the device this moment: another tab may have changed it. */
  const onDevice = (): Shelf => {
    // What could not be written is only here.
    if (status === "failed" || got(SHELF_KEY) === null) return shelf.current;
    return { ...readShelf(got, owner.current), open: shelf.current.open };
  };
  const write = (to: (s: Shelf) => Shelf) => {
    const next = to(onDevice());
    shelf.current = next;
    setDocs(next.docs);
    setKept(next.kept);
    try {
      for (const [k, v] of Object.entries(writeShelf(next, owner.current))) localStorage.setItem(k, v);
      setStatus("saved");
      return true;
    } catch {
      setStatus("failed");
      return false;
    }
  };
  const keep = (d: Doc) => {
    write((s) => putDoc(s, stamped(d)));
    if (shelf.current.kept.includes(d.id)) sendSoon(d.id);
  };

  /* ---- the account: only what the person chose to keep there, a little after each pause */
  const waiting = useRef(new Set<string>());
  const timer = useRef(0);
  const cloud = (body: object) => fetch("/api/tools/docs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), keepalive: JSON.stringify(body).length < 60_000 });
  const send = async (id: string, again = false) => {
    const d = shelf.current.docs.find((x) => x.id === id);
    if (!d || !owner.current) return true;
    const r = await cloud({ op: "put", again, doc: { ...d, person: { ...d.person, photo: "", sign: "" } } }).catch(() => null);
    if (r?.status === 409) toast(T.cloud.full);
    if (r?.ok) waiting.current.delete(id);
    setSent(waiting.current.size === 0);
    return !!r?.ok;
  };
  const sendAll = () => {
    window.clearTimeout(timer.current);
    waiting.current.forEach((id) => void send(id));
  };
  const sendSoon = (id: string) => {
    waiting.current.add(id);
    setSent(false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(sendAll, 2500);
  };
  const last = useRef<{ doc: Doc; saved: Doc | null }>({ doc, saved: doc });
  /** The file last open of a kind, or a clean one. */
  const blankOr = (k: DocKind) => {
    const d = openDoc(shelf.current, k, locale);
    return shelf.current.docs.includes(d) ? d : fresh(k, locale, d);
  };
  /** Lays a document on the table. */
  const put = (d: Doc) => {
    last.current = { doc: d, saved: d };
    work.open(d);
    setStatus((s) => (s === "failed" ? s : shelf.current.docs.some((x) => x.id === d.id) ? "saved" : ""));
  };
  const flush = () => {
    last.current.doc = work.latest();
    if (last.current.doc === last.current.saved) return;
    last.current.saved = last.current.doc;
    keep(last.current.doc);
  };
  const flushRef = useRef(flush);
  const autosave = useRef(flush);
  useEffect(() => {
    flushRef.current = () => {
      flush();
      sendAll();
    };
    autosave.current = flush;
    last.current.doc = doc;
  });

  const openRef = useRef(work.open);
  const mergeRef = useRef<(c: Parameters<typeof mergeCloud>[1]) => void>(() => {});
  useEffect(() => {
    mergeRef.current = (docs) => {
      flush();
      const was = shelf.current.docs.find((d) => d.id === doc.id);
      const { shelf: next, send: up } = mergeCloud(onDevice(), docs);
      if (next !== shelf.current) write(() => next);
      const now = next.docs.find((d) => d.id === doc.id);
      // The one on the screen was changed or removed on another device, or this device had nothing of its own yet.
      if (now ? now !== was : was || isBlank(doc)) {
        const other = now ?? openDoc(next, kind, locale);
        const first = next.docs.includes(other) ? other : fresh(kind, locale, other);
        if (now || was || next.docs.includes(other)) {
          put(first);
        }
      }
      up.forEach((d) => sendSoon(d.id));
    };
  });
  useEffect(() => {
    if (!me) return;
    let gone = false;
    fetch("/api/tools/docs")
      .then((r) => (r.ok ? r.json() : null))
      .then((r) => !gone && r && mergeRef.current((r as { docs: Parameters<typeof mergeCloud>[1] }).docs), () => {});
    return () => {
      gone = true;
    };
  }, [me]);

  useEffect(() => {
    if (!known) return;
    let gone = false;
    queueMicrotask(() => {
      if (gone) return;
      owner.current = me;
      shelf.current = readShelf((k) => {
        try {
          return localStorage.getItem(k);
        } catch {
          return null;
        }
      }, me);
      setDocs(shelf.current.docs);
      setKept(shelf.current.kept);
      const k = kindIn(window.location.search);
      const d = openDoc(shelf.current, k, locale);
      const there = shelf.current.docs.includes(d);
      const first = there ? d : fresh(k, locale, d);
      last.current = { doc: first, saved: first };
      openRef.current(first);
      setStatus(there ? "saved" : "");
      if (k === "letter" && first.person.name) setPart("letter");
      setLoaded(true);
      // From a circular's page: its words, held against the CV.
      const from = takeOver("cv-job");
      if (from) {
        setJob(from.text);
        setSheet("match");
      }
    });
    return () => {
      gone = true;
    };
  }, [locale, known, me]);
  // A photo made in the Photo Studio comes along.
  const setRef = useRef(work.set);
  useEffect(() => {
    if (!loaded || kind === "letter") return;
    const [photo] = takeFiles("image/");
    if (photo) {
      photoUrl(photo).then((u) => setRef.current((d) => {
        void keepOriginal(d, photo);
        return { ...d, person: { ...d.person, photo: u } };
      }), () => {});
    }
  }, [loaded, kind]);
  useEffect(() => {
    if (!loaded || last.current.saved === doc) return;
    setStatus("saving");
    const id = window.setTimeout(() => autosave.current(), 400);
    return () => window.clearTimeout(id);
  }, [doc, loaded]);
  useEffect(() => {
    const now = () => flushRef.current();
    // A phone may close a page it has put aside without another word.
    const aside = () => document.visibilityState === "hidden" && autosave.current();
    window.addEventListener("pagehide", now);
    document.addEventListener("visibilitychange", aside);
    return () => {
      window.removeEventListener("pagehide", now);
      document.removeEventListener("visibilitychange", aside);
      now();
    };
  }, []);

  /* ---- the same shelf in another tab */
  const elsewhere = useRef(() => {});
  useEffect(() => {
    elsewhere.current = () => {
      const was = shelf.current.docs.find((d) => d.id === doc.id);
      const next = onDevice();
      shelf.current = next;
      setDocs(next.docs);
      setKept(next.kept);
      // Something typed here and not yet kept goes first: it is written in a moment.
      if (!was || last.current.doc !== last.current.saved) return;
      const now = next.docs.find((d) => d.id === doc.id);
      if (now?.at !== was.at) put(now ?? blankOr(kind));
    };
  });
  useEffect(() => {
    const on = (e: StorageEvent) => (e.key === SHELF_KEY || (owner.current && e.key === accountShelfKey(owner.current))) && elsewhere.current();
    window.addEventListener("storage", on);
    return () => window.removeEventListener("storage", on);
  }, []);

  /* ---- files */
  const show = (d: Doc) => {
    flush();
    setExample(null);
    setSheet("");
    // Its newest words, if it was changed since the list was drawn, here or in another tab.
    shelf.current = onDevice();
    const now = shelf.current.docs.find((x) => x.id === d.id);
    if (now) write((s) => ({ ...s, open: { ...s.open, [d.kind]: d.id } }));
    put(now ?? d);
    setPart(d.kind === "letter" && d.person.name ? "letter" : "person");
    setView("write");
    setScope("page");
    setPicked("");
    // The address says which kind is open, so a reload comes back to it.
    if (kindIn(window.location.search) !== d.kind) window.history.replaceState(null, "", `/${locale}${PATH[d.kind]}`);
  };
  const toKind = (k: DocKind) => {
    if (k === work.latest().kind) return;
    flush();
    shelf.current = onDevice();
    show(blankOr(k));
  };
  const room = () => {
    if (shelf.current.docs.length < MAX.docs) return true;
    toast(T.docs.full);
    return false;
  };
  const start = (k: DocKind) => {
    if (!room()) return;
    flush();
    const known = k === "letter" ? openDoc({ ...shelf.current, open: {} }, "letter", locale) : null;
    const made = known && !shelf.current.docs.includes(known) ? fresh(k, locale, known) : fresh(k, locale);
    const d = stamped({ ...made, title: nextTitle(shelf.current, k, T.docs.names[k], num) });
    // On the shelf at once: a file that was asked for is there, written in or not.
    write((s) => putDoc(s, d));
    show(d);
  };
  const copy = (d: Doc, title?: string) => {
    if (!room()) return;
    flush();
    const from = shelf.current.docs.find((x) => x.id === d.id) ?? d;
    const next = { ...from, id: uid(), title: title || versionName(from, shelf.current.docs, T, locale), at: Date.now() };
    write((s) => putDoc(s, next));
    show(next);
    toast(fill(T.docs.copied, { name: next.title }));
  };
  /** An old CV's words as a new file. */
  const bring = (r: Read) => {
    if (!room()) return;
    const { doc: read, rest } = readCv(r.text, kind === "biodata" ? "biodata" : "cv");
    if (isBlank(read)) return void toast(T.bring.fail.empty);
    flush();
    const d = stamped({ ...read, title: r.name.replace(/[_]+/g, " ").trim().slice(0, 80) });
    write((s) => putDoc(s, d));
    show(d);
    setBrought({ id: d.id, rest, seen: r.seen });
  };
  /** A cover letter to the one who put out the circular, from this CV's own name and contact. */
  const letterTo = (post: string, company: string) => {
    if (!room()) return;
    flush();
    const base = fresh("letter", doc.lang, newDoc("letter", doc.lang, { ...doc.person, photo: "" }));
    const d = stamped({ ...base, title: (post || company).slice(0, 80) || nextTitle(shelf.current, "letter", T.docs.names.letter, num), letter: { ...base.letter, to: company, subject: post ? fill(doc.lang === "bn" ? "{post} পদের জন্য আবেদন" : "Application for the post of {post}", { post }) : "" } });
    write((s) => putDoc(s, d));
    show(d);
  };
  const rename = (d: Doc, title: string) => {
    if (d.id === doc.id) work.set((x) => ({ ...x, title }));
    else {
      write((s) => ({ ...s, docs: s.docs.map((x) => (x.id === d.id ? stamped({ ...x, title }) : x)) }));
      if (shelf.current.kept.includes(d.id)) sendSoon(d.id);
    }
  };
  const remove = async (d: Doc) => {
    if (!(await confirmNow({ title: fill(T.docs.removeAsk, { name: docName(d, T) }), text: shelf.current.kept.includes(d.id) ? T.cloud.removeText : T.docs.removeText, confirmLabel: T.docs.remove }, locale))) return;
    // What is still waiting to be saved must not bring it back.
    if (d.id === doc.id) flush();
    const gone = shelf.current.docs.find((x) => x.id === d.id);
    const wasKept = shelf.current.kept.includes(d.id);
    if (wasKept) {
      const r = await cloud({ op: "drop", id: d.id }).catch(() => null);
      // Offline: left alone, or it would come back from the account by itself.
      if (!r?.ok) return toast(T.cloud.wait);
      waiting.current.delete(d.id);
    }
    write((s) => dropDoc(s, d.id));
    if (d.id === doc.id) put(blankOr(kind));
    if (!gone) return;
    toast(fill(T.docs.removed, { name: docName(gone, T) }), 9000, {
      label: T.docs.back,
      run: () => {
        const again = stamped(gone);
        write((s) => putDoc(s, again));
        showRef.current(again);
        if (wasKept) void send(again.id, true).then((ok) => ok && write((s) => keepDoc(s, again.id, true)));
      },
    });
  };
  // The button of a message outlives the drawing it was made in.
  const showRef = useRef(show);
  useEffect(() => {
    showRef.current = show;
  });

  const keepIn = async (d: Doc) => {
    const name = docName(d, T);
    flush();
    if (shelf.current.kept.includes(d.id)) {
      if (!(await confirmNow({ title: fill(T.cloud.offTitle, { name }), text: T.cloud.offText, confirmLabel: T.cloud.off, icon: <CloudOff className="size-5" /> }, locale))) return;
      const r = await cloud({ op: "drop", id: d.id }).catch(() => null);
      if (!r?.ok) return toast(T.cloud.wait);
      waiting.current.delete(d.id);
      write((s) => keepDoc(s, d.id, false));
      return setSent(waiting.current.size === 0);
    }
    if (!(await confirmNow({ title: fill(T.cloud.askTitle, { name }), text: T.cloud.askText, confirmLabel: T.cloud.yes, icon: <CloudUpload className="size-5" /> }, locale))) return;
    if (await send(d.id, true)) write((s) => keepDoc(s, d.id, true));
    else toast(T.cloud.wait);
  };

  /* ---- one page less: a step tighter at a time, until it fits or there is nowhere to go */
  const [fitting, setFitting] = useState<{ step: number; goal: number; look: Doc["look"] } | null>(null);
  useEffect(() => {
    if (!fitting || !pages.settled) return;
    const there = fitting.step >= 0 && pages.count <= fitting.goal;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- each step waits for the page to be measured
    if (there) return setFitting(null);
    const from = fitting.step + 1;
    if (from >= TIGHTER.length) {
      work.set((d) => ({ ...d, look: fitting.look }), "fit");
      setFitting(null);
      return void toast(T.fitNo);
    }
    work.set((d) => ({ ...d, look: { ...d.look, gap: Math.min(d.look.gap, TIGHTER[from].gap), size: Math.min(d.look.size, TIGHTER[from].size) } }), "fit");
    setFitting({ ...fitting, step: from });
  }, [fitting, pages.settled, pages.count, work, T.fitNo]);

  /* ---- saving to a file */
  const ready = () => {
    if (!isBlank(shown)) return true;
    toast(T.save.blank);
    return false;
  };
  const pdf = () => {
    if (!ready()) return;
    setSheet("");
    setPrinting(true);
  };
  const word = async () => {
    if (!ready() || busy) return;
    setBusy(true);
    try {
      const { docx, DOCX_TYPE } = await import("@/lib/tools/cv/docx");
      saveFile(docx(shown), `${fileName(shown)}.docx`, DOCX_TYPE);
      setSheet("");
    } catch {
      toast(T.save.wordFail);
    }
    setBusy(false);
  };

  /* ---- keys: undo, redo, save as PDF */
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keys.current = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || document.querySelector('[role="dialog"]')) return;
      const k = e.key.toLowerCase();
      const act = k === "z" ? (e.shiftKey ? work.redo : work.undo) : k === "y" ? work.redo : k === "p" ? pdf : k === "s" ? flush : null;
      if (!act || (example && k !== "p")) return;
      e.preventDefault();
      act();
    };
  });
  useEffect(() => {
    const on = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  /* ---- from the page to its form */
  const go = (to: string) => {
    if (to === "foot") return;
    setPart(to);
    setView("write");
    requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector(`[data-form="${to}"]`)?.scrollIntoView({ block: "start", behavior: "smooth" })));
  };
  const press = (e: MouseEvent) => {
    if (example) return;
    const on = e.target as HTMLElement;
    const to = on.closest<HTMLElement>("[data-part]")?.dataset.part;
    if (!to) return setPicked("");
    if (!wide && view === "page") return go(to);
    // Its look at the right, its words at the left.
    setScope(scopeOf(to));
    setSide(on.closest(".cvx-photo, .cvx-sign, .cvx-ink") ? "photo" : "words");
    setPicked(to);
    if (wide) go(to);
  };

  /* ---- the magic wand: another fitting look with each press, and the way back */
  const [trail, setTrail] = useState<Doc["look"][]>([]);
  const steps = useRef(0);
  const wear = (look: Doc["look"]) => {
    if (example) setExample({ ...example, look });
    work.set((d) => ({ ...d, look }));
  };
  const cast = () => {
    if (isBlank(shown)) return void toast(T.design.magic.blank);
    let next = magic(shown, steps.current++);
    if (next.template === shown.look.template && next.color === shown.look.color) next = magic(shown, steps.current++);
    setTrail((l) => [...l, shown.look].slice(-60));
    wear(next);
  };
  const before = () => {
    const last = trail.at(-1);
    if (!last) return;
    steps.current = Math.max(0, steps.current - 1);
    setTrail(trail.slice(0, -1));
    wear(last);
  };
  useEffect(() => {
    // Another file: its own list from the start.
    steps.current = 0;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the way back belongs to one file
    setTrail([]);
  }, [doc.id]);
  const template = templateOf(shown.look.template, kind);

  /* ---- the whole display */
  useEffect(() => {
    if (!full) return;
    const free = lockScroll();
    const page = document.documentElement;
    page.requestFullscreen?.().catch(() => {});
    const left = () => !document.fullscreenElement && setFull(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector('[role="dialog"]') && setFull(false);
    document.addEventListener("fullscreenchange", left);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("fullscreenchange", left);
      window.removeEventListener("keydown", key);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
      free();
    };
  }, [full]);

  /* ---- the photo and the signature */
  const onFile = async (f: File) => {
    const u = await photoUrl(f);
    void keepOriginal(doc, f);
    work.set((d) => ({ ...d, person: { ...d.person, photo: u } }));
  };
  const hands = { onFile, onEdit: () => setEditor({ file: null }), onSign: () => setEditor("sign") };
  const declare = () => work.set((d) => (d.sections.some((s) => s.kind === "sign") ? { ...d, sections: d.sections.map((s) => (s.kind === "sign" ? { ...s, hidden: false } : s)) } : { ...d, sections: [...d.sections, newSection("declaration", d.lang, d.kind)] }));

  const { tips, percent } = advice(shown, pages.count);
  const change: typeof work.set = (to, tag) => work.set(to, tag);
  const openSample = () => setExample(sample({ ...doc, sections: newDoc(kind, doc.lang).sections }));
  const useSample = () => {
    work.set((d) => sample({ ...d, sections: newDoc(kind, d.lang).sections }));
    setExample(null);
  };
  const langLabel = kind === "letter" ? T.bar.langLetter : kind === "biodata" ? T.bar.langBiodata : T.bar.lang;
  const saved =
    status === "failed" ? <span role="alert" className="flex items-center gap-1 text-danger"><CircleAlert className="size-3.5" /> {T.bar.failed}</span> : status ? <span className="flex items-center gap-1">{status === "saving" ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5 text-success" />} {status === "saving" ? T.bar.saving : !kept.includes(doc.id) ? T.bar.saved : sent ? T.cloud.saved : T.cloud.wait}</span> : T.docs.auto;

  /** A letter is drafted from the CV written on last. */
  const cv = () => {
    const d = docs.filter((x) => x.kind === "cv").sort((a, b) => b.at - a.at)[0];
    return d ? factsOf(d) : "";
  };
  return (
    <AskProvider value={setAsk}>
    <div ref={root} data-cv-studio data-ready={loaded || undefined} data-kind={kind} data-full={full || undefined} style={full ? ({ "--header-h": "0px" } as CSSProperties) : undefined} className={cn(full && "fixed inset-0 z-[55] overflow-y-auto overscroll-contain bg-(--canvas) px-4 pb-6 pt-3")}>
      {loaded && <Suspense fallback={null}><KindInAddress onKind={toKind} /></Suspense>}
      {pages.ruler}
      {printing && (
        <PdfDocument filename={fileName(shown)} onDone={() => setPrinting(false)}>
          <style>{pageCss(shown)}</style>
          {pages.draw()}
        </PdfDocument>
      )}

      {/* The file open now, and what can be done with it */}
      <div role="group" aria-label={T.docs.what} className="mb-3 grid grid-cols-3 gap-1 rounded-2xl bg-card p-1 shadow-soft lg:hidden">
        <Kinds kind={kind} onPick={toKind} T={T} />
      </div>
      <div className="mb-3 flex items-center gap-1 rounded-2xl bg-card p-1.5 shadow-soft lg:mb-4">
        <button type="button" onClick={() => setSheet("files")} data-cv-shelf className="flex h-11 shrink-0 items-center gap-2 rounded-xl px-2.5 text-sm font-semibold hover:bg-muted lg:h-10" aria-label={T.docs.title} title={T.docs.title}>
          <FolderOpen className="size-5 shrink-0" />
          <span className="max-2xl:sr-only">{T.docs.title}</span>
          {docs.length > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-muted px-1 text-xs tabular-nums text-muted-foreground">{num(docs.length)}</span>}
        </button>
        <span className="min-w-0 flex-1 border-l border-border pl-2">
          <input value={doc.title} disabled={!!example || !loaded} maxLength={80} placeholder={docName({ ...doc, title: "" }, T)} aria-label={T.docs.nameLabel} title={T.docs.rename} onChange={(e) => change((d) => ({ ...d, title: e.target.value }), "title")} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} className="block w-full truncate rounded-lg bg-transparent focus-visible:ring-2 focus-visible:ring-foreground/30 px-1.5 text-base font-semibold leading-snug outline-none placeholder:text-foreground hover:bg-muted focus:bg-muted lg:text-sm" />
          <span className="block truncate px-1.5 text-xs text-muted-foreground" data-cv-status={status || "new"}>{saved}</span>
        </span>
        <button type="button" className={iconBtn} disabled={!work.canUndo || !!example} onClick={work.undo} aria-label={T.bar.undo} title={`${T.bar.undo} (Ctrl+Z)`}><Undo2 className="size-5" /></button>
        <button type="button" className={iconBtn} disabled={!work.canRedo || !!example} onClick={work.redo} aria-label={T.bar.redo} title={`${T.bar.redo} (Ctrl+Y)`}><Redo2 className="size-5" /></button>
        <button type="button" className="hidden h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60 lg:inline-flex" disabled={printing} onClick={pdf}>
          {printing ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />} {T.bar.pdf}
        </button>
      </div>

      {example && (
        <div role="status" className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl bg-card p-3 pl-4 shadow-soft lg:mb-4" data-cv-sample>
          <p className="w-full text-sm sm:w-auto sm:flex-1"><b className="font-semibold">{T.sample.on}</b> {!blank && T.sample.safe}</p>
          {blank && <button type="button" onClick={useSample} className={softBtn}>{T.sample.use}</button>}
          <button type="button" onClick={() => setExample(null)} className="h-11 rounded-xl bg-foreground px-4 text-sm font-semibold text-background lg:h-10">{T.sample.back}</button>
        </div>
      )}

      {/* What is done to the page as a whole */}
      <div className={cn("mb-3 flex flex-wrap items-center gap-1 lg:mb-4", view === "write" && "max-lg:hidden")} data-cv-tools>
        <button type="button" data-magic onClick={cast} disabled={!loaded} title={T.design.magic.hint} className="inline-flex h-11 items-center gap-2 rounded-xl bg-foreground px-4 text-sm font-semibold text-background transition hover:opacity-90 active:scale-95 disabled:opacity-50 lg:h-9"><Wand2 className="size-4" /> {T.design.magic.button}</button>
        <button type="button" data-magic-back className={iconBtn} disabled={!trail.length} onClick={before} aria-label={T.design.magic.back} title={T.design.magic.back}><History className="size-5 lg:size-4.5" /></button>
        <span className="min-w-0 flex-1 truncate px-1 text-sm text-muted-foreground lg:text-xs" aria-live="polite" data-template-now={template.id}>{locale === "bn" ? template.bn : template.en}</span>
        <span className="hidden items-center lg:flex">
          <button type="button" className={iconBtn} disabled={zoom <= 0.5} onClick={() => setZoom((z) => Math.max(0.5, Math.round((z - 0.25) * 100) / 100))} aria-label={T.design.zoomOut} title={T.design.zoomOut}><ZoomOut className="size-4.5" /></button>
          <button type="button" onClick={() => setZoom(1)} aria-label={T.design.zoomFit} title={T.design.zoomFit} className="h-9 min-w-12 rounded-lg text-xs font-semibold tabular-nums text-muted-foreground hover:bg-muted">{num(Math.round(zoom * 100))}%</button>
          <button type="button" className={iconBtn} disabled={zoom >= 2} onClick={() => setZoom((z) => Math.min(2, z + 0.25))} aria-label={T.design.zoomIn} title={T.design.zoomIn}><ZoomIn className="size-4.5" /></button>
        </span>
        {!example && <button type="button" className={cn(iconBtn, "max-lg:hidden")} aria-label={T.bar.sample} title={T.bar.sample} onClick={openSample}><Sparkles className="size-4.5" /></button>}
        <button type="button" className={cn(iconBtn, "max-lg:hidden")} aria-label={T.bar.word} title={T.bar.word} disabled={busy} onClick={() => void word()}><FileText className="size-4.5" /></button>
        <button type="button" data-cv-full aria-pressed={full} className={iconBtn} onClick={() => setFull(!full)} aria-label={full ? T.design.full.off : T.design.full.on} title={full ? T.design.full.off : T.design.full.on}>{full ? <Minimize2 className="size-5 lg:size-4.5" /> : <Maximize2 className="size-5 lg:size-4.5" />}</button>
      </div>

      {/* The page */}
      <div className={cn("min-w-0", view === "write" && "max-lg:hidden", view === "design" && "max-lg:sticky max-lg:top-(--header-h) max-lg:z-20 max-lg:-mx-4 max-lg:mb-4 max-lg:bg-(--canvas) max-lg:px-4 max-lg:pb-3 max-lg:pt-1")}>
        <section aria-label={T.preview} ref={paper} onClick={press} className={cn("relative mx-auto", view === "design" && "max-lg:max-h-[34dvh] max-lg:w-[72%] max-lg:overflow-y-auto max-lg:rounded-xl max-lg:border max-lg:border-border")} data-cv-pages={pages.count}>
          {blank && !example && loaded && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 p-6 text-center text-zinc-500">
              <p className="max-w-64 text-sm leading-relaxed">{T.empty}</p>
              <button type="button" onClick={openSample} className="inline-flex h-11 items-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-900 hover:bg-zinc-50"><Sparkles className="size-4" /> {T.bar.sample}</button>
              {kind !== "letter" && <button type="button" onClick={() => setSheet("bring")} className="inline-flex h-11 items-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-900 hover:bg-zinc-50"><FileUp className="size-4" /> {kind === "biodata" ? T.bring.titleBiodata : T.bring.title}</button>}
            </div>
          )}
          <div className={cn(zoom > 1 && wide && "nd-scroll-thin overflow-x-auto pb-2")}>
            <div className="mx-auto" style={{ width: wide ? `${zoom * 100}%` : undefined, maxWidth: wide ? `${sheetOf(shown.look).w * 4.6 * zoom}px` : undefined }}>
              <Fit wide={sheetOf(shown.look).w}>
                <div className="flex flex-col gap-[6mm] [&>article]:rounded-[1.5mm] [&>article]:shadow-[0_1px_6px_rgb(0_0_0/0.14)]">{pages.draw(!example, example ? undefined : wide || view === "design" ? picked || undefined : view === "write" ? part : undefined)}</div>
              </Fit>
            </div>
          </div>
          {wide && !example && picked && <PartTools key={picked} id={picked} doc={doc} change={work.set} onWrite={() => go(picked)} onGone={() => setPicked("")} onNew={(id) => (setPicked(id), setPart(id), setScope(id))} box={paper} drawn={pages.settled} zoom={zoom} locale={locale} T={T} />}
        </section>
        <p className={cn("mt-2 text-center text-xs text-muted-foreground", view === "design" && "max-lg:hidden")}>{fill(T.pages, { n: num(pages.count) }).replace(/\(s\)/, pages.count === 1 ? "" : "s")}
          {pages.count > 1 && !example && <button type="button" disabled={!!fitting} onClick={() => setFitting({ step: -1, goal: pages.count - 1, look: doc.look })} className="ml-2 min-h-11 rounded-full px-3 font-semibold text-foreground underline-offset-4 hover:underline lg:min-h-8">{fill(T.fit, { n: num(pages.count - 1) })}</button>}
        </p>
      </div>

      {/* Writing at the left */}
      <DeskSide at="left" label={T.tabs.write} inert={!!example || undefined} className={cn(example && "opacity-50", view !== "write" && "max-lg:hidden")} head={<div role="group" aria-label={T.docs.what} className="grid grid-cols-3 gap-0.5 rounded-xl bg-muted p-1"><Kinds kind={kind} onPick={toKind} T={T} /></div>}>
        {(wide || view === "write") && (
          <div className="flex flex-col gap-3">
            <PaperLang label={langLabel} lang={doc.lang} onChange={(lang) => change((d) => ({ ...d, lang }))} />
            {blank && !example && loaded && (
              <button type="button" onClick={() => (openSample(), setView("page"))} className={cn(softBtn, "bg-card lg:hidden")}><Sparkles className="size-4" /> {T.bar.sample}</button>
            )}
            {blank && !example && loaded && kind !== "letter" && (
              <button type="button" onClick={() => setSheet("bring")} className={cn(softBtn, "bg-card lg:hidden")}><FileUp className="size-4" /> {kind === "biodata" ? T.bring.titleBiodata : T.bring.title}</button>
            )}
            {brought?.id === doc.id && !example && <Brought rest={doc.sections.some((s) => s.id === brought.rest)} seen={brought.seen} onRest={() => go(brought.rest)} onClose={() => setBrought(null)} T={T} />}
            {!blank && <Advice percent={percent} tips={tips} onGo={go} T={T} num={num} />}
            {!blank && kind === "cv" && !example && <MatchButton onClick={() => setSheet("match")} T={T} />}
            <WritePanel doc={example ?? doc} change={change} hands={hands} open={part} setOpen={setPart} cv={kind === "letter" ? cv() : ""} locale={locale} T={T} />
          </div>
        )}
      </DeskSide>

      {/* The look at the right */}
      <DeskSide at="right" label={T.tabs.design} inert={!!example || undefined} className={cn(example && "opacity-50", view !== "design" && "max-lg:hidden")} head={wide && <DesignTabs part={side} setPart={setSide} T={T} />}>
        {(wide || view === "design") && (
          <div className="flex flex-col gap-4">
            {!wide && <DesignTabs part={side} setPart={setSide} T={T} />}
            <DesignPanel doc={doc} change={change} part={side} scope={scope} setScope={(s) => (setScope(s), setPicked(s === "page" ? "" : s === "head" ? "person" : s))} onPhoto={(file) => setEditor({ file: file ?? null })} onSign={() => setEditor("sign")} onDeclare={declare} locale={locale} T={T} />
          </div>
        )}
      </DeskSide>
      {editor === "sign" && <SignEditor onDone={(sign) => (work.set((d) => ({ ...d, person: { ...d.person, sign } })), setEditor(null))} onClose={() => setEditor(null)} locale={locale} T={T} />}
      {editor && editor !== "sign" && <PhotoEditor doc={doc} file={editor.file} onDone={(photo, ratio) => (work.set((d) => ({ ...d, person: { ...d.person, photo }, look: { ...d.look, ratio, ...(d.look.photo === "none" && { photo: "auto" as const }) } })), setEditor(null))} onClose={() => setEditor(null)} locale={locale} T={T} />}

      <MakeBar view={view} setView={(v) => (setView(v), root.current?.scrollTo({ top: 0 }))} onSave={() => setSheet("save")} tabs={T.tabs} label={T.preview} />

      <Overlay open={sheet === "save"} onClose={() => setSheet("")} side="bottom" title={T.save.title} closeLabel={T.bar.close}>
        <div className="flex flex-col gap-2 p-4">
          <SaveRow icon={FileDown} name={T.bar.pdf} text={T.save.pdfText} onClick={pdf} />
          <SaveRow icon={FileText} name={T.bar.word} text={T.save.wordText} onClick={() => void word()} busy={busy} />
        </div>
      </Overlay>
      <FilesSheet open={sheet === "files"} onClose={() => setSheet("")} docs={docs} now={doc.id} onOpen={show} onNew={start} onBring={() => setSheet("bring")} onCopy={copy} onRename={rename} onRemove={(d) => void remove(d)} kept={kept} onKeep={me ? (d) => void keepIn(d) : undefined} locale={locale} T={T} />
      <BringSheet key={sheet === "bring" ? "open" : "shut"} open={sheet === "bring"} onClose={() => setSheet("")} onRead={bring} T={T} />
      {kind === "cv" && (
        <MatchSheet
          open={sheet === "match"}
          onClose={() => setSheet("")}
          doc={doc}
          text={job}
          setText={setJob}
          onAdd={(word) => change((d) => withSkill(d, word, () => newSection("skills", d.lang)))}
          onCopy={(post) => copy(doc, post ? `${docName({ ...doc, title: "" }, T)} – ${post}`.slice(0, 80) : undefined)}
          onLetter={letterTo}
          num={num}
          T={T}
        />
      )}
      {ask && <AiHelp ask={ask} onClose={() => setAsk(null)} signedIn={!!me} loginHref={`/${locale}/login?next=${encodeURIComponent(`/${locale}${PATH[kind]}`)}`} locale={locale} T={T} />}
    </div>
    </AskProvider>
  );
}

/** What is being made: the other kinds are one press away, each with its own files. */
function Kinds({ kind, onPick, T }: { kind: DocKind; onPick: (k: DocKind) => void; T: CvText }) {
  return KINDS.map((k) => {
    const Icon = KIND_ICON[k];
    return (
      <button key={k} type="button" aria-pressed={k === kind} onClick={() => onPick(k)} className="flex h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-muted-foreground transition hover:text-foreground aria-pressed:bg-foreground aria-pressed:text-background lg:h-9 lg:rounded-lg lg:px-1 lg:text-xs xl:text-[0.8rem]">
        <Icon className="size-4 shrink-0 lg:max-2xl:hidden" /> <span className="truncate">{T.docs.kinds[k]}</span>
      </button>
    );
  });
}

/** How far it has come, and what would make it better; each piece of advice opens its place. */
function Advice({ percent, tips, onGo, T, num }: { percent: number; tips: { id: keyof CvText["advice"]["tips"]; part: string }[]; onGo: (part: string) => void; T: CvText; num: (n: number) => string }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="rounded-2xl border border-border bg-card" data-cv-advice={percent}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left">
        <Lightbulb className={cn("size-5 shrink-0", percent === 100 ? "text-success" : "text-amber-500")} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{fill(T.advice.title, { n: num(percent) })}</span>
          <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-muted"><span className={cn("block h-full rounded-full transition-[width]", percent === 100 ? "bg-success" : "bg-amber-500")} style={{ width: `${percent}%` }} /></span>
        </span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <ul className="border-t border-border p-1.5">
          {tips.map((t) => (
            <li key={t.id}><button type="button" onClick={() => onGo(t.part)} className="min-h-11 w-full rounded-xl px-3 text-left text-sm hover:bg-muted lg:min-h-9">{T.advice.tips[t.id]}</button></li>
          ))}
          {!tips.length && <li className="px-3 py-2 text-sm text-muted-foreground">{T.advice.done}</li>}
        </ul>
      )}
    </section>
  );
}
