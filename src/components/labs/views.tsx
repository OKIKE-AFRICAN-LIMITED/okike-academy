"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Hash, Link2, Paperclip } from "lucide-react";
import {
  Choices,
  Field,
  Question,
  ResultNote,
  Select,
  nested,
  text,
  type LabViewProps,
} from "./shared";

// ---------------------------------------------------------------------------
// Class 1: Spot the problem
// ---------------------------------------------------------------------------

type SpotData = { scenes: { id: string; text: string; options: string[] }[] };

export function SpotView({ data, answers, setAnswer, results }: LabViewProps<SpotData>) {
  return (
    <div className="grid gap-4">
      {data.scenes.map((s, i) => (
        <Question key={s.id} title={`${i + 1}. ${s.text}`}>
          <p className="mb-2 text-[13px] text-[#595954]">What is the security problem?</p>
          <Choices name={`Scene ${i + 1}`} options={s.options} value={text(answers[s.id])} onChange={(v) => setAnswer(s.id, v)} />
          <ResultNote result={results?.[s.id]} />
        </Question>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Class 2: Hash it, break it
// ---------------------------------------------------------------------------

type HashData = {
  incidents: { id: string; text: string }[];
  categories: string[];
  message: string;
  messageHash: string;
  hashQuestion: { question: string; options: string[] };
};

async function sha256(textValue: string): Promise<string> {
  const bytes = new TextEncoder().encode(textValue);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function HashView({ data, answers, setAnswer, results }: LabViewProps<HashData>) {
  const changed = typeof answers.changedText === "string" ? answers.changedText : data.message;
  const changedHash = text(answers.changedHash);
  const [hashing, setHashing] = useState(false);

  async function runHash() {
    setHashing(true);
    try {
      setAnswer("changedHash", await sha256(changed));
    } finally {
      setHashing(false);
    }
  }

  return (
    <div className="grid gap-4">
      <h2 className="text-lg font-semibold text-[#0e0e0e]">Part 1: Which part of the CIA triad was hit?</h2>
      {data.incidents.map((inc, i) => (
        <Question key={inc.id} title={`${i + 1}. ${inc.text}`}>
          <Choices name={`Incident ${i + 1}`} options={data.categories} value={text(answers[inc.id])} onChange={(v) => setAnswer(inc.id, v)} inline />
          <ResultNote result={results?.[inc.id]} />
        </Question>
      ))}

      <h2 className="mt-4 text-lg font-semibold text-[#0e0e0e]">Part 2: Break a hash</h2>
      <Question title="Change exactly one character of this message, then press Hash.">
        <p className="text-[13px] text-[#595954]">Original message</p>
        <p className="mt-1 break-words rounded-lg bg-[#f4f4ef] px-3 py-2 text-sm">{data.message}</p>
        <p className="mt-3 text-[13px] text-[#595954]">Its SHA-256 hash</p>
        <p className="mt-1 break-all rounded-lg bg-[#f4f4ef] px-3 py-2 font-mono text-xs">{data.messageHash}</p>
        <label className="mt-4 block text-[13px] text-[#595954]" htmlFor="changed-text">
          Your changed message
        </label>
        <textarea
          id="changed-text"
          value={changed}
          onChange={(e) => {
            setAnswer("changedText", e.target.value.slice(0, 500));
            setAnswer("changedHash", "");
          }}
          rows={2}
          spellCheck={false}
          className="mt-1 w-full rounded-lg border border-[#d9d9d3] bg-white px-3 py-2 text-sm outline-none focus:border-[#0e0e0e]"
        />
        <button
          type="button"
          onClick={runHash}
          disabled={hashing}
          className="mt-2 inline-flex h-11 items-center gap-1.5 rounded-lg border border-[#e7e7e1] bg-white px-4 text-[13px] font-semibold sm:h-9 sm:px-3.5 hover:border-[#0e0e0e] disabled:opacity-60"
        >
          <Hash className="h-4 w-4" aria-hidden /> Hash
        </button>
        {changedHash ? (
          <>
            <p className="mt-3 text-[13px] text-[#595954]">Hash of your changed message</p>
            <p className="mt-1 break-all rounded-lg bg-[#0e0e0e] px-3 py-2 font-mono text-xs text-[#e3ee32]">{changedHash}</p>
          </>
        ) : null}
        <ResultNote result={results?.changedHash} />
      </Question>
      <Question title={data.hashQuestion.question}>
        <Choices name="Hash question" options={data.hashQuestion.options} value={text(answers.hashQuestion)} onChange={(v) => setAnswer("hashQuestion", v)} />
        <ResultNote result={results?.hashQuestion} />
      </Question>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Class 3: Risk register
// ---------------------------------------------------------------------------

type RiskData = { intro: string; risks: { id: string; text: string }[]; firstFix: { question: string } };

const SCORES = [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) }));

export function RiskView({ data, answers, setAnswer, results }: LabViewProps<RiskData>) {
  const scored = data.risks
    .map((r) => {
      const a = nested(answers, r.id);
      const l = Number(a.likelihood) || 0;
      const im = Number(a.impact) || 0;
      return { ...r, score: l * im };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);

  return (
    <div className="grid gap-4">
      <p className="rounded-xl bg-[#f4f4ef] p-4 text-sm leading-relaxed text-[#0e0e0e]">{data.intro}</p>
      {data.risks.map((r, i) => {
        const a = nested(answers, r.id);
        const set = (k: string, v: string) => setAnswer(r.id, { ...a, [k]: v });
        return (
          <Question key={r.id} title={`${i + 1}. ${r.text}`}>
            <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2">
              <Select label="Likelihood (1 to 5)" value={text(a.likelihood)} options={SCORES} onChange={(v) => set("likelihood", v)} />
              <Select label="Impact (1 to 5)" value={text(a.impact)} options={SCORES} onChange={(v) => set("impact", v)} />
            </div>
            <ResultNote result={results?.[`${r.id}:likelihood`]} />
            <ResultNote result={results?.[`${r.id}:impact`]} />
          </Question>
        );
      })}
      {scored.length > 0 ? (
        <div className="rounded-xl border border-[#e7e7e1] bg-white p-4">
          <p className="text-sm font-semibold">Your risk register (likelihood × impact)</p>
          <ol className="mt-2 grid gap-1 text-sm">
            {scored.map((r) => (
              <li key={r.id} className="flex justify-between gap-3">
                <span className="min-w-0 text-[#595954]">{r.text}</span>
                <span className="shrink-0 font-mono font-semibold">{r.score}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
      <Question title={data.firstFix.question}>
        <Select
          label="Pick one risk"
          value={text(answers.firstFix)}
          options={data.risks.map((r) => ({ value: r.id, label: r.text }))}
          onChange={(v) => setAnswer("firstFix", v)}
        />
        <ResultNote result={results?.firstFix} />
      </Question>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Class 4: Case files
// ---------------------------------------------------------------------------

type CasesData = { actors: string[]; motives: string[]; cases: { id: string; title: string; report: string }[] };

export function CasesView({ data, answers, setAnswer, results }: LabViewProps<CasesData>) {
  return (
    <div className="grid gap-4">
      {data.cases.map((c, i) => {
        const a = nested(answers, c.id);
        const set = (k: string, v: string) => setAnswer(c.id, { ...a, [k]: v });
        return (
          <Question key={c.id} title={`Case ${i + 1}: ${c.title}`}>
            <p className="mb-3 text-sm leading-relaxed text-[#595954]">{c.report}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Select label="Who did it?" value={text(a.actor)} options={data.actors.map((x) => ({ value: x, label: x }))} onChange={(v) => set("actor", v)} />
              <Select label="Why?" value={text(a.motive)} options={data.motives.map((x) => ({ value: x, label: x }))} onChange={(v) => set("motive", v)} />
            </div>
            <ResultNote result={results?.[`${c.id}:actor`]} />
            <ResultNote result={results?.[`${c.id}:motive`]} />
          </Question>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Class 6: Phishing inbox
// ---------------------------------------------------------------------------

type InboxEmail = {
  id: string;
  fromName: string;
  fromAddress: string;
  subject: string;
  time: string;
  body: string[];
  links: { text: string; href: string }[];
  attachment: string | null;
};

export function InboxView({ data, answers, setAnswer, results }: LabViewProps<{ emails: InboxEmail[] }>) {
  const [open, setOpen] = useState<string | null>(data.emails[0]?.id ?? null);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  return (
    <div className="grid gap-2">
      <p className="mb-2 text-sm text-[#595954]">
        Open each email and mark it Phishing or Safe. Press a link to see where it really goes; nothing is opened.
      </p>
      {data.emails.map((e) => {
        const isOpen = open === e.id;
        const verdict = text(answers[e.id]);
        return (
          <div key={e.id} className="rounded-xl border border-[#e7e7e1] bg-white">
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : e.id)}
              aria-expanded={isOpen}
              className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{e.fromName}</span>
                <span className="block truncate text-[13px] text-[#595954]">{e.subject}</span>
              </span>
              {verdict ? (
                <span className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${verdict === "phishing" ? "bg-[#fff5f5] text-[#b31f1f]" : "bg-[#f4f8d6] text-[#3d4207]"}`}>
                  {verdict === "phishing" ? "Phishing" : "Safe"}
                </span>
              ) : null}
              <span className="hidden shrink-0 whitespace-nowrap text-xs text-[#80807a] min-[400px]:inline">{e.time}</span>
            </button>
            {isOpen ? (
              <div className="border-t border-[#e7e7e1] px-4 py-4">
                <p className="break-all text-[13px] text-[#595954]">
                  From: <span className="font-medium text-[#0e0e0e]">{e.fromName}</span> &lt;
                  <span className="font-mono">{e.fromAddress}</span>&gt;
                </p>
                <div className="mt-3 grid gap-2 text-sm leading-relaxed">
                  {e.body.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
                {e.links.map((l, i) => {
                  const key = `${e.id}:${i}`;
                  return (
                    <div key={key} className="mt-3">
                      <button
                        type="button"
                        onClick={() => setRevealed((r) => ({ ...r, [key]: true }))}
                        className="inline-flex min-h-10 items-start gap-1.5 py-2 text-left text-sm font-semibold text-[#1d4ed8] underline"
                      >
                        <Link2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> <span className="break-words">{l.text}</span>
                      </button>
                      {revealed[key] ? (
                        <p className="mt-1 break-all rounded-lg bg-[#f4f4ef] px-3 py-1.5 font-mono text-xs">Goes to: {l.href}</p>
                      ) : null}
                    </div>
                  );
                })}
                {e.attachment ? (
                  <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#f4f4ef] px-3 py-1.5 text-[13px]">
                    <Paperclip className="h-4 w-4" aria-hidden /> {e.attachment}
                  </p>
                ) : null}
                <div className="mt-4 flex gap-2">
                  <Choices
                    name={`Verdict for ${e.subject}`}
                    options={["Phishing", "Safe"]}
                    value={verdict === "phishing" ? "Phishing" : verdict === "safe" ? "Safe" : ""}
                    onChange={(v) => setAnswer(e.id, v.toLowerCase())}
                    inline
                  />
                </div>
                <ResultNote result={results?.[e.id]} />
              </div>
            ) : results?.[e.id] && !results[e.id].correct ? (
              <p className="px-4 pb-3 text-[13px] text-[#b31f1f]">Not quite. Open it to see why.</p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Class 8: Layer sorter and packet reader
// ---------------------------------------------------------------------------

type LayersData = {
  layers: string[];
  items: { id: string; label: string }[];
  packet: { id: string; title: string; fields: [string, string][] }[];
  packetQuestion: { id: string; label: string };
};

export function LayersView({ data, answers, setAnswer, results }: LabViewProps<LayersData>) {
  const layerOptions = data.layers.map((name, i) => ({ value: String(i + 1), label: name }));
  const items = nested(answers, "items");
  const headers = nested(answers, "headers");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  return (
    <div className="grid gap-4">
      <h2 className="text-lg font-semibold">Part 1: Which OSI layer?</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {data.items.map((it) => (
          <div key={it.id} className="rounded-xl border border-[#e7e7e1] bg-white p-3">
            <Select label={it.label} value={text(items[it.id])} options={layerOptions} onChange={(v) => setAnswer("items", { ...items, [it.id]: v })} />
            <ResultNote result={results?.[`item:${it.id}`]} />
          </div>
        ))}
      </div>

      <h2 className="mt-4 text-lg font-semibold">Part 2: Read a captured packet</h2>
      <p className="text-sm text-[#595954]">This is one packet as a packet viewer shows it. Open each header, then say which layer it belongs to.</p>
      <div className="overflow-hidden rounded-xl border border-[#e7e7e1] bg-white font-mono text-[13px]">
        {data.packet.map((h) => (
          <div key={h.id} className="border-b border-[#e7e7e1] last:border-b-0">
            <button
              type="button"
              onClick={() => setExpanded((x) => ({ ...x, [h.id]: !x[h.id] }))}
              aria-expanded={!!expanded[h.id]}
              className="flex min-h-11 w-full items-center gap-2 px-3 py-2 text-left hover:bg-[#fafaf7]"
            >
              {expanded[h.id] ? <ChevronDown className="h-4 w-4" aria-hidden /> : <ChevronRight className="h-4 w-4" aria-hidden />}
              {h.title}
            </button>
            {expanded[h.id] ? (
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 bg-[#fafaf7] px-4 py-2 sm:gap-x-4 sm:px-9">
                {h.fields.map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-[#595954]">{k}:</dt>
                    <dd className="break-all">{v}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {data.packet.map((h) => (
          <div key={h.id} className="rounded-xl border border-[#e7e7e1] bg-white p-3">
            <Select label={`${h.title} header`} value={text(headers[h.id])} options={layerOptions} onChange={(v) => setAnswer("headers", { ...headers, [h.id]: v })} />
            <ResultNote result={results?.[`header:${h.id}`]} />
          </div>
        ))}
      </div>
      <Question>
        <Field label={data.packetQuestion.label} value={text(answers.dstPort)} onChange={(v) => setAnswer("dstPort", v)} inputMode="numeric" mono />
        <ResultNote result={results?.dstPort} />
      </Question>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Class 9: Subnet drills
// ---------------------------------------------------------------------------

type SubnetData = { ip: string; prefix: number; other: string; questions: { id: string; label: string }[] };

export function SubnetView({ data, answers, setAnswer, results }: LabViewProps<SubnetData>) {
  return (
    <div className="grid gap-4">
      <div className="rounded-xl bg-[#0e0e0e] p-5 text-white">
        <p className="text-[13px] text-white/70">Work out the subnet for</p>
        <p className="mt-1 break-all font-mono text-xl font-semibold text-[#e3ee32] sm:text-2xl">
          {data.ip}/{data.prefix}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {data.questions.map((q) => (
          <div key={q.id} className="rounded-xl border border-[#e7e7e1] bg-white p-4">
            {q.id === "same" ? (
              <>
                <p className="mb-2 text-sm font-medium">{q.label}</p>
                <Choices name={q.label} options={["Yes", "No"]} value={answers.same === "yes" ? "Yes" : answers.same === "no" ? "No" : ""} onChange={(v) => setAnswer("same", v.toLowerCase())} inline />
              </>
            ) : (
              <Field
                label={q.label}
                value={text(answers[q.id])}
                onChange={(v) => setAnswer(q.id, v)}
                placeholder={q.id === "hosts" ? "e.g. 62" : "e.g. 192.168.1.0"}
                inputMode={q.id === "hosts" ? "numeric" : "decimal"}
                mono
              />
            )}
            <ResultNote result={results?.[q.id]} />
          </div>
        ))}
      </div>
    </div>
  );
}
