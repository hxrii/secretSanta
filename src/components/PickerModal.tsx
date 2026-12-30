"use client";
import { Check } from "lucide-react";
import { useAction } from "@/lib/useAction";
import { Modal } from "./Modal";
import { OPTIONS, PickMark, type PickKind } from "./PickChips";

type Props = {
  kind: PickKind;
  picked: string[];
  onChange: (picked: string[]) => void;
  onSave: () => Promise<void>;
  onClose: () => void;
};

const WORDS: Record<PickKind, { title: string; hint: string }> = {
  interests: { title: "What are you into?", hint: "Pick as many as you like. Your Secret Santa will use these as hints." },
  colours: { title: "Favourite colours", hint: "Pick as many as you like. Your whole Secret Santa changes to match." },
};

/** Multi-select window. Every tap is reported straight away so the theme can preview it. */
export function PickerModal({ kind, picked, onChange, onSave, onClose }: Props) {
  const { busy, error, run } = useAction();
  const toggle = (id: string) =>
    onChange(picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id]);

  return (
    <Modal title={WORDS[kind].title} onClose={onClose}>
      <p className="muted">{WORDS[kind].hint}</p>
      <div className={`picker ${kind}`}>
        {OPTIONS[kind].map((o) => (
          <button key={o.id} aria-pressed={picked.includes(o.id)} onClick={() => toggle(o.id)} style={{ "--hue": o.hue } as React.CSSProperties}>
            <PickMark option={o} />
            <span>{o.label}</span>
            <Check className="tick" aria-hidden="true" />
          </button>
        ))}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <span className="muted">{picked.length} picked</span>
        <button className="btn quiet" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={busy} onClick={() => run(onSave)}>Save</button>
      </div>
    </Modal>
  );
}
