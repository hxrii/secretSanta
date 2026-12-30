"use client";
import { ChevronUp, Gift, Sparkles } from "lucide-react";
import { useRef, useState } from "react";
import { api } from "@/lib/client";
import type { Giftee } from "@/lib/types";
import { useAction } from "@/lib/useAction";
import { Avatar } from "./Avatar";
import { PickChips } from "./PickChips";
import { Present } from "./Present";

type Picks = { interests: string[]; colours: string[] };

/** The main event: wait for the draw, open the present, meet your giftee. */
export function GiftBox({ giftee, onOpened }: { giftee: Giftee | null; onOpened: () => Promise<void> }) {
  const { busy, error, run } = useAction();
  const [picks, setPicks] = useState<Picks | null>(null);
  const card = useRef<HTMLElement>(null);
  const opened = giftee?.opened ? giftee : null;
  const stage = opened ? "open" : giftee ? "ready" : "waiting";

  const open = () =>
    run(async () => {
      await api("POST", "giftee");
      setPicks(null);
      await onOpened();
    });
  const peek = () => run(async () => show(await api<Picks>("GET", "giftee")));

  /** The card changes height, so bring its top, with the name, back into view. */
  function show(next: Picks | null) {
    setPicks(next);
    requestAnimationFrame(() => {
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      card.current?.scrollIntoView({ block: "start", behavior: calm ? "instant" : "smooth" });
    });
  }

  return (
    <section ref={card} className="panel hero" data-stage={stage} data-peek={Boolean(opened && picks)} data-long={(opened?.username.length ?? 0) > 13} aria-live="polite">
      <div className="hero-text" key={stage}>
        {opened ? (
          <>
            <h2 className="lead">You are the Secret Santa for</h2>
            <p className="giftee" style={{ "--chars": Math.max(5, opened.username.length) } as React.CSSProperties}>
              <Avatar name={opened.username} avatar={opened.avatar} />
              <span>{opened.username}</span>
            </p>
            {!picks && (
              <button className="btn primary" disabled={busy} onClick={peek}>
                <Sparkles aria-hidden="true" /> See their interests
              </button>
            )}
          </>
        ) : giftee ? (
          <>
            <h2>A name is waiting for you</h2>
            <p className="muted">Santa has drawn the names. Make sure nobody is looking over your shoulder.</p>
            <button className="btn primary large" disabled={busy} onClick={open}>
              <Gift aria-hidden="true" /> Open your gift
            </button>
          </>
        ) : (
          <>
            <h2>Your gift is still being wrapped</h2>
            <p className="muted">Santa hasn&apos;t drawn a name for you yet. It will show up here when he does.</p>
          </>
        )}
        {error && <p className="error" role="alert">{error}</p>}
      </div>
      <Present state={stage} />
      {opened && picks && (
        <div className="peek">
          <div>
            <h3>What they enjoy</h3>
            <PickChips kind="interests" picked={picks.interests} empty={`${opened.username} hasn't picked any yet.`} />
          </div>
          <div>
            <h3>Colours they love</h3>
            <PickChips kind="colours" picked={picks.colours} empty={`${opened.username} hasn't picked any yet.`} />
          </div>
          <button className="btn quiet" onClick={() => show(null)}>
            <ChevronUp aria-hidden="true" /> Hide interests
          </button>
        </div>
      )}
    </section>
  );
}
