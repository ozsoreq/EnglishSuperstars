"use client";
/**
 * b/d Detective (look-alike letters): hear a word, then pick the letter it
 * starts with. The two letters look like mirror images, so the child has to
 * listen — matching shapes isn't enough.
 */
import { AnimatePresence, m as motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { sayWord } from "@/lib/audio";
import { DETECTIVE_WORDS } from "@/lib/content/words";
import { useDebug } from "@/lib/debug";
import { L } from "@/lib/lines";
import { lunaSay } from "@/lib/luna";
import { En } from "../En";
import { Picture } from "../Picture";
import { Pips, SpeakerButton, cheer, nudge, shuffle, usePrompt, useRounds, useTracker, wait, type GameProps } from "./shared";

const LETTERS = ["b", "d"] as const;
/** The word whose review schedule each letter feeds. */
const ANCHOR = { b: "ball", d: "dog" } as const;

export function Detective({ onDone }: GameProps) {
  const rounds = useMemo(() => {
    const pick = (l: "b" | "d") => shuffle(DETECTIVE_WORDS.filter((w) => w.letter === l)).slice(0, 3);
    return shuffle([...pick("b"), ...pick("d")]);
  }, []);
  const [found, setFound] = useState(false);
  const [wrong, setWrong] = useState<string | null>(null);
  const [reveal, setReveal] = useState(false);
  const busy = useRef(false);
  const tracker = useTracker();
  const qa = useDebug();
  const reduce = useReducedMotion();
  const { round, advance } = useRounds(rounds.length, () => onDone(tracker.result()));
  const roundRef = useRef(round);
  roundRef.current = round;
  const target = rounds[round];

  useEffect(() => {
    setFound(false);
    setReveal(false);
    busy.current = false;
  }, [round]);
  const hear = () => void (target && sayWord(target.en));
  usePrompt(round, rounds.length, hear);

  const choose = async (letter: "b" | "d", el: HTMLElement) => {
    const mine = round;
    if (busy.current || !target || roundRef.current !== mine) return;
    const wordId = ANCHOR[target.letter];
    if (letter === target.letter) {
      busy.current = true;
      setFound(true);
      cheer(el, wordId);
      tracker.finish(`${round}`, { wordId, shown: reveal });
      await sayWord(target.en);
      await wait(700);
      advance(mine);
      return;
    }
    setWrong(letter);
    setTimeout(() => setWrong(null), 450);
    const misses = tracker.miss(`${round}`);
    nudge(wordId, misses);
    if (misses >= 2) setReveal(true);
    if ((await lunaSay(misses === 1 ? L.detectiveHint() : L.detectiveShow())) && roundRef.current === mine) hear();
  };

  if (!target) return null;

  return (
    <div className="flex h-full flex-col items-center gap-5">
      <Pips done={round} total={rounds.length} />
      <AnimatePresence mode="wait">
        <motion.div
          key={round}
          className="chunky flex h-44 w-72 max-w-full flex-col items-center justify-center gap-2 bg-cream text-night-deep"
          initial={reduce ? false : { scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <Picture pic={target.pic} size={92} />
          {/* The written word, with its first letter missing until it's found. */}
          <En className="text-4xl font-bold">
            <span className={found ? "text-[#5b4bc4]" : "text-night-deep/35"}>{found ? target.letter : "_"}</span>
            {target.en.slice(1)}
          </En>
        </motion.div>
      </AnimatePresence>
      <SpeakerButton onClick={hear} />
      <div className="flex gap-6" dir="ltr">
        {LETTERS.map((l) => {
          const right = l === target.letter;
          return (
            <motion.button
              key={l}
              type="button"
              onClick={(e) => choose(l, e.currentTarget)}
              whileTap={{ scale: 0.9 }}
              animate={{ x: wrong === l ? [0, -10, 10, -6, 6, 0] : 0, scale: reveal && right && !reduce ? [1, 1.08, 1] : 1 }}
              transition={reveal && right ? { duration: 0.8, repeat: Infinity } : { duration: 0.4 }}
              className="relative flex flex-col items-center"
              aria-label={`האות ${l}`}
              data-qa={qa ? (right ? "answer" : "wrong") : undefined}
            >
              <span
                className="grid h-32 w-32 place-items-center rounded-full border-8 border-lavender bg-cream"
                style={{ boxShadow: reveal && right ? "0 0 32px 8px #FFC53D" : undefined }}
              >
                <En className="font-bold text-night-deep">
                  <span style={{ fontSize: 72, lineHeight: 1 }}>{l}</span>
                </En>
              </span>
              <span className="-mt-1 h-10 w-4 rounded-full bg-[#8b6b4a]" />
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
