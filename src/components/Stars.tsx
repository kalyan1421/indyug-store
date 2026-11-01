import { Icon } from "@/components/Icon";
import type { Locale } from "@/lib/i18n";

/** A star rating: an outlined row with a filled row on top, cut to the rating. Decorative; say the rating in text. */
export function Stars({ value, size = 16 }: { value: number; size?: number; lang?: Locale }) {
  return (
    <span className="stars" style={{ "--fill": `${(value / 5) * 100}%`, "--size": `${size}px` } as React.CSSProperties} aria-hidden="true">
      {[0, 1].map((row) => (
        <span key={row}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Icon key={i} name="star" />
          ))}
        </span>
      ))}
    </span>
  );
}
