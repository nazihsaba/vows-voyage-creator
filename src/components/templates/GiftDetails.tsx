import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

export type GiftDetail = { id: string; card_name: string; card_number: string };

/** How one template dresses the gift details: its own label style, fonts and colours. */
export type GiftDetailsTheme = {
  /** the template's small-caps label style, and the class that resizes it in Arabic */
  label: React.CSSProperties;
  labelClassName: string;
  numberFont: string;
  /** the number */
  ink: string;
  /** the detail's name above the number */
  name: string;
  /** the copy action */
  accent: string;
  /** the hairlines between rows */
  line: string;
  /** focus ring class for a row */
  focusRing: string;
};

/**
 * The couple's gift details as a plain list: one row per detail, the name over
 * the number, hairlines between rows. Tapping a row copies its number.
 */
export const GiftDetails = ({
  giftCards,
  theme,
  copyLabel,
  copiedLabel,
}: {
  giftCards: GiftDetail[];
  theme: GiftDetailsTheme;
  copyLabel: string;
  copiedLabel: string;
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = (id: string, value: string) => {
    navigator.clipboard
      ?.writeText(value)
      .then(() => {
        setCopiedId(id);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopiedId(null), 1800);
      })
      .catch(() => {});
  };

  return (
    <ul style={{ listStyle: "none", margin: "0 auto", padding: 0, width: "calc(100% - 20px)", maxWidth: 360, borderTop: `1px solid ${theme.line}` }}>
      {giftCards.map((card) => {
        const copied = copiedId === card.id;
        return (
          <li key={card.id} style={{ borderBottom: `1px solid ${theme.line}` }}>
            <button
              type="button"
              onClick={() => copy(card.id, card.card_number)}
              aria-label={`${copyLabel} ${card.card_name}`}
              className={`flex w-full items-center focus-visible:outline-none focus-visible:ring-2 ${theme.focusRing}`}
              style={{ gap: 14, padding: "15px 4px", textAlign: "start", background: "transparent", cursor: "pointer" }}
            >
              <span style={{ flex: 1, minWidth: 0 }}>
                <span className={theme.labelClassName} style={{ ...theme.label, display: "block", fontSize: 10, color: theme.name, overflowWrap: "anywhere" }}>
                  {card.card_name}
                </span>
                <span
                  style={{
                    display: "block",
                    fontFamily: theme.numberFont,
                    fontSize: "clamp(22px, 6.4vw, 27px)",
                    lineHeight: 1.25,
                    letterSpacing: "0.06em",
                    fontVariantNumeric: "lining-nums tabular-nums",
                    color: theme.ink,
                    marginTop: 3,
                    whiteSpace: "pre-line",
                    overflowWrap: "anywhere",
                  }}
                >
                  <bdi dir="ltr">{card.card_number}</bdi>
                </span>
              </span>
              {/* both states share one cell, so the row keeps its width when the label changes */}
              <span
                aria-hidden
                className={`inline-grid shrink-0 ${theme.labelClassName}`}
                style={{ ...theme.label, fontSize: 9.5, letterSpacing: "0.2em", justifyItems: "end", color: theme.accent }}
              >
                <span className="inline-flex items-center" style={{ gridArea: "1 / 1", gap: 7, opacity: copied ? 0 : 1, transition: "opacity .25s ease" }}>
                  <Copy className="h-3.5 w-3.5" />
                  {copyLabel}
                </span>
                <span className="inline-flex items-center" style={{ gridArea: "1 / 1", gap: 7, opacity: copied ? 1 : 0, transition: "opacity .25s ease" }}>
                  <Check className="h-3.5 w-3.5" />
                  {copiedLabel}
                </span>
              </span>
            </button>
            <span className="sr-only" aria-live="polite">
              {copied ? copiedLabel : ""}
            </span>
          </li>
        );
      })}
    </ul>
  );
};

export default GiftDetails;
