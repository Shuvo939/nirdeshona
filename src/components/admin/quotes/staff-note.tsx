/** What staff wrote or the seed kept about a quote: its web addresses open. */
export function StaffNote({ text }: { text: string }) {
  return (
    <p className="rounded-xl bg-warning-soft px-3 py-2 whitespace-pre-line text-warning">
      {text.split(/(https?:\/\/\S+)/).map((part, i) =>
        i % 2 ? <a key={i} href={part} target="_blank" rel="noreferrer nofollow" className="font-semibold underline">{part.split("/")[2]}</a> : part,
      )}
    </p>
  );
}
