export type DvOverlayEntry = { war?: Record<string, number>; three: Record<string, number>; seasons: Record<string, number> };
export function withDvProjection<P extends { kind: string }>(player: P, dv: DvOverlayEntry | undefined, original: { kind: string } | undefined, baseYear: number): P;
