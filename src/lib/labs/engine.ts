// Builds each learner's own version of a lab and marks their answers.
// Runs on the server only: the browser gets questions, never the answer key.

import crypto from "crypto";
import { getLabInfo, passMark, type LabId, type LabItemResult, type LabResult } from "./catalog";
import {
  ACTORS,
  CASES,
  EMAILS,
  FIRST_FIX,
  HASH_MESSAGES,
  INCIDENTS,
  LAB_HOSTS,
  LAYER_ITEMS,
  LAYER_NAMES,
  MOTIVES,
  NORMAL_PROCESSES,
  ODD_PROCESSES,
  RISKS,
  SCENES,
  SHOP_INTRO,
  type Cia,
} from "./content";
import { int, makeRng, pick, sample, shuffle, type Rng } from "./random";

// ---------------------------------------------------------------------------
// Seeds
// ---------------------------------------------------------------------------

function labSecret(): string {
  // LABS_SECRET is optional; falling back to the database token keeps seeds private
  // without another setting. The last fallback is only used in local dev.
  return (
    process.env.LABS_SECRET?.trim() ||
    process.env.TURSO_AUTH_TOKEN?.trim() ||
    "okike-labs-local-dev"
  );
}

function hmac(parts: string[]): Buffer {
  return crypto.createHmac("sha256", labSecret()).update(parts.join("|")).digest();
}

/** Same user + lab + round always gives the same version of the lab. */
export function labSeed(userId: string, labId: string, round = 0): number {
  return hmac([userId, labId, String(round)]).readUInt32BE(0);
}

function flagFor(userId: string, labId: string): string {
  return `OKIKE{${hmac([userId, labId, "flag"]).toString("hex").slice(0, 10)}}`;
}

export function sha256Hex(text: string): string {
  return crypto.createHash("sha256").update(text, "utf8").digest("hex");
}

// ---------------------------------------------------------------------------
// Answer helpers
// ---------------------------------------------------------------------------

type Answers = Record<string, unknown>;

function asText(v: unknown): string {
  return typeof v === "string" ? v.trim().slice(0, 500) : "";
}

function asInt(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isInteger(n) ? n : null;
}

function normIp(v: unknown): string {
  return asText(v).replace(/\s+/g, "");
}

function result(items: LabItemResult[]): LabResult {
  const score = items.filter((i) => i.correct).length;
  const maxScore = items.length;
  return { score, maxScore, passed: score >= passMark(maxScore), items };
}

// ---------------------------------------------------------------------------
// Class 1: Spot the problem
// ---------------------------------------------------------------------------

function buildSpot(rng: Rng) {
  const scenes = sample(rng, SCENES, 8);
  return scenes.map((s) => ({ id: s.id, text: s.text, options: shuffle(rng, s.options) }));
}

function markSpot(rng: Rng, answers: Answers): LabItemResult[] {
  const scenes = sample(rng, SCENES, 8);
  return scenes.map((s) => {
    const correct = asText(answers[s.id]) === s.options[0];
    return { id: s.id, correct, feedback: s.explanation };
  });
}

// ---------------------------------------------------------------------------
// Class 2: Hash it, break it
// ---------------------------------------------------------------------------

function hashParts(rng: Rng) {
  const incidents = sample(rng, INCIDENTS, 10);
  const message = pick(rng, HASH_MESSAGES);
  return { incidents, message };
}

function buildHash(rng: Rng) {
  const { incidents, message } = hashParts(rng);
  return {
    incidents: incidents.map((i) => ({ id: i.id, text: i.text })),
    categories: ["Confidentiality", "Integrity", "Availability"] as Cia[],
    message,
    messageHash: sha256Hex(message),
    hashQuestion: {
      question: "When you changed one character, what happened to the hash?",
      options: [
        "It changed completely",
        "Only one character of the hash changed",
        "It stayed the same",
      ],
    },
  };
}

/** True when b is a with exactly one character swapped for a different one. */
function oneCharChanged(a: string, b: string): boolean {
  const x = Array.from(a);
  const y = Array.from(b);
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) diff++;
  return diff === 1;
}

