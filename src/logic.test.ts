import { describe, expect, it } from "vitest";
import { alternatives, checkAnswer, levenshtein } from "./answers";
import { parseBulk } from "./components/BulkAdd";
import { cleanMeanings, meaningText, meaningsOf, sharesMeaning } from "./meanings";
import { buildQueue, distractors } from "./session";
import { MAX_BOX, pickSessionWords, review } from "./srs";
import { addDays, applyFreezes, awardXp, currentStreak } from "./streak";
import type { Progress, Word } from "./types";

const DAY = 86_400_000;

function word(id: string, patch: Partial<Word> = {}): Word {
  return {
    id,
    courseId: "c",
    source: `källa ${id}`,
    target: `mål ${id}`,
    romanization: "",
    notes: "",
    tags: [],
    createdAt: 0,
    box: 0,
    due: 0,
    correct: 0,
    wrong: 0,
    ...patch,
  };
}

function progress(patch: Partial<Progress> = {}): Progress {
  return { xpByDay: {}, goalDays: [], frozenDays: [], freezes: 0, longestStreak: 0, totalXp: 0, sessions: 0, ...patch };
}

describe("checkAnswer", () => {
  it("ignores case, punctuation and surrounding space", () => {
    expect(checkAnswer("  God Morgon! ", ["god morgon"]).verdict).toBe("correct");
  });

  it("accepts any listed alternative and the romanization", () => {
    expect(checkAnswer("fordon", ["bil / fordon"]).verdict).toBe("correct");
    expect(checkAnswer("nǐ hǎo", ["你好", "nǐ hǎo"]).verdict).toBe("correct");
    expect(checkAnswer("你好", ["你好", "nǐ hǎo"]).verdict).toBe("correct");
  });

  it("accepts a phrase containing a comma when typed in full", () => {
    expect(checkAnswer("nej tack", ["nej, tack"]).verdict).toBe("correct");
  });

  it("treats missing tone marks or tone numbers as almost correct", () => {
    expect(checkAnswer("ni hao", ["nǐ hǎo"]).verdict).toBe("almost");
    expect(checkAnswer("nei5 hou2", ["néih hóu", "nei hou"]).verdict).toBe("almost");
  });

  it("forgives one typo in longer words but not in short ones", () => {
    expect(checkAnswer("sköldpada", ["sköldpadda"]).verdict).toBe("almost");
    expect(checkAnswer("hand", ["hund"]).verdict).toBe("wrong");
  });

  it("rejects empty and unrelated answers", () => {
    expect(checkAnswer("   ", ["hund"]).verdict).toBe("wrong");
    expect(checkAnswer("katt", ["hund"]).verdict).toBe("wrong");
  });
});

describe("alternatives", () => {
  it("offers the form without a parenthetical", () => {
    expect(alternatives("hund (djur)")).toContain("hund");
  });
});

describe("levenshtein", () => {
  it("counts edits", () => {
    expect(levenshtein("kitten", "sitting")).toBe(3);
    expect(levenshtein("", "abc")).toBe(3);
    expect(levenshtein("same", "same")).toBe(0);
  });
});

describe("review", () => {
  it("promotes on a correct answer and pushes the due date out", () => {
    const next = review(word("a"), true, 1000);
    expect(next.box).toBe(1);
    expect(next.due).toBe(1000 + DAY);
    expect(next.correct).toBe(1);
  });

  it("resets to the first box on a miss", () => {
    const next = review(word("a", { box: 4 }), false, 1000);
    expect(next.box).toBe(0);
    expect(next.due).toBe(1000);
    expect(next.wrong).toBe(1);
  });

  it("never goes past the last box", () => {
    expect(review(word("a", { box: MAX_BOX }), true, 0).box).toBe(MAX_BOX);
  });
});

describe("pickSessionWords", () => {
  it("puts overdue reviews before new words before upcoming ones", () => {
    const now = 10 * DAY;
    const words = [
      word("later", { lastReviewed: 1, due: now + DAY }),
      word("new"),
      word("due", { lastReviewed: 1, due: now - DAY }),
      word("overdue", { lastReviewed: 1, due: now - 5 * DAY }),
    ];
    expect(pickSessionWords(words, 4, now).map((w) => w.id)).toEqual(["overdue", "due", "new", "later"]);
    expect(pickSessionWords(words, 2, now).map((w) => w.id)).toEqual(["overdue", "due"]);
  });
});

