"use client";

import { FRAMES, frameSrc, MODELS } from "./models";

/**
 * Frame sequences shared by the loader and the hero.
 * The first model loads first (the loader waits for it), then the others load one after another
 * in the background. Picking a model moves it to the front of the queue.
 */

export type SeqEntry = {
  images: HTMLImageElement[];
  silhouette: HTMLImageElement;
  loaded: number; // images (frames + silhouette) finished, ok or not
  total: number;
  started: boolean;
  done: Promise<void>;
  resolve: () => void;
};

const store = new Map<string, SeqEntry>();
const listeners = new Set<(dir: string) => void>();
let queue: string[] = [];
let running = false;
let begun = false;

/** The entry for a sequence (created on first use, nothing is downloaded until it is loaded) */
export function getSeq(dir: string): SeqEntry {
  let e = store.get(dir);
  if (!e) {
    let resolve!: () => void;
    const done = new Promise<void>((r) => (resolve = r));
    e = { images: [], silhouette: new Image(), loaded: 0, total: FRAMES + 1, started: false, done, resolve };
    store.set(dir, e);
  }
  return e;
}

/** Called each time any image of `dir` finishes */
export function onSeqProgress(fn: (dir: string) => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

function start(dir: string) {
  const e = getSeq(dir);
  if (e.started) return e.done;
  e.started = true;
  const tick = () => {
    e.loaded++;
    listeners.forEach((fn) => fn(dir));
    if (e.loaded >= e.total) e.resolve();
  };
  e.silhouette.onload = e.silhouette.onerror = tick;
  e.silhouette.src = `/hero/${dir}/silhouette.png`;
  for (let i = 0; i < FRAMES; i++) {
    const img = new Image();
    img.decoding = "async";
    img.onload = img.onerror = tick;
    img.src = frameSrc(dir, i);
    e.images.push(img);
  }
  return e.done;
}

async function pump() {
  if (running) return;
  running = true;
  while (queue.length) {
    const dir = queue.shift()!;
    await start(dir);
  }
  running = false;
}

/** Start loading every sequence, the first model first. Safe to call more than once. */
export function beginPreload() {
  if (begun || typeof window === "undefined") return;
  begun = true;
  queue = MODELS.map((m) => m.seq.dir);
  pump();
}

/** Start a sequence now, beside the background queue (the user picked it) */
export function prioritise(dir: string) {
  queue = queue.filter((d) => d !== dir);
  return start(dir);
}

/* The loader resolves this when the site is revealed; the hero starts its intro then */
let revealResolve!: () => void;
export const revealed = new Promise<void>((r) => (revealResolve = r));
export const reveal = () => revealResolve();
