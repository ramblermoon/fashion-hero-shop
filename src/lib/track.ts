export type TrackEvent = "widget_view" | "field_focus" | "submit_click";

interface TrackEntry {
  event: TrackEvent;
  payload: Record<string, unknown>;
  ts: number;
}

declare global {
  interface Window {
    __fitAdviceEvents?: TrackEntry[];
  }
}

export function track(event: TrackEvent, payload: Record<string, unknown> = {}): void {
  const entry: TrackEntry = { event, payload, ts: Date.now() };
  console.log("[track]", event, payload);
  if (typeof window !== "undefined") {
    (window.__fitAdviceEvents ??= []).push(entry);
  }
}
