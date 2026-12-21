/** Says which other claims share this claim's external number. */
export default function HighlightNote({ matches }: { matches?: string[] }) {
  if (!matches?.length) return null;
  const shown = matches.slice(0, 3).join(", ");
  return (
    <span className="mt-0.5 block text-xs font-medium text-amber-800" title={matches.join(", ")}>
      Same number as {shown}
      {matches.length > 3 && ` and ${matches.length - 3} more`}
    </span>
  );
}
