import { useId } from "react";
import { Bezel, CaseTop, CASE_R, Crown, Crystal, Defs, Dial, Gears, Hands, Plate, Bridge, Strap } from "./parts";

/**
 * The assembled watch, seen from the front.
 * With `photo`, the body is the Blender still (public/watch/<id>.webp, rendered without hands)
 * and only the hands are SVG, so they still tick in real time.
 * Stills are orthographic: 8 Blender units over 1200 px, 1 unit = 100 SVG units, centred.
 */
export function Watch({ straps = true, className, photo }: { straps?: boolean; className?: string; photo?: string }) {
  const p = "w" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const viewBox = straps ? "-230 -370 460 740" : "-230 -240 460 480";

  if (photo) {
    return (
      <svg className={className} viewBox={viewBox} role="img" aria-label="Skeleton automatic watch">
        <Defs p={p} />
        <image href={photo} x={-800 / 3} y={-400} width={1600 / 3} height={800} />
        <Hands p={p} />
      </svg>
    );
  }

  return (
    <svg className={className} viewBox={viewBox} role="img" aria-label="Skeleton automatic watch">
      <Defs p={p} />
      {straps && (
        <>
          <Strap p={p} side="top" />
          <Strap p={p} side="bottom" />
        </>
      )}
      <CaseTop p={p} lugs />
      <g transform={`translate(${CASE_R - 4},0)`}>
        <Crown p={p} />
      </g>
      <Plate p={p} />
      <Bridge p={p} />
      <Gears p={p} />
      <Dial p={p} />
      <Hands p={p} />
      <Bezel p={p} />
      <Crystal p={p} />
    </svg>
  );
}
