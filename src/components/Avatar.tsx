/** Muted jewel tones of equal strength, so a row of people looks like one set. */
const TINTS = ["#3d6456", "#7a4450", "#48618a", "#75603f", "#655584", "#3f6570"];

/**
 * The one place a person's picture is drawn. Today it shows their initial.
 * To add real avatars later: build a picker that saves `users.avatar`, then render
 * the matching image here. The value already reaches every place an avatar appears.
 */
export function Avatar({ name, santa = false }: { name: string; avatar?: string | null; santa?: boolean }) {
  const sum = [...name].reduce((total, ch) => total + ch.charCodeAt(0), 0);
  return (
    <span className="avatar" data-santa={santa} style={{ "--tint": santa ? "#2f4c44" : TINTS[sum % TINTS.length] } as React.CSSProperties} aria-hidden="true">
      {santa ? <SantaFace /> : name[0].toUpperCase()}
    </span>
  );
}

function SantaFace() {
  return (
    <svg viewBox="0 0 40 40">
      <circle cx="20" cy="22" r="11" fill="#f4c7a5" />
      <path d="M7 22c0 11 6 17 13 17s13-6 13-17c-3 5-7 4-13 4S10 27 7 22Z" fill="#fff" />
      <path d="M8 16C9 6 18 1 27 4c5 2 8 7 8 12l-4-3 1 4Z" fill="#d92b3f" />
      <rect x="6" y="14" width="28" height="6" rx="3" fill="#fff" />
      <circle cx="35" cy="17" r="4" fill="#fff" />
      <circle cx="16" cy="23" r="1.500" fill="#17303b" />
      <circle cx="24" cy="23" r="1.500" fill="#17303b" />
      <circle cx="20" cy="26" r="2" fill="#e58a72" />
    </svg>
  );
}