function markHash(rng: Rng, answers: Answers): LabItemResult[] {
  const { incidents, message } = hashParts(rng);
  const items: LabItemResult[] = incidents.map((i) => ({
    id: i.id,
    correct: asText(answers[i.id]) === i.answer,
    feedback: `${i.answer}. ${i.why}`,
  }));
  const changed = typeof answers.changedText === "string" ? answers.changedText.slice(0, 500) : "";
  const changedHash = asText(answers.changedHash).toLowerCase();
  const textOk = oneCharChanged(message, changed);
  const hashOk = textOk && changedHash === sha256Hex(changed);
  items.push({
    id: "changedHash",
    correct: hashOk,
    feedback: !textOk
      ? "Change exactly one character of the message (same length), then hash it."
      : hashOk
        ? "Your new hash matches the changed message. Anyone holding the original hash can tell the message was altered."
        : "The hash you sent doesn't match your changed message. Press Hash again after editing.",
  });
  items.push({
    id: "hashQuestion",
    correct: asText(answers.hashQuestion) === "It changed completely",
    feedback: "A one-character change gives a completely different hash. That's what makes hashes good at proving integrity.",
  });
  return items;
}

// ---------------------------------------------------------------------------
// Class 3: Risk register
// ---------------------------------------------------------------------------

function buildRisk(rng: Rng) {
  return {
    intro: SHOP_INTRO,
    risks: shuffle(rng, RISKS).map((r) => ({ id: r.id, text: r.text })),
    firstFix: { question: FIRST_FIX.question },
  };
}

function inRange(v: number | null, [lo, hi]: [number, number]) {
  return v !== null && v >= lo && v <= hi;
}

function markRisk(rng: Rng, answers: Answers): LabItemResult[] {
  const order = shuffle(rng, RISKS);
  const items: LabItemResult[] = [];
  for (const r of order) {
    const a = (answers[r.id] ?? {}) as Record<string, unknown>;
    const l = asInt(a.likelihood);
    const i = asInt(a.impact);
    items.push({
      id: `${r.id}:likelihood`,
      correct: inRange(l, r.likelihood),
      feedback: `Likelihood ${r.likelihood[0]} to ${r.likelihood[1]} is reasonable. ${r.why}`,
    });
    items.push({
      id: `${r.id}:impact`,
      correct: inRange(i, r.impact),
      feedback: `Impact ${r.impact[0]} to ${r.impact[1]} is reasonable.`,
    });
  }
  items.push({
    id: "firstFix",
    correct: FIRST_FIX.accepted.includes(asText(answers.firstFix)),
    feedback: FIRST_FIX.why,
  });
  return items;
}

// ---------------------------------------------------------------------------
// Class 4: Case files
// ---------------------------------------------------------------------------

function buildCases(rng: Rng) {
  return {
    actors: [...ACTORS],
    motives: [...MOTIVES],
    cases: sample(rng, CASES, 5).map((c) => ({ id: c.id, title: c.title, report: c.report })),
  };
}

function markCases(rng: Rng, answers: Answers): LabItemResult[] {
  const cases = sample(rng, CASES, 5);
  const items: LabItemResult[] = [];
  for (const c of cases) {
    const a = (answers[c.id] ?? {}) as Record<string, unknown>;
    items.push({ id: `${c.id}:actor`, correct: asText(a.actor) === c.actor, feedback: `${c.actor}. ${c.clue}` });
    items.push({ id: `${c.id}:motive`, correct: asText(a.motive) === c.motive, feedback: `Motive: ${c.motive}.` });
  }
  return items;
}

// ---------------------------------------------------------------------------
// Class 5: Find the odd process (practice terminal, Windows-style)
// ---------------------------------------------------------------------------

export interface FakeFile {
  /** Full Windows-style path, e.g. C:\Users\student\notes.txt */
  path: string;
  content: string;
}

function oddParts(rng: Rng) {
  const odd = pick(rng, ODD_PROCESSES);
  const pid = int(rng, 4100, 9800);
  return { odd, pid };
}

