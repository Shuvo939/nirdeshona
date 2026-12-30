import type { CSSProperties } from "react";

import { coverParts, type Cover } from "@/lib/tools/letters/cover";

import { FONT } from "../cv/sheet";
import "./cover.css";

const Wave = ({ at }: { at: "top" | "bottom" }) => (
  <svg className="cover-wave" data-at={at} viewBox="0 0 210 44" preserveAspectRatio="none" fill="currentColor" aria-hidden>
    <path opacity=".18" d="M0 0h210v26c-38 20-72 14-105 6S35 22 0 42Z" />
    <path opacity=".4" d="M0 0h210v18c-40 18-76 12-110 5S34 16 0 32Z" />
    <path d="M0 0h210v9c-44 16-80 11-114 5S32 9 0 22Z" />
  </svg>
);

/** The paper: a preview and the PDF are the same thing. */
export function CoverSheet({ cover: c, kind }: { cover: Cover; kind: string }) {
  const p = coverParts(c, kind);
  return (
    <article className="cover" data-design={c.design} lang={c.lang} style={{ "--c": c.color, fontFamily: FONT[c.font], fontSize: `${(12.5 * c.size) / 100}pt` } as CSSProperties}>
      {c.design === "arch" && (
        <>
          <Wave at="top" />
          <Wave at="bottom" />
        </>
      )}
      <div className="cover-top">
        {/* eslint-disable-next-line @next/next/no-img-element -- a picture from this device */}
        {c.logo && <img src={c.logo} alt="" className="cover-logo" />}
        <p className="cover-school">{p.school || " "}</p>
        {p.dept && <p className="cover-dept">{p.dept}</p>}
      </div>
      <div className="cover-mid">
        <h1 className="cover-kind">{p.kind}</h1>
        {p.title && <p className="cover-title">{p.title}</p>}
        {p.course.length > 0 && <div className="cover-course">{p.course.map((x) => <p key={x.label}>{x.label}: {x.value}</p>)}</div>}
      </div>
      <div className="cover-two">
        {p.to.length > 0 && (
          <div>
            <h2>{p.W.toLine}</h2>
            {p.to.map((x, i) => <p key={i}>{i ? x : <b>{x}</b>}</p>)}
          </div>
        )}
        <div>
          <h2>{p.W.by}</h2>
          <p><b>{p.by.name || " "}</b></p>
          {p.by.rows.map((x) => <p key={x.label}>{x.label}: {x.value}</p>)}
          {p.group.length > 0 && <p style={{ marginTop: "0.5em" }}>{p.W.group}:</p>}
          {p.group.map((x, i) => <p key={i}>{x}</p>)}
        </div>
      </div>
      {p.date && <p className="cover-date">{p.W.date}: {p.date}</p>}
    </article>
  );
}
