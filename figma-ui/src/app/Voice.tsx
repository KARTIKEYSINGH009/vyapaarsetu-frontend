import { useEffect, useRef, useState } from "react";
import type { Recognizer } from "tinyasr-web";
import { Modal } from "./ui";
import { Mic, Square } from "lucide-react";
export const languages: Record<string, string> = {
  English: "en",
  Hindi: "hi-Deva",
  Marathi: "mr-Deva",
  Tamil: "ta",
  Telugu: "te",
  Bengali: "bn",
  Gujarati: "gu",
};
const numeric =
  /\p{Nd}+(?:[,.]\p{Nd}+)*|\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|lakh|million|crore)\b/giu;
export default function Voice({
  language,
  story = false,
  numberKeys = [],
  onText,
  onBusy,
}: {
  language: string;
  story?: boolean;
  numberKeys?: string[];
  onText: (s: string, fields?: Record<string, string>) => void;
  onBusy: (b: boolean) => void;
}) {
  const [status, show] = useState(""),
    [transcript, set] = useState(""),
    [values, edit] = useState<string[]>([]),
    [kinds, assign] = useState<string[]>([]),
    [error, fail] = useState("");
  const labels: Record<string, string> = {
    quantity: "Quantity",
    ceiling: "Private ceiling (₹)",
    price: "Unit price (₹)",
    other: "Transcript only",
  };
  function confirm() {
    const fields: Record<string, string> = {};
    for (const [i, value] of values.entries()) {
      const kind = kinds[i];
      if (!value.trim()) return fail("Check each number or cancel to type instead.");
      if (kind === "other") continue;
      if (fields[kind]) return fail("Choose one number for each field.");
      const n = value.replaceAll(",", "").trim();
      if (
        !(kind === "quantity" ? /^[1-9]\d{0,8}$/ : /^\d{1,10}(?:\.\d{1,2})?$/).test(n) ||
        Number(n) <= 0
      )
        return fail(
          "Enter a positive quantity in whole digits or a price with up to two decimal places.",
        );
      fields[kind] = n;
    }
    let index = 0;
    onText(
      transcript.replace(numeric, () => values[index++].trim()),
      fields,
    );
    clear();
    show("Transcript ready for editing.");
  }
  const active = useRef<Recognizer | null>(null),
    parts = useRef<string[]>([]),
    abort = useRef<AbortController | null>(null);
  const listening = status === "Listening",
    busy = !!abort.current;
  useEffect(
    () => () => {
      abort.current?.abort();
      void active.current?.stop();
    },
    [],
  );
  function unavailable() {
    void active.current?.stop();
    active.current = null;
    abort.current = null;
    show("Voice unavailable, type instead.");
    onBusy(false);
  }
  async function record() {
    if (listening && active.current) {
      show("Transcribing…");
      try {
        await active.current.stop();
      } catch {
        unavailable();
        return;
      }
      if (!abort.current || abort.current.signal.aborted) return;
      active.current = null;
      abort.current = null;
      const text = parts.current.join(" ").trim(),
        nums = text.match(numeric) || [];
      if (nums.length) {
        set(text);
        edit(nums);
        assign(nums.map(() => "other"));
        fail("");
        show("Check the numbers before using this text.");
      } else {
        if (text) onText(text);
        show(text ? "Transcript ready for editing." : "No words heard. Try again or type instead.");
        onBusy(false);
      }
      return;
    }
    if (busy) return;
    const controller = new AbortController();
    abort.current = controller;
    onBusy(true);
    show("Preparing voice…");
    parts.current = [];
    try {
      const { createRecognizer, wordsToText } = await import("tinyasr-web");
      const mic = await createRecognizer({
        lang: languages[language],
        signal: controller.signal,
        onProgress: (p) => {
          if (p.phase === "download") show(`Downloading ${language} pack · about 35 MB…`);
        },
      });
      if (controller.signal.aborted) return;
      active.current = mic;
      mic.on("final", (words) => parts.current.push(wordsToText(words)));
      mic.on("error", () => {
        if (!controller.signal.aborted) unavailable();
      });
      await mic.start();
      if (controller.signal.aborted) {
        await mic.stop();
        return;
      }
      show("Listening");
    } catch {
      if (!controller.signal.aborted) unavailable();
    }
  }
  function clear() {
    abort.current?.abort();
    abort.current = null;
    void active.current?.stop();
    active.current = null;
    set("");
    edit([]);
    onBusy(false);
    show("");
  }
  return (
    <>
      <button
        type="button"
        className={story ? "mic speak" : "icon mic"}
        aria-label={listening ? "Stop listening" : "Use voice"}
        title={listening ? "Stop listening" : `TinyASR · ${language} · about 35 MB on first use`}
        onClick={record}
        disabled={!!transcript || (busy && !listening)}
      >
        {listening ? <Square size={18} fill="currentColor" /> : <Mic size={20} />}
        {story && (listening ? "Stop" : "Speak")}
      </button>
      {transcript ? (
        <Modal title="Confirm numbers" close={clear}>
          <p>{transcript}</p>
          <small>
            Check or edit each number before using it. Only assign a field if you’re sure.
          </small>
          {values.map((n, i) => (
            <div className="row numberRow" key={i}>
              <input
                aria-label={`Number ${i + 1}`}
                value={n}
                onChange={(e) => edit(values.map((v, j) => (i === j ? e.target.value : v)))}
              />
              <select
                aria-label={`Meaning of number ${i + 1}`}
                value={kinds[i]}
                onChange={(e) => assign(kinds.map((v, j) => (i === j ? e.target.value : v)))}
              >
                {["other", ...numberKeys].map((k) => (
                  <option value={k} key={k}>
                    {labels[k]}
                  </option>
                ))}
              </select>
            </div>
          ))}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button type="button" className="btn primary" onClick={confirm}>
            Confirm numbers
          </button>
          <button type="button" onClick={clear}>
            Cancel
          </button>
        </Modal>
      ) : (
        status && (
          <div className="voiceNote" role="status">
            {status}
            {busy && (
              <button type="button" onClick={clear}>
                Cancel
              </button>
            )}
          </div>
        )
      )}
    </>
  );
}