function buildOdd(rng: Rng, flag: string) {
  const { odd, pid } = oddParts(rng);
  let nextPid = 4;
  const procs = NORMAL_PROCESSES.map((p) => {
    const row = { pid: nextPid, ...p };
    nextPid += int(rng, 300, 1400);
    return row;
  });
  const all = shuffle(rng, [...procs.slice(1), { pid, name: odd.name, path: `${odd.folder}\\${odd.name}`, user: "student", mem: int(rng, 3000, 9000) }]);
  all.unshift(procs[0]);

  const startup = shuffle(rng, [
    { name: "SecurityHealth", command: "C:\\Windows\\System32\\SecurityHealthSystray.exe" },
    { name: "OneDrive", command: "\"C:\\Program Files\\Microsoft OneDrive\\OneDrive.exe\" /background" },
    { name: "RealtekAudio", command: "C:\\Program Files\\Realtek\\Audio\\RtkAudUService64.exe" },
    { name: "SystemCache", command: `${odd.folder}\\${odd.name} -silent` },
  ]);

  const files: FakeFile[] = [
    { path: "C:\\Users\\student\\Documents\\assignment.docx", content: "(Word document) Class 5 assignment: write 200 words on how malware spreads." },
    { path: "C:\\Users\\student\\Documents\\todo.txt", content: "- finish assignment\n- buy data bundle\n- PC is slow lately?? fan always loud" },
    { path: "C:\\Users\\student\\Downloads\\free_movies_2027.zip", content: "(zip archive) Downloaded from a pop-up advert last week." },
    { path: "C:\\Users\\student\\Downloads\\setup_logs.txt", content: "Installed free_movies_player.exe ... done\nCopied helper to user folder ... done\nAdded to startup ... done" },
    { path: "C:\\Users\\student\\Desktop\\readme.txt", content: "Welcome to the practice PC. Type 'help' to see the commands." },
    { path: "C:\\Windows\\System32\\drivers\\etc\\hosts", content: "127.0.0.1  localhost" },
    { path: `${odd.folder}\\${odd.name}`, content: "(program file) MZ...This program cannot be run in DOS mode..." },
    { path: `${odd.folder}\\config.ini`, content: `[client]\nserver=203.0.113.77\nport=4444\nbeacon_minutes=5\nid=${flag}` },
    { path: `${odd.folder}\\keys.log`, content: "(empty)" },
  ];

  return {
    computerName: "PRACTICE-PC",
    processes: all,
    startup,
    files,
    questions: [
      { id: "process", label: "Name of the suspicious process (e.g. something.exe)" },
      { id: "flag", label: "The flag hidden in that program's folder (looks like OKIKE{...})" },
    ],
  };
}

function markOdd(rng: Rng, answers: Answers, flag: string): LabItemResult[] {
  const { odd } = oddParts(rng);
  return [
    {
      id: "process",
      correct: asText(answers.process).toLowerCase() === odd.name.toLowerCase(),
      feedback: `The odd one is ${odd.name}: ${odd.hint}, and it starts itself at login.`,
    },
    {
      id: "flag",
      correct: asText(answers.flag) === flag,
      feedback: "The flag sits in config.ini next to the program, along with the server it reports to. That's how analysts find out where stolen data goes.",
    },
  ];
}

// ---------------------------------------------------------------------------
// Class 6: Phishing inbox
// ---------------------------------------------------------------------------

function inboxEmails(rng: Rng) {
  const phish = EMAILS.filter((e) => e.phishing);
  const safe = EMAILS.filter((e) => !e.phishing);
  return shuffle(rng, [...sample(rng, phish, 7), ...sample(rng, safe, 5)]);
}

function buildInbox(rng: Rng) {
  return {
    emails: inboxEmails(rng).map((e) => ({
      id: e.id,
      fromName: e.fromName,
      fromAddress: e.fromAddress,
      subject: e.subject,
      time: e.time,
      body: e.body,
      links: e.links,
      attachment: e.attachment ?? null,
    })),
  };
}

function markInbox(rng: Rng, answers: Answers): LabItemResult[] {
  return inboxEmails(rng).map((e) => {
    const said = asText(answers[e.id]);
    return {
      id: e.id,
      correct: said === (e.phishing ? "phishing" : "safe"),
      feedback: `${e.phishing ? "Phishing" : "Safe"}. ${e.reason}`,
    };
  });
}

// ---------------------------------------------------------------------------
// Class 7: Packet journey (practice terminal)
// ---------------------------------------------------------------------------

