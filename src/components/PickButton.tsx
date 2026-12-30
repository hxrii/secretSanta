import { ChevronRight } from "lucide-react";
import { OPTIONS, PickMark, type PickKind } from "./PickChips";

const SHOWN = 4;

/** A slim summary of someone's own picks. Pressing it opens the picker, where they can all be seen and changed. */
export function PickButton({ kind, picked, onClick }: { kind: PickKind; picked: string[]; onClick: () => void }) {
  const options = OPTIONS[kind].filter((o) => picked.includes(o.id));
  return (
    <button className="panel pick-button" onClick={onClick} aria-haspopup="dialog">
      <span>
        <strong>Your {kind}</strong>
        <small>{options.length ? `${options.length} picked` : "Choose some"}</small>
      </span>
      <span className="pick-stack">
        {options.slice(0, SHOWN).map((o) => (
          <span key={o.id} style={{ "--hue": o.hue } as React.CSSProperties}><PickMark option={o} /></span>
        ))}
      </span>
      <ChevronRight aria-hidden="true" />
    </button>
  );
}
