import { beforeEach, describe, expect, it, vi } from "vitest";

/** Fake device voice: each utterance takes 100 ms unless cancelled. */
function fakeDevice() {
  const log: string[] = [];
  let live: { u: { text: string; onend?: () => void }; t: ReturnType<typeof setTimeout> } | null = null;
  const synth = {
    get speaking() {
      return live !== null;
    },
    pending: false,
    getVoices: () => [{ name: "He", lang: "he-IL" }, { name: "En", lang: "en-US" }],
    speak(u: { text: string; onend?: () => void }) {
      log.push(`start ${u.text}`);
      live = {
        u,
        t: setTimeout(() => {
          live = null;
          log.push(`end ${u.text}`);
          u.onend?.();
        }, 100),
      };
    },
    cancel() {
      if (!live) return;
      clearTimeout(live.t);
      log.push(`cut ${live.u.text}`);
      const { u } = live;
      live = null;
      u.onend?.();
    },
  };
  return { log, synth };
}

let log: string[];
let audio: typeof import("./audio");
let luna: typeof import("./luna");

beforeEach(async () => {
  vi.resetModules();
  const d = fakeDevice();
  log = d.log;
  vi.stubGlobal("window", { speechSynthesis: d.synth });
  vi.stubGlobal(
    "SpeechSynthesisUtterance",
    class {
      constructor(public text: string) {}
    },
  );
  vi.stubGlobal("fetch", async () => ({ status: 501, ok: false }));
  audio = await import("./audio");
  luna = await import("./luna");
});

const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("one voice at a time", () => {
  it("says the parts of a line in order, without cutting any", async () => {
    expect(await luna.lunaSay({ he: "אחת", en: "test two" })).toBe(true);
    expect(log).toEqual(["start אחת", "end אחת", "start test two", "end test two"]);
  });

  it("silences the old line when a new one starts, and never resumes its second half", async () => {
    const first = luna.lunaSay({ he: "ישן", en: "old english" });
    await rest(30);
    expect(await luna.lunaSay({ he: "חדש" })).toBe(true);
    expect(await first).toBe(false);
    await rest(150);
    expect(log).toEqual(["start ישן", "cut ישן", "start חדש", "end חדש"]);
  });

  it("lets a game wait for its introduction to finish", async () => {
    luna.lunaIntro({ he: "הקדמה" });
    expect(await luna.introDone()).toBe(true);
    expect(log).toEqual(["start הקדמה", "end הקדמה"]);

    luna.lunaIntro({ he: "הקדמה ב" });
    const heard = luna.introDone();
    await rest(20);
    audio.stopSpeaking();
    expect(await heard).toBe(false);
  });
});

describe("captions", () => {
  it("don't give away the answer to a listening question", async () => {
    const { on } = await import("./events");
    const { L } = await import("./lines");
    const { WORDS } = await import("./content/words");
    const shown: (string | undefined)[] = [];
    on("luna.say", (c) => shown.push(c.en));
    for (const line of [L.countAsk(WORDS.four), L.firstSound("cat"), L.buildWord("bed")]) void luna.lunaSay(line);
    expect(shown).toEqual([undefined, undefined, undefined]);
  });
});