describe("buildQueue", () => {
  const options = { length: 10, now: 0, playable: () => false };

  it("asks each word twice when the glossary is small", () => {
    const queue = buildQueue("typing", [word("a"), word("b"), word("c")], options);
    expect(queue).toHaveLength(6);
    expect(queue[2].word.id).not.toBe(queue[3].word.id);
  });

  it("only uses playable words for listening", () => {
    const words = [word("a"), word("b", { audioId: "x" })];
    const queue = buildQueue("listening", words, { ...options, playable: (w) => !!w.audioId });
    expect(queue.every((item) => item.word.id === "b")).toBe(true);
  });

  it("caps the session at the requested length", () => {
    const words = Array.from({ length: 30 }, (_, i) => word(String(i)));
    expect(buildQueue("lesson", words, options)).toHaveLength(10);
  });
});

describe("distractors", () => {
  it("skips the word itself and options with the same text", () => {
    const target = word("a", { source: "hej" });
    const pool = [target, word("b", { source: "Hej" }), word("c", { source: "tack" })];
    expect(distractors(target, pool, "source", 3).map((w) => w.id)).toEqual(["c"]);
  });
});

describe("several meanings", () => {
  const house = word("a", { source: "Hus", otherMeanings: ["Hem"], target: "su" });

  it("lists the main meaning first", () => {
    expect(meaningsOf(house)).toEqual(["Hus", "Hem"]);
    expect(meaningText(house)).toBe("Hus, Hem");
    expect(meaningsOf(word("b", { source: "Tack" }))).toEqual(["Tack"]);
  });

  it("accepts any of the meanings as a typed answer", () => {
    expect(checkAnswer("hem", meaningsOf(house)).verdict).toBe("correct");
    expect(checkAnswer("hus", meaningsOf(house)).verdict).toBe("correct");
    expect(checkAnswer("bil", meaningsOf(house)).verdict).toBe("wrong");
  });

  it("drops empty and repeated meanings", () => {
    expect(cleanMeanings([" Hus ", "", "hus", "Hem"])).toEqual(["Hus", "Hem"]);
    expect(cleanMeanings(["", "  "])).toEqual([]);
    expect(cleanMeanings(["hus; hem", "bostad；hus"])).toEqual(["hus", "hem", "bostad"]);
  });

  it("never offers a word with a shared meaning as a wrong answer", () => {
    const home = word("b", { source: "Hem", target: "su-lai" });
    const car = word("c", { source: "Bil", target: "sia" });
    expect(sharesMeaning(house, home)).toBe(true);
    expect(sharesMeaning(house, car)).toBe(false);
    expect(distractors(house, [house, home, car], "target", 3).map((w) => w.id)).toEqual(["c"]);
    expect(distractors(home, [house, home, car], "source", 3).map((w) => w.id)).toEqual(["c"]);
  });

  it("reads several meanings from a bulk line", () => {
    expect(parseBulk("hus / hem; su; su1\n; x\nbil; sia")).toEqual([
      { meanings: ["Hus", "Hem"], target: "Su", romanization: "su1", notes: "", tags: [] },
      { meanings: ["Bil"], target: "Sia", romanization: "", notes: "", tags: [] },
    ]);
  });
});

describe("streak", () => {
  const today = "2026-03-10";

  it("counts consecutive goal days and survives an unfinished today", () => {
    const p = progress({ goalDays: [addDays(today, -2), addDays(today, -1)] });
    expect(currentStreak(p, today)).toBe(2);
    expect(currentStreak({ ...p, goalDays: [...p.goalDays, today] }, today)).toBe(3);
  });

  it("breaks after a missed day", () => {
    expect(currentStreak(progress({ goalDays: [addDays(today, -2)] }), today)).toBe(0);
  });

  it("bridges a missed day with a freeze without counting it", () => {
    const p = applyFreezes(progress({ goalDays: [addDays(today, -3), addDays(today, -2)], freezes: 1 }), today);
    expect(p.freezes).toBe(0);
    expect(p.frozenDays).toEqual([addDays(today, -1)]);
    expect(currentStreak(p, today)).toBe(2);
  });

  it("does not spend freezes when the gap is too long to cover", () => {
    const p = progress({ goalDays: [addDays(today, -4)], freezes: 1 });
    expect(applyFreezes(p, today)).toBe(p);
  });

  it("marks the day once the goal is reached and tracks the longest streak", () => {
    let p = awardXp(progress(), 5, 10, today);
    expect(p.goalDays).toEqual([]);
    p = awardXp(p, 5, 10, today);
    expect(p.goalDays).toEqual([today]);
    expect(p.longestStreak).toBe(1);
    expect(p.totalXp).toBe(10);
  });

  it("awards a freeze on every seventh streak day", () => {
    const goalDays = [1, 2, 3, 4, 5, 6].map((n) => addDays(today, -n));
    const p = awardXp(progress({ goalDays }), 10, 10, today);
    expect(currentStreak(p, today)).toBe(7);
    expect(p.freezes).toBe(1);
  });
});
