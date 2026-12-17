"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Field, Question, ResultNote, text, type LabViewProps } from "./shared";

// ---------------------------------------------------------------------------
// A small practice terminal. Nothing here runs on a real computer: every
// command is answered from the lab's own made-up data.
// ---------------------------------------------------------------------------

export type Run = (command: string, args: string[]) => string[] | "clear";

/** Lines laid out in columns (tables, padded lists) keep their spacing and scroll sideways on narrow screens. */
function isColumns(line: string): boolean {
  return /\S {2,}\S/.test(line) || /={3,}/.test(line);
}

function Terminal({ prompt, welcome, run }: { prompt: string; welcome: string[]; run: Run }) {
  const [lines, setLines] = useState<string[]>(welcome);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState(-1);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [lines]);

  function submit() {
    const raw = input.trim();
    const shown = `${prompt}${input}`;
    setInput("");
    setCursor(-1);
    if (!raw) {
      setLines((l) => [...l, shown]);
      return;
    }
    setHistory((h) => [raw, ...h].slice(0, 50));
    const [cmd, ...args] = raw.split(/\s+/);
    const out = run(cmd.toLowerCase(), args);
    if (out === "clear") setLines([]);
    else setLines((l) => [...l, shown, ...out, ""].slice(-400));
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const next = Math.min(cursor + 1, history.length - 1);
      if (next >= 0) {
        setCursor(next);
        setInput(history[next]);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = cursor - 1;
      setCursor(next);
      setInput(next >= 0 ? history[next] : "");
    }
  }

  return (
    <div
      className="h-[min(380px,60dvh)] min-h-[260px] overflow-y-auto overscroll-contain rounded-xl bg-[#0e0e0e] p-3 font-mono text-[12px] leading-relaxed text-[#e7e7e1] sm:h-[380px] sm:p-4 sm:text-[12.5px]"
      onClick={() => {
        // Don't pull up the phone keyboard when someone is selecting text to copy.
        if (!window.getSelection()?.toString()) inputRef.current?.focus();
      }}
    >
      <div className="overflow-x-auto">
        {lines.map((l, i) => (
          <pre key={i} className={isColumns(l) ? "w-max min-w-full whitespace-pre" : "whitespace-pre-wrap break-words"}>
            {l || " "}
          </pre>
        ))}
      </div>
      <div className="flex flex-wrap">
        <span className="whitespace-pre-wrap break-all text-[#e3ee32]">{prompt}</span>
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKey}
          aria-label="Practice terminal command"
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="send"
          className="min-w-[12ch] flex-1 bg-transparent text-[#e7e7e1] outline-none"
        />
      </div>
      <div ref={endRef} />
    </div>
  );
}

function pad(s: string | number, n: number) {
  const v = String(s);
  return v.length >= n ? `${v} ` : v + " ".repeat(n - v.length);
}

// ---------------------------------------------------------------------------
// Class 5: Find the odd process
// ---------------------------------------------------------------------------

export type OddData = {
  computerName: string;
  processes: { pid: number; name: string; path: string; user: string; mem: number }[];
  startup: { name: string; command: string }[];
  files: { path: string; content: string }[];
  questions: { id: string; label: string }[];
};

const HOME = "C:\\Users\\student";