function netParts(rng: Rng) {
  const third = int(rng, 0, 20) * 10 + int(rng, 0, 9);
  const host = int(rng, 20, 220);
  const ip = `192.168.${third}.${host}`;
  const gateway = `192.168.${third}.1`;
  const target = pick(rng, LAB_HOSTS);
  const targetIp = `10.${int(rng, 10, 250)}.${int(rng, 0, 255)}.${int(rng, 2, 250)}`;
  const hops = int(rng, 5, 11);
  const pingHost = pick(rng, LAB_HOSTS.filter((h) => h !== target));
  const pingIp = `10.${int(rng, 10, 250)}.${int(rng, 0, 255)}.${int(rng, 2, 250)}`;
  const lost = int(rng, 1, 2);
  const times = Array.from({ length: 4 }, () => int(rng, 18, 90));
  const hopIps = Array.from({ length: hops - 2 }, () => `${int(rng, 41, 197)}.${int(rng, 0, 255)}.${int(rng, 0, 255)}.${int(rng, 1, 254)}`);
  const hopTimes: number[] = [];
  for (let i = 0, t = 1; i < hops; i++) {
    t += int(rng, 2, 9);
    hopTimes.push(t);
  }
  const mac = Array.from({ length: 6 }, () => int(rng, 0, 255).toString(16).padStart(2, "0").toUpperCase()).join("-");
  return { ip, gateway, target, targetIp, hops, pingHost, pingIp, lost, times, hopIps, hopTimes, mac };
}

function buildNet(rng: Rng) {
  const n = netParts(rng);
  return {
    computerName: "PRACTICE-PC",
    network: n,
    questions: [
      { id: "ip", label: "What is this PC's IPv4 address?" },
      { id: "gateway", label: "What is the default gateway (your router)?" },
      { id: "targetIp", label: `What IP address does ${n.target} resolve to?` },
      { id: "hops", label: `How many hops does tracert take to reach ${n.target}?` },
      { id: "lost", label: `When you ping ${n.pingHost}, how many of the 4 packets are lost?` },
    ],
  };
}

function markNet(rng: Rng, answers: Answers): LabItemResult[] {
  const n = netParts(rng);
  return [
    { id: "ip", correct: normIp(answers.ip) === n.ip, feedback: `It's ${n.ip}, shown as IPv4 Address in ipconfig.` },
    { id: "gateway", correct: normIp(answers.gateway) === n.gateway, feedback: `It's ${n.gateway}, the Default Gateway in ipconfig. Traffic for other networks goes there first.` },
    { id: "targetIp", correct: normIp(answers.targetIp) === n.targetIp, feedback: `nslookup ${n.target} answers ${n.targetIp}. DNS turns names into addresses.` },
    { id: "hops", correct: asInt(answers.hops) === n.hops, feedback: `${n.hops} hops: each line of tracert is one router on the way.` },
    { id: "lost", correct: asInt(answers.lost) === n.lost, feedback: `${n.lost} lost, shown in ping's statistics line. Loss means a link on the way is struggling.` },
  ];
}

// ---------------------------------------------------------------------------
// Class 8: Layer sorter and packet reader
// ---------------------------------------------------------------------------

function layerParts(rng: Rng) {
  const items = sample(rng, LAYER_ITEMS, 10);
  const srcMac = Array.from({ length: 6 }, () => int(rng, 0, 255).toString(16).padStart(2, "0")).join(":");
  const dstMac = Array.from({ length: 6 }, () => int(rng, 0, 255).toString(16).padStart(2, "0")).join(":");
  const srcIp = `192.168.${int(rng, 0, 99)}.${int(rng, 2, 250)}`;
  const dstIp = `10.${int(rng, 10, 250)}.${int(rng, 0, 255)}.${int(rng, 2, 250)}`;
  const srcPort = int(rng, 49152, 65000);
  const dstPort = pick(rng, [80, 8080, 8000]);
  const ttl = pick(rng, [64, 128]);
  return { items, srcMac, dstMac, srcIp, dstIp, srcPort, dstPort, ttl };
}

const HEADER_LAYERS: Record<string, number> = { ethernet: 2, ipv4: 3, tcp: 4, http: 7 };

