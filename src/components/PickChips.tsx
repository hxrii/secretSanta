import {
  BookOpen, ChefHat, Coffee, Cookie, Cpu, Dices, Dumbbell, Film, Gamepad2, Lamp, Music, Palette,
  PawPrint, Plane, Shirt, Sparkles, Sprout, Trophy, type LucideIcon,
} from "lucide-react";
import { COLOURS, INTERESTS, type Option } from "@/lib/options";

export type PickKind = "interests" | "colours";
export const OPTIONS: Record<PickKind, Option[]> = { interests: INTERESTS, colours: COLOURS };

const ICONS: Partial<Record<string, LucideIcon>> = {
  electronics: Cpu, gaming: Gamepad2, books: BookOpen, music: Music, movies: Film, sports: Trophy,
  fitness: Dumbbell, cooking: ChefHat, coffee: Coffee, sweets: Cookie, art: Palette, fashion: Shirt,
  selfcare: Sparkles, home: Lamp, plants: Sprout, travel: Plane, pets: PawPrint, boardgames: Dices,
};

/** An option's icon, or a plain swatch for colours. */
export function PickMark({ option }: { option: Option }) {
  const Icon = ICONS[option.id];
  return (
    <span className={Icon ? "mark" : "mark swatch"} aria-hidden="true">
      {Icon && <Icon />}
    </span>
  );
}

export function PickChips({ kind, picked, empty }: { kind: PickKind; picked: string[]; empty: string }) {
  const options = OPTIONS[kind].filter((o) => picked.includes(o.id));
  if (options.length === 0) return <p className="muted">{empty}</p>;
  return (
    <ul className={`chips ${kind}`}>
      {options.map((o) => (
        <li key={o.id} style={{ "--hue": o.hue } as React.CSSProperties}>
          <PickMark option={o} />
          <span>{o.label}</span>
        </li>
      ))}
    </ul>
  );
}
