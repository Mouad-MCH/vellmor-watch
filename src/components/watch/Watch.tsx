import { useId } from "react";
import { Bezel, CaseTop, CASE_R, Crown, Crystal, Defs, Dial, Gears, Hands, Plate, Bridge, Strap } from "./parts";

/** The assembled watch, seen from the front. */
export function Watch({ straps = true, className }: { straps?: boolean; className?: string }) {
  const p = "w" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg
      className={className}
      viewBox={straps ? "-230 -370 460 740" : "-230 -240 460 480"}
      role="img"
      aria-label="Skeleton automatic watch"
    >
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
