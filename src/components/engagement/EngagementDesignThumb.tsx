import { EngagementDesign, resolveFont, resolvePalette } from "@/lib/engagementDesign";

/** A small drawn invitation card that shows a design's colours and names font. */
const EngagementDesignThumb = ({ design }: { design: EngagementDesign }) => {
  const palette = resolvePalette(design);
  const font = resolveFont(design);
  return (
    <div className="flex h-full w-full items-center justify-center" style={{ background: palette.soft }} aria-hidden>
      <div
        className="flex h-[78%] aspect-[5/6] flex-col items-center justify-center rounded-md px-3 text-center shadow-lg transition-transform duration-500 group-hover:scale-105"
        style={{ background: palette.background, color: palette.accent }}
      >
        <div
          className="flex h-full w-full flex-col items-center justify-center"
          style={design.framed ? { border: `1px solid ${palette.accent}`, margin: 8, padding: 6 } : undefined}
        >
          <span style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 9, letterSpacing: "0.25em", textTransform: "uppercase", color: palette.text, opacity: 0.75 }}>
            The engagement of
          </span>
          <span
            className="mt-1.5"
            style={{
              fontFamily: font.family,
              fontStyle: font.italic ? "italic" : "normal",
              fontWeight: font.weight,
              letterSpacing: font.tracking,
              fontSize: font.id === "script" ? 26 : font.id === "classic" ? 14 : 19,
              lineHeight: 1.2,
            }}
          >
            Maya &amp; Karim
          </span>
          <span className="my-2 block h-px w-8" style={{ background: palette.accent }} />
          <span style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 11, color: palette.text }}>Save the date</span>
        </div>
      </div>
    </div>
  );
};

export default EngagementDesignThumb;