function normPath(p: string): string {
  const parts: string[] = [];
  for (const seg of p.replace(/\//g, "\\").split("\\")) {
    if (!seg || seg === ".") continue;
    if (seg === "..") {
      if (parts.length > 1) parts.pop();
    } else parts.push(seg);
  }
  if (parts.length === 0 || !/^[a-z]:$/i.test(parts[0])) parts.unshift("C:");
  parts[0] = parts[0].toUpperCase();
  return parts.length === 1 ? `${parts[0]}\\` : parts.join("\\");
}

function resolve(cwd: string, arg: string): string {
  if (/^[a-z]:/i.test(arg) || arg.startsWith("\\")) return normPath(arg.startsWith("\\") ? `C:${arg}` : arg);
  if (arg === "~") return HOME;
  return normPath(`${cwd}\\${arg}`);
}

/** The practice PC's commands. Kept outside the component so they can be tested. */
export function oddCommands(data: OddData, cwdRef: { current: string }): Run {
  const files = data.files;
  const lower = (s: string) => s.toLowerCase();
  const isDir = (p: string) => {
    const pre = lower(p.endsWith("\\") ? p : `${p}\\`);
    return files.some((f) => lower(f.path).startsWith(pre));
  };
  const children = (dir: string) => {
    const pre = dir.endsWith("\\") ? dir : `${dir}\\`;
    const seen = new Map<string, "dir" | "file">();
    for (const f of files) {
      if (!lower(f.path).startsWith(lower(pre))) continue;
      const rest = f.path.slice(pre.length);
      const [first, ...more] = rest.split("\\");
      if (!seen.has(first)) seen.set(first, more.length ? "dir" : "file");
    }
    return [...seen.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  };

  const run: Run = (cmd, args) => {
    const cwd = cwdRef.current;
    const arg = args.join(" ").replace(/^"|"$/g, "");
    switch (cmd) {
      case "help":
        return [
          "Commands on this practice PC:",
          "  tasklist (or ps)   list running programs",
          "  startup            programs that start at login",
          "  dir (or ls) [dir]  list a folder",
          "  cd <dir>           change folder (cd .. goes up)",
          "  type (or cat) <f>  show a file",
          "  pwd, whoami, hostname, cls",
        ];
      case "tasklist":
      case "ps":
        return [
          `${pad("Image Name", 20)}${pad("PID", 7)}${pad("User", 17)}${pad("Mem (K)", 9)}Path`,
          `${"=".repeat(19)} ${"=".repeat(6)} ${"=".repeat(16)} ${"=".repeat(8)} ${"=".repeat(30)}`,
          ...data.processes.map((p) => `${pad(p.name, 20)}${pad(p.pid, 7)}${pad(p.user, 17)}${pad(p.mem.toLocaleString("en-US"), 9)}${p.path}`),
        ];
      case "startup":
        return ["Programs that start at login:", ...data.startup.map((s) => `  ${pad(s.name, 16)}${s.command}`)];
      case "dir":
      case "ls": {
        const target = arg ? resolve(cwd, arg) : cwd;
        if (!isDir(target)) return [`File Not Found: ${arg}`];
        const list = children(target);
        return [` Directory of ${target}`, "", ...list.map(([n, t]) => `  ${t === "dir" ? "<DIR>    " : "         "}${n}`)];
      }
      case "cd":
      case "chdir": {
        if (!arg) return [cwd];
        const target = resolve(cwd, arg);
        if (target === "C:\\" || isDir(target)) {
          const real = files.find((f) => lower(f.path).startsWith(lower(`${target}\\`)));
          cwdRef.current = real && target !== "C:\\" ? real.path.slice(0, target.length) : target;
          return [];
        }
        return ["The system cannot find the path specified."];
      }
      case "type":
      case "cat":
      case "more": {
        if (!arg) return ["Say which file, e.g. type readme.txt"];
        const target = resolve(cwd, arg);
        const f = files.find((x) => lower(x.path) === lower(target));
        if (!f) return isDir(target) ? ["Access is denied. That is a folder."] : ["The system cannot find the file specified."];
        return f.content.split("\n");
      }
      case "pwd":
        return [cwd];
      case "whoami":
        return [`${data.computerName.toLowerCase()}\\student`];
      case "hostname":
        return [data.computerName];
      case "cls":
      case "clear":
        return "clear";
      default:
        return [`'${cmd}' is not a command on this practice PC. Type help.`];
    }
  };

  return run;
}

function OddTerminal({ data }: { data: OddData }) {
  const [cwd, setCwd] = useState(HOME);
  const run: Run = (command, args) => {
    const box = { current: cwd };
    const out = oddCommands(data, box)(command, args);
    if (box.current !== cwd) setCwd(box.current);
    return out;
  };
  return (
    <Terminal
      prompt={`${cwd}> `}
      welcome={[`${data.computerName} practice terminal. Nothing here touches a real computer.`, "Type help to see the commands.", ""]}
      run={run}
    />
  );
}

export function OddView({ data, answers, setAnswer, results }: LabViewProps<OddData>) {
  return (
    <div className="grid gap-4">
      <p className="text-sm leading-relaxed text-[#595954]">
        A classmate says their PC is slow and the fan is always loud. Look at what is running and what starts at login, find the program that doesn&apos;t belong, then open its folder for the flag.
      </p>
      <OddTerminal data={data} />
      {data.questions.map((q) => (
        <Question key={q.id}>
          <Field label={q.label} value={text(answers[q.id])} onChange={(v) => setAnswer(q.id, v)} mono />
          <ResultNote result={results?.[q.id]} />
        </Question>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Class 7: Packet journey
// ---------------------------------------------------------------------------

export type NetData = {
  computerName: string;
  network: {
    ip: string;
    gateway: string;
    target: string;
    targetIp: string;
    hops: number;
    pingHost: string;
    pingIp: string;
    lost: number;
    times: number[];
    hopIps: string[];
    hopTimes: number[];
    mac: string;
  };
  questions: { id: string; label: string }[];
};

const KNOWN_HOSTS = ["portal.okike.lab", "files.okike.lab", "library.okike.lab", "mail.okike.lab"];

/** The network practice commands. Kept outside the component so they can be tested. */
export function netCommands(data: NetData): Run {
  const n = data.network;
  const lookup = (host: string): string | null => {
    const h = host.toLowerCase();
    if (h === n.target) return n.targetIp;
    if (h === n.pingHost) return n.pingIp;
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) return h;
    if (KNOWN_HOSTS.includes(h)) {
      // Other lab hosts get a stable made-up address.
      const code = [...h].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 250, 7);
      return `10.20.${code}.${(code * 7) % 250 + 2}`;
    }
    return null;
  };

  const run: Run = (cmd, args) => {
    const arg = (args.find((a) => !a.startsWith("-") && !a.startsWith("/")) ?? "").toLowerCase();
    switch (cmd) {
      case "help":
        return [
          "Commands on this practice PC:",
          "  ipconfig [/all]       this PC's network settings",
          "  ping <host>           send 4 test packets",
          "  nslookup <host>       ask DNS for a name's address",
          "  tracert <host>        list the routers on the way",
          "  hostname, cls",
          `Lab hosts: ${KNOWN_HOSTS.join(", ")}`,
        ];
      case "ipconfig": {
        const all = args.some((a) => a.toLowerCase() === "/all");
        return [
          "Windows IP Configuration",
          "",
          "Wireless LAN adapter Wi-Fi:",
          "",
          "   Connection-specific DNS Suffix  . : okike.lab",
          ...(all ? [`   Physical Address. . . . . . . . . : ${n.mac}`, "   DHCP Enabled. . . . . . . . . . . : Yes"] : []),
          `   IPv4 Address. . . . . . . . . . . : ${n.ip}`,
          "   Subnet Mask . . . . . . . . . . . : 255.255.255.0",
          `   Default Gateway . . . . . . . . . : ${n.gateway}`,
          ...(all ? [`   DNS Servers . . . . . . . . . . . : ${n.gateway}`] : []),
        ];
      }
      case "ping": {
        if (!arg) return ["Usage: ping <host>"];
        const ip = lookup(arg);
        if (!ip) return [`Ping request could not find host ${arg}. Please check the name and try again.`];
        const lossy = arg === n.pingHost || ip === n.pingIp;
        const lostAt = lossy ? (n.lost === 1 ? [2] : [1, 3]) : [];
        const replies = n.times.map((t, i) =>
          lostAt.includes(i) ? "Request timed out." : `Reply from ${ip}: bytes=32 time=${t}ms TTL=${118 - (i % 2)}`
        );
        const got = 4 - lostAt.length;
        return [
          `Pinging ${arg === ip ? ip : `${arg} [${ip}]`} with 32 bytes of data:`,
          ...replies,
          "",
          `Ping statistics for ${ip}:`,
          `    Packets: Sent = 4, Received = ${got}, Lost = ${lostAt.length} (${lostAt.length * 25}% loss),`,
        ];
      }
      case "nslookup": {
        if (!arg) return ["Usage: nslookup <host>"];
        const ip = lookup(arg);
        const head = ["Server:  router.okike.lab", `Address:  ${n.gateway}`, ""];
        if (!ip) return [...head, `*** router.okike.lab can't find ${arg}: Non-existent domain`];
        return [...head, "Non-authoritative answer:", `Name:    ${arg}`, `Address:  ${ip}`];
      }
      case "tracert":
      case "traceroute": {
        if (!arg) return ["Usage: tracert <host>"];
        const ip = lookup(arg);
        if (!ip) return [`Unable to resolve target system name ${arg}.`];
        const route = arg === n.target || ip === n.targetIp ? [n.gateway, ...n.hopIps, n.targetIp] : [n.gateway, ...n.hopIps.slice(0, 2), ip];
        const times = n.hopTimes;
        return [
          `Tracing route to ${arg} [${ip}]`,
          "over a maximum of 30 hops:",
          "",
          ...route.map((hop, i) => {
            const t = times[Math.min(i, times.length - 1)];
            return `${pad(i + 1, 4)}${pad(`${t} ms`, 9)}${pad(`${t + 1} ms`, 9)}${pad(`${t} ms`, 9)}${hop}`;
          }),
          "",
          "Trace complete.",
        ];
      }
      case "hostname":
        return [data.computerName];
      case "cls":
      case "clear":
        return "clear";
      default:
        return [`'${cmd}' is not a command on this practice PC. Type help.`];
    }
  };

  return run;
}

function NetTerminal({ data }: { data: NetData }) {
  const run = netCommands(data);
  return (
    <Terminal
      prompt="C:\\Users\\student> "
      welcome={[`${data.computerName} practice terminal. Nothing here touches a real network.`, "Type help to see the commands.", ""]}
      run={run}
    />
  );
}

export function NetView({ data, answers, setAnswer, results }: LabViewProps<NetData>) {
  return (
    <div className="grid gap-4">
      <p className="text-sm leading-relaxed text-[#595954]">
        Use the practice terminal to follow a packet from this PC to a server: find your own address and router, look up a name, count the routers on the way and test a shaky link.
      </p>
      <NetTerminal data={data} />
      <div className="grid gap-3 sm:grid-cols-2">
        {data.questions.map((q) => (
          <Question key={q.id}>
            <Field label={q.label} value={text(answers[q.id])} onChange={(v) => setAnswer(q.id, v)} inputMode={q.id === "hops" || q.id === "lost" ? "numeric" : "decimal"} mono />
            <ResultNote result={results?.[q.id]} />
          </Question>
        ))}
      </div>
    </div>
  );
}
