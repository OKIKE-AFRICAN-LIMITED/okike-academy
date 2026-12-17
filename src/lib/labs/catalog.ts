// The hands-on labs, one per class of Cybersecurity Fundamentals.
// Safe to import in the browser: holds titles and blurbs only, never answers.

export const CYBER_COURSE_ID = "course-cybersecurity-fundamentals";

export type LabId =
  | "spot-the-problem"
  | "hash-it-break-it"
  | "risk-register"
  | "case-files"
  | "odd-process"
  | "phishing-inbox"
  | "packet-journey"
  | "layer-sorter"
  | "subnet-drills";

export interface LabInfo {
  id: LabId;
  courseId: string;
  /** Class number in the course (1-based); the class is module `classNumber - 1`. */
  classNumber: number;
  classTitle: string;
  title: string;
  blurb: string;
  minutes: number;
  /** Some labs deal fresh questions on request ("New questions"). */
  replayable?: boolean;
}

export const LABS: LabInfo[] = [
  {
    id: "spot-the-problem",
    courseId: CYBER_COURSE_ID,
    classNumber: 1,
    classTitle: "Cybersecurity Fundamentals",
    title: "Spot the problem",
    blurb: "Eight short workplace scenes. Find the security problem in each one.",
    minutes: 10,
  },
  {
    id: "hash-it-break-it",
    courseId: CYBER_COURSE_ID,
    classNumber: 2,
    classTitle: "Core Principles of Security (CIA Triad)",
    title: "Hash it, break it",
    blurb: "Sort incidents into Confidentiality, Integrity or Availability, then change one letter in a message and watch its hash change.",
    minutes: 15,
  },
  {
    id: "risk-register",
    courseId: CYBER_COURSE_ID,
    classNumber: 3,
    classTitle: "The Language of Risk",
    title: "Risk register for a small shop",
    blurb: "Score the likelihood and impact of six risks at a shop that takes POS payments, then decide what to fix first.",
    minutes: 15,
  },
  {
    id: "case-files",
    courseId: CYBER_COURSE_ID,
    classNumber: 4,
    classTitle: "Threat Actors",
    title: "Case files",
    blurb: "Read five incident reports and name the attacker type and motive from the clues.",
    minutes: 10,
  },
  {
    id: "odd-process",
    courseId: CYBER_COURSE_ID,
    classNumber: 5,
    classTitle: "Malware",
    title: "Find the odd process",
    blurb: "Use a practice terminal on a pretend infected PC to find the suspicious program and the flag it left behind. No real malware is used.",
    minutes: 15,
  },
  {
    id: "phishing-inbox",
    courseId: CYBER_COURSE_ID,
    classNumber: 6,
    classTitle: "Social Engineering and Phishing",
    title: "Phishing inbox",
    blurb: "Work through a 12-email inbox. Check each sender and where each link really goes, then mark it phishing or safe.",
    minutes: 15,
  },
  {
    id: "packet-journey",
    courseId: CYBER_COURSE_ID,
    classNumber: 7,
    classTitle: "Networking Basics",
    title: "Packet journey",
    blurb: "Run ipconfig, ping, nslookup and tracert in a practice terminal and read what each result tells you.",
    minutes: 15,
  },
  {
    id: "layer-sorter",
    courseId: CYBER_COURSE_ID,
    classNumber: 8,
    classTitle: "Network Models (OSI and TCP/IP)",
    title: "Layer sorter and packet reader",
    blurb: "Put protocols and devices on their OSI layer, then open a captured packet and name the layer of each header.",
    minutes: 15,
  },
  {
    id: "subnet-drills",
    courseId: CYBER_COURSE_ID,
    classNumber: 9,
    classTitle: "IP Addressing",
    title: "Subnet drills",
    blurb: "Work out network, broadcast and host ranges. Every student gets their own numbers, and you can ask for new ones any time.",
    minutes: 15,
    replayable: true,
  },
];

export function getLabInfo(id: string): LabInfo | undefined {
  return LABS.find((l) => l.id === id);
}

export function labsForCourse(courseId: string): LabInfo[] {
  return LABS.filter((l) => l.courseId === courseId);
}

/** Share of points needed to pass a lab. */
export const PASS_SHARE = 0.7;

export function passMark(maxScore: number): number {
  return Math.ceil(maxScore * PASS_SHARE);
}

/** A learner's saved result on one lab. */
export interface LabProgress {
  labId: string;
  bestScore: number;
  maxScore: number;
  attempts: number;
  passed: boolean;
  passedAt: string | null;
  lastAttemptAt: string;
}

/** One marked answer, as shown back to the learner. */
export interface LabItemResult {
  id: string;
  correct: boolean;
  /** Short explanation shown under the item. */
  feedback: string;
}

export interface LabResult {
  score: number;
  maxScore: number;
  passed: boolean;
  items: LabItemResult[];
}
