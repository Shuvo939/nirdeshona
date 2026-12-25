import { ChevronRight } from "@/components/icons";

import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import {
  AddLevelForm,
  AddNodeForm,
  AddSubjectForm,
  EditNodeForm,
  RenameForm,
  RowButtons,
} from "@/components/admin/syllabus-editor";
import { AdminHeader, Badge, Card, Empty } from "@/components/admin/ui";
import { qs, sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { subjectNodes, syllabusOverview } from "@/lib/syllabus";
import {
  buildTree,
  defaultChildKind,
  flatten,
  trail,
  type SyllabusKind,
} from "@/lib/syllabus/rules";
import { cn } from "@/lib/utils";

export const metadata = { title: "Syllabus" };

const KIND_LABEL: Record<SyllabusKind, string> = {
  paper: "Paper",
  chapter: "Chapter",
  topic: "Topic",
};

export default async function SyllabusAdmin({
  params,
  searchParams,
}: PageProps<"/[lang]/admin/syllabus">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const q = await searchParams;
  const base = `/${lang}/admin/syllabus`;

  const { levels, subjects } = await syllabusOverview();
  const levelRows = flatten(
    buildTree(levels.map((l) => ({ ...l, nameBn: l.nameEn, bn: l.nameBn }))),
  );
  const subjectId = sp(q, "subject");
  const subject = subjects.find((s) => s.id === subjectId);
  const subjectLevel = subject && levels.find((l) => l.id === subject.levelId);
  const editLevel = levels.find((l) => l.id === sp(q, "level"));
  const editSubject = sp(q, "rename") === "1" ? subject : undefined;
  const addTo = levels.find((l) => l.id === sp(q, "add"));

  const nodes = subject ? await subjectNodes(subject.id) : [];
  const tree = flatten(buildTree(nodes));
  const names = new Map(nodes.map((n) => [n.id, n.nameBn]));
  const nodeOptions = tree.map((n) => ({
    id: n.id,
    label: `${"— ".repeat(n.depth)}${n.nameBn}`,
  }));
  const editing = tree.find((n) => n.id === sp(q, "edit"));
  const under = tree.find((n) => n.id === sp(q, "under"));
  const here = (extra: Record<string, string | undefined> = {}) =>
    qs(base, { subject: subject?.id, ...extra });

  const siblings = <T extends { parentId: string | null }>(list: T[], row: T) =>
    list.filter((o) => o.parentId === row.parentId);

  return (
    <>
      <AdminHeader
        title="Syllabus"
        text="Levels, subjects and the paper › chapter › topic tree that every question, exam and filter uses. Hide what's no longer taught; nothing with questions is ever deleted."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
        {/* ---------------------------------------------------------- levels and subjects */}
        <div className="flex flex-col gap-6">
          <Card>
            <h2 className="mb-3 font-semibold">Levels &amp; subjects</h2>
            {levelRows.length === 0 && <Empty>No levels yet.</Empty>}
            <ul className="flex flex-col gap-1 text-sm">
              {levelRows.map((l) => {
                const subs = subjects.filter((s) => s.levelId === l.id);
                const sib = siblings(levelRows, l);
                return (
                  <li
                    key={l.id}
                    className={cn(
                      l.depth > 0 && "ml-4 border-l border-border pl-3",
                    )}
                  >
                    {/* collapsed unless it holds the open subject, so the list stays short */}
                    <details
                      open={
                        subs.some((s) => s.id === subject?.id) ||
                        l.id === editLevel?.id ||
                        l.id === addTo?.id
                      }
                      className="group"
                    >
                      <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-lg py-1 hover:bg-muted [&::-webkit-details-marker]:hidden">
                        <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" />
                        <span
                          className={cn(
                            "min-w-0 flex-1 truncate font-semibold",
                            l.hidden && "text-muted-foreground line-through",
                          )}
                        >
                          {l.nameEn}{" "}
                          <span className="font-normal text-muted-foreground">
                            · {l.bn}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {subs.length}
                        </span>
                      </summary>
                      <div className="flex items-center justify-between gap-1 pl-5">
                        <span className="flex gap-3 text-xs">
                          <Link
                            href={qs(base, { level: l.id })}
                            className="text-primary"
                          >
                            Rename
                          </Link>
                          <Link
                            href={qs(base, { add: l.id })}
                            className="text-primary"
                          >
                            + Subject
                          </Link>
                        </span>
                        <RowButtons
                          kind="level"
                          id={l.id}
                          hidden={l.hidden}
                          label={l.nameEn}
                          first={sib[0]?.id === l.id}
                          last={sib.at(-1)?.id === l.id}
                        />
                      </div>
                      {subs.length > 0 && (
                        <ul className="mt-1 flex flex-col pl-3">
                          {subs.map((s, i) => (
                            <li
                              key={s.id}
                              className="flex items-center justify-between gap-1"
                            >
                              <Link
                                href={qs(base, { subject: s.id })}
                                aria-current={
                                  s.id === subject?.id ? "page" : undefined
                                }
                                className={cn(
                                  "min-w-0 flex-1 truncate rounded-lg px-2 py-1 hover:bg-muted",
                                  s.id === subject?.id &&
                                    "bg-muted font-semibold",
                                  s.hidden &&
                                    "text-muted-foreground line-through",
                                )}
                              >
                                {s.nameEn}{" "}
                                <span className="text-xs text-muted-foreground">
                                  {s.questions}
                                </span>
                              </Link>
                              <RowButtons
                                kind="subject"
                                id={s.id}
                                hidden={s.hidden}
                                label={s.nameEn}
                                first={i === 0}
                                last={i === subs.length - 1}
                              />
                            </li>
                          ))}
                        </ul>
                      )}
                    </details>
                  </li>
                );
              })}
            </ul>
          </Card>

          {editLevel ? (
            <Card>
              <h2 className="mb-3 font-semibold">
                Rename “{editLevel.nameEn}”
              </h2>
              <RenameForm
                kind="level"
                id={editLevel.id}
                bn={editLevel.nameBn}
                en={editLevel.nameEn}
                doneHref={base}
              />
            </Card>
          ) : addTo ? (
            <Card>
              <h2 className="mb-3 font-semibold">
                New subject in {addTo.nameEn}
              </h2>
              <AddSubjectForm levelId={addTo.id} levelName={addTo.nameEn} />
              <Link
                href={base}
                className="mt-3 inline-block text-sm text-primary"
              >
                Cancel
              </Link>
            </Card>
          ) : (
            <Card>
              <h2 className="mb-3 font-semibold">Add a level</h2>
              <AddLevelForm
                parents={levels
                  .filter((l) => !l.parentId)
                  .map((l) => ({ id: l.id, label: l.nameEn }))}
              />
            </Card>
          )}
        </div>

        {/* ---------------------------------------------------------- the subject's tree */}
        <div
          className={cn(
            "flex min-w-0 flex-col gap-6",
            subject && "order-first lg:order-none",
          )}
        >
          {!subject ? (
            <Card>
              <Empty>
                Pick a subject on the left to see and edit its papers, chapters
                and topics.
              </Empty>
            </Card>
          ) : (
            <>
              <Card>
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">
                      {subjectLevel?.nameEn}
                    </p>
                    <h2 className="text-lg font-bold">
                      {subject.nameEn}{" "}
                      <span className="font-normal text-muted-foreground">
                        · {subject.nameBn}
                      </span>
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {subject.questions} questions · {nodes.length} items in
                      the tree
                    </p>
                  </div>
                  <Link
                    href={here({ rename: "1" })}
                    className="text-sm text-primary"
                  >
                    Rename subject
                  </Link>
                </div>
                {editSubject && (
                  <div className="mb-4 rounded-2xl bg-muted p-4">
                    <RenameForm
                      kind="subject"
                      id={editSubject.id}
                      bn={editSubject.nameBn}
                      en={editSubject.nameEn}
                      doneHref={here()}
                    />
                  </div>
                )}
                {tree.length === 0 ? (
                  <Empty>
                    No papers or chapters yet. Add the first one below.
                  </Empty>
                ) : (
                  <ul className="divide-y divide-border text-sm">
                    {tree.map((n) => {
                      const sib = siblings(tree, n);
                      return (
                        <li
                          key={n.id}
                          className="flex items-center gap-2 py-1.5"
                          style={{ paddingLeft: `${n.depth * 1.25}rem` }}
                        >
                          <span
                            className={cn(
                              "min-w-0 flex-1",
                              n.hidden && "text-muted-foreground line-through",
                            )}
                          >
                            <span
                              className={cn(
                                n.kind === "paper" && "font-semibold",
                              )}
                            >
                              {n.nameBn}
                            </span>
                            {n.nameEn && (
                              <span className="text-muted-foreground">
                                {" "}
                                · {n.nameEn}
                              </span>
                            )}
                            <span className="ml-2 inline-flex flex-wrap gap-1 align-middle">
                              <Badge
                                value={
                                  n.kind === "topic" ? "draft" : "published"
                                }
                              >
                                {KIND_LABEL[n.kind]}
                              </Badge>
                              {n.total > 0 && (
                                <span className="text-xs text-muted-foreground">
                                  {n.total} q
                                </span>
                              )}
                            </span>
                          </span>
                          <span className="hidden shrink-0 gap-3 text-xs sm:flex">
                            <Link
                              href={here({ edit: n.id })}
                              className="text-primary"
                            >
                              Edit
                            </Link>
                            <Link
                              href={here({ under: n.id })}
                              className="text-primary"
                            >
                              + Inside
                            </Link>
                          </span>
                          <RowButtons
                            kind="node"
                            id={n.id}
                            hidden={n.hidden}
                            label={n.nameBn}
                            first={sib[0]?.id === n.id}
                            last={sib.at(-1)?.id === n.id}
                            canDelete
                          />
                          <span className="flex shrink-0 flex-col text-xs sm:hidden">
                            <Link
                              href={here({ edit: n.id })}
                              className="text-primary"
                            >
                              Edit
                            </Link>
                            <Link
                              href={here({ under: n.id })}
                              className="text-primary"
                            >
                              + Inside
                            </Link>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>

              {editing ? (
                <Card>
                  <h2 className="mb-1 font-semibold">
                    Edit “{editing.nameBn}”
                  </h2>
                  <p className="mb-3 text-xs text-muted-foreground">
                    {trail(editing.path, names)}
                  </p>
                  <EditNodeForm
                    node={editing}
                    parents={nodeOptions.filter(
                      (o) =>
                        !tree
                          .find((t) => t.id === o.id)
                          ?.path.startsWith(editing.path),
                    )}
                    doneHref={here()}
                  />
                  <Link
                    href={here()}
                    className="mt-3 inline-block text-sm text-primary"
                  >
                    Cancel
                  </Link>
                </Card>
              ) : (
                <Card>
                  <h2 className="mb-3 font-semibold">
                    {under
                      ? `Add inside “${under.nameBn}”`
                      : "Add a paper, chapter or topic"}
                  </h2>
                  <AddNodeForm
                    key={under?.id ?? "top"}
                    subjectId={subject.id}
                    parents={nodeOptions}
                    parentId={under?.id ?? ""}
                    kind={defaultChildKind(under?.kind ?? null)}
                  />
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
