"use client";
import { speakParts, type SpeechPart } from "./audio";
import { emit } from "./events";
import type { Line } from "./lines";

/**
 * Luna speaks a line from the catalog (src/lib/lines.ts): the caption shows
 * immediately and the voice plays Hebrew first, then English (Islands 1–3
 * are Hebrew-first). Resolves false if she was interrupted.
 */
export async function lunaSay(line: Line, opts: { englishFirst?: boolean } = {}): Promise<boolean> {
  emit("luna.say", { he: line.he, en: line.quiz ? undefined : line.en });
  const he: SpeechPart = { text: line.heSpeak ?? line.he ?? "", lang: "he" };
  const en: SpeechPart = { text: line.enSpeak ?? line.en ?? "", lang: "en" };
  return speakParts(opts.englishFirst ? [en, he] : [he, en]);
}

let intro: Promise<boolean> = Promise.resolve(true);

/** Introduce a game. Its first prompt waits for this with `introDone()`. */
export function lunaIntro(line: Line | null) {
  intro = line ? lunaSay(line) : Promise.resolve(true);
}

/**
 * Resolves when the game's introduction is over: true if it was heard to the
 * end, false if the child moved on (so the prompt shouldn't talk over them).
 */
export const introDone = () => intro;
