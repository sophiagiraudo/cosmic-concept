/**
 * The single source of truth for the experience. A plain mutable object written by
 * the scroll reader (ScrollDirector) and read every frame by the 3D scene, so the
 * canvas never re-renders React. Coarse values (current chapter, active fragrance)
 * are also published to React through a tiny subscription.
 */

export const SCENES = ["silhouette", "form", "object", "collection", "notes", "closing"] as const;
export type SceneId = (typeof SCENES)[number];

export const SCENE_LABELS: Record<SceneId, string> = {
  silhouette: "Silhouette",
  form: "Matter",
  object: "Object",
  collection: "Collection",
  notes: "Notes",
  closing: "Together",
};

export interface StoryState {
  progress: Record<SceneId, number>;
  current: SceneId;
  /** continuous fragrance value through the collection, 0..count-1 */
  variant: number;
  /** fragrance whose notes are open in the notes scene */
  notesVariant: number;
  /** continuous notes stage 0..2 */
  notesStage: number;
  /** extra rotation from drag / rotate buttons, radians */
  spin: number;
  /** when the 2.0 trio was last tapped (performance.now() seconds; 0 = never) */
  trioSpin: number;
  /** how far the viewport has travelled into each fragrance article (0 at its top, 1 at its bottom) */
  steps: number[];
  reducedMotion: boolean;
  mobile: boolean;
}

export const story: StoryState = {
  progress: { silhouette: 0, form: 0, object: 0, collection: 0, notes: 0, closing: 0 },
  current: "silhouette",
  variant: 0,
  notesVariant: 0,
  notesStage: 0,
  spin: 0,
  trioSpin: 0,
  steps: [0, 0, 0],
  reducedMotion: false,
  mobile: false,
};

export interface UiSnapshot {
  current: SceneId;
  activeVariant: number;
  notesVariant: number;
  notesStage: number;
}

let snapshot: UiSnapshot = { current: "silhouette", activeVariant: 0, notesVariant: 0, notesStage: 0 };
const listeners = new Set<() => void>();

export function publish(next: UiSnapshot) {
  if (
    next.current === snapshot.current &&
    next.activeVariant === snapshot.activeVariant &&
    next.notesVariant === snapshot.notesVariant &&
    next.notesStage === snapshot.notesStage
  )
    return;
  snapshot = next;
  listeners.forEach((l) => l());
}

export const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const getSnapshot = () => snapshot;
const serverSnapshot: UiSnapshot = { current: "silhouette", activeVariant: 0, notesVariant: 0, notesStage: 0 };
export const getServerSnapshot = () => serverSnapshot;