function buildLayers(rng: Rng) {
  const p = layerParts(rng);
  return {
    layers: LAYER_NAMES,
    items: p.items.map((i) => ({ id: i.id, label: i.label })),
    packet: [
      {
        id: "ethernet",
        title: "Ethernet II",
        fields: [
          ["Destination", p.dstMac],
          ["Source", p.srcMac],
          ["Type", "IPv4 (0x0800)"],
        ],
      },
      {
        id: "ipv4",
        title: "Internet Protocol Version 4",
        fields: [
          ["Version", "4"],
          ["Time to Live", String(p.ttl)],
          ["Protocol", "TCP (6)"],
          ["Source Address", p.srcIp],
          ["Destination Address", p.dstIp],
        ],
      },
      {
        id: "tcp",
        title: "Transmission Control Protocol",
        fields: [
          ["Source Port", String(p.srcPort)],
          ["Destination Port", String(p.dstPort)],
          ["Flags", "0x018 (PSH, ACK)"],
          ["Window", "64240"],
        ],
      },
      {
        id: "http",
        title: "Hypertext Transfer Protocol",
        fields: [
          ["Request", "GET /timetable HTTP/1.1"],
          ["Host", "portal.okike.lab"],
          ["User-Agent", "Mozilla/5.0"],
        ],
      },
    ] as { id: string; title: string; fields: [string, string][] }[],
    packetQuestion: { id: "dstPort", label: "What is the destination port?" },
  };
}

function markLayers(rng: Rng, answers: Answers): LabItemResult[] {
  const p = layerParts(rng);
  const items: LabItemResult[] = p.items.map((i) => ({
    id: `item:${i.id}`,
    correct: asInt((answers.items as Answers | undefined)?.[i.id]) === i.layer,
    feedback: i.why,
  }));
  for (const [id, layer] of Object.entries(HEADER_LAYERS)) {
    items.push({
      id: `header:${id}`,
      correct: asInt((answers.headers as Answers | undefined)?.[id]) === layer,
      feedback: `Layer ${LAYER_NAMES[layer - 1]}.`,
    });
  }
  items.push({
    id: "dstPort",
    correct: asInt(answers.dstPort) === p.dstPort,
    feedback: `Port ${p.dstPort}, in the TCP header. Ports tell the computer which app gets the data.`,
  });
  return items;
}

// ---------------------------------------------------------------------------
// Class 9: Subnet drills
// ---------------------------------------------------------------------------

function ipToInt(ip: string): number {
  return ip.split(".").reduce((n, o) => (n << 8) + Number(o), 0) >>> 0;
}

function intToIp(n: number): string {
  return [24, 16, 8, 0].map((s) => (n >>> s) & 255).join(".");
}

export function subnetFacts(ip: string, prefix: number) {
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const n = ipToInt(ip);
  const network = (n & mask) >>> 0;
  const broadcast = (network | (~mask >>> 0)) >>> 0;
  return {
    network: intToIp(network),
    broadcast: intToIp(broadcast),
    firstHost: intToIp(network + 1),
    lastHost: intToIp(broadcast - 1),
    hosts: Math.max(0, broadcast - network - 1),
    mask: intToIp(mask),
  };
}

function subnetParts(rng: Rng) {
  const prefix = int(rng, 20, 29);
  const base = pick(rng, ["10", "172", "192"]);
  const ip =
    base === "10"
      ? `10.${int(rng, 0, 255)}.${int(rng, 0, 255)}.${int(rng, 1, 254)}`
      : base === "172"
        ? `172.${int(rng, 16, 31)}.${int(rng, 0, 255)}.${int(rng, 1, 254)}`
        : `192.168.${int(rng, 0, 255)}.${int(rng, 1, 254)}`;
  const facts = subnetFacts(ip, prefix);
  // Second address: half the time in the same subnet, half the time just outside it.
  const sameSubnet = rng() < 0.5;
  const netInt = ipToInt(facts.network);
  const size = facts.hosts + 2;
  const other = sameSubnet
    ? intToIp(netInt + int(rng, 1, size - 2))
    : intToIp((netInt + size + int(rng, 1, Math.max(1, size - 2))) >>> 0);
  return { ip, prefix, facts, other, sameSubnet };
}

function buildSubnet(rng: Rng) {
  const s = subnetParts(rng);
  return {
    ip: s.ip,
    prefix: s.prefix,
    other: s.other,
    questions: [
      { id: "network", label: "Network address" },
      { id: "broadcast", label: "Broadcast address" },
      { id: "firstHost", label: "First usable host" },
      { id: "lastHost", label: "Last usable host" },
      { id: "hosts", label: "Number of usable hosts" },
      { id: "same", label: `Is ${s.other} on the same subnet?` },
    ],
  };
}

function markSubnet(rng: Rng, answers: Answers): LabItemResult[] {
  const s = subnetParts(rng);
  const f = s.facts;
  const mask = `/${s.prefix} means the mask is ${f.mask}.`;
  return [
    { id: "network", correct: normIp(answers.network) === f.network, feedback: `${f.network}. ${mask} Keep the network bits, set the host bits to 0.` },
    { id: "broadcast", correct: normIp(answers.broadcast) === f.broadcast, feedback: `${f.broadcast}: all host bits set to 1.` },
    { id: "firstHost", correct: normIp(answers.firstHost) === f.firstHost, feedback: `${f.firstHost}: one after the network address.` },
    { id: "lastHost", correct: normIp(answers.lastHost) === f.lastHost, feedback: `${f.lastHost}: one before the broadcast address.` },
    { id: "hosts", correct: asInt(answers.hosts) === f.hosts, feedback: `${f.hosts}: 2 to the power of ${32 - s.prefix}, minus 2.` },
    {
      id: "same",
      correct: asText(answers.same) === (s.sameSubnet ? "yes" : "no"),
      feedback: s.sameSubnet
        ? `Yes: ${s.other} falls between ${f.network} and ${f.broadcast}.`
        : `No: ${s.other} is outside ${f.network} to ${f.broadcast}.`,
    },
  ];
}

// ---------------------------------------------------------------------------
// Public entry points
// ---------------------------------------------------------------------------

export interface LabInstance {
  labId: LabId;
  round: number;
  maxScore: number;
  data: unknown;
}

const MAX_SCORES: Record<LabId, number> = {
  "spot-the-problem": 8,
  "hash-it-break-it": 12,
  "risk-register": 13,
  "case-files": 10,
  "odd-process": 2,
  "phishing-inbox": 12,
  "packet-journey": 5,
  "layer-sorter": 15,
  "subnet-drills": 6,
};

/** The learner's version of a lab, without answers. */
export function buildLabInstance(labId: LabId, userId: string, round = 0): LabInstance {
  const info = getLabInfo(labId);
  if (!info) throw new Error(`Unknown lab ${labId}`);
  const r = info.replayable ? Math.max(0, Math.floor(round)) : 0;
  const rng = makeRng(labSeed(userId, labId, r));
  let data: unknown;
  switch (labId) {
    case "spot-the-problem": data = { scenes: buildSpot(rng) }; break;
    case "hash-it-break-it": data = buildHash(rng); break;
    case "risk-register": data = buildRisk(rng); break;
    case "case-files": data = buildCases(rng); break;
    case "odd-process": data = buildOdd(rng, flagFor(userId, labId)); break;
    case "phishing-inbox": data = buildInbox(rng); break;
    case "packet-journey": data = buildNet(rng); break;
    case "layer-sorter": data = buildLayers(rng); break;
    case "subnet-drills": data = buildSubnet(rng); break;
  }
  return { labId, round: r, maxScore: MAX_SCORES[labId], data };
}

/** Marks a learner's answers against their own version of the lab. */
export function markLab(labId: LabId, userId: string, round: number, answers: Answers): LabResult {
  const info = getLabInfo(labId);
  if (!info) throw new Error(`Unknown lab ${labId}`);
  const r = info.replayable ? Math.max(0, Math.floor(round)) : 0;
  const rng = makeRng(labSeed(userId, labId, r));
  const a = answers && typeof answers === "object" ? answers : {};
  switch (labId) {
    case "spot-the-problem": return result(markSpot(rng, a));
    case "hash-it-break-it": return result(markHash(rng, a));
    case "risk-register": return result(markRisk(rng, a));
    case "case-files": return result(markCases(rng, a));
    case "odd-process": return result(markOdd(rng, a, flagFor(userId, labId)));
    case "phishing-inbox": return result(markInbox(rng, a));
    case "packet-journey": return result(markNet(rng, a));
    case "layer-sorter": return result(markLayers(rng, a));
    case "subnet-drills": return result(markSubnet(rng, a));
  }
}
