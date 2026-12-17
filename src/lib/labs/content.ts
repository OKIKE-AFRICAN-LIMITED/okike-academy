// Question banks for the labs. Server-only in practice: the engine picks from
// these and sends the browser the questions without the answers.
// All people, banks, addresses and companies here are made up.

// ---------- Class 1: Spot the problem ----------
export interface Scene {
  id: string;
  text: string;
  /** First option is the correct one; the engine shuffles them. */
  options: [string, string, string, string];
  explanation: string;
}

export const SCENES: Scene[] = [
  {
    id: "sticky-password",
    text: "At a microfinance office, Chidi keeps the admin password on a yellow sticky note under his keyboard so his colleagues can log in when he's away.",
    options: [
      "The password is written down and shared, so anyone at the desk can use the admin account",
      "The keyboard is old and should be replaced",
      "Colleagues shouldn't be allowed to work when Chidi is away",
      "Sticky notes are a fire risk",
    ],
    explanation: "Shared, written-down passwords break confidentiality and leave no record of who did what. Each person needs their own account.",
  },
  {
    id: "unlocked-laptop",
    text: "Amaka leaves her laptop open and unlocked on her desk while she goes for lunch. Her email and the customer database are on screen.",
    options: [
      "Anyone walking past can read or change customer data in her name",
      "The laptop's battery will run down",
      "She should eat at her desk instead",
      "The screen brightness is too high",
    ],
    explanation: "An unlocked screen is an open door. Locking it (Windows key + L) takes one second.",
  },
  {
    id: "car-park-usb",
    text: "A staff member finds a USB stick labelled 'Salary Review 2027' in the car park and plugs it into an office PC to see whose it is.",
    options: [
      "Unknown USB sticks can carry malware; dropping them is a known way to break into offices",
      "The label has a spelling mistake",
      "USB sticks are too slow for office work",
      "He should have kept it for himself",
    ],
    explanation: "Baiting with dropped USB sticks is a classic social engineering trick. Found devices go to IT, unplugged.",
  },
  {
    id: "tailgate",
    text: "A man in a delivery uniform carrying boxes waits by the staff-only door. When an employee badges in, she holds the door open for him.",
    options: [
      "Tailgating: he got past the door control without his own badge or any check",
      "The boxes might be heavy",
      "Delivery uniforms should be a different colour",
      "The door should open faster",
    ],
    explanation: "Holding the door feels polite, but it skips the physical access control. Visitors sign in at reception.",
  },
  {
    id: "public-wifi",
    text: "Tunde logs in to the company's finance portal from a free, open Wi-Fi network at a busy eatery, with no VPN.",
    options: [
      "Open Wi-Fi can be watched or faked, so his login and data may be exposed",
      "The eatery's food might be cold",
      "Finance work should only be done on Fridays",
      "His phone might run out of data",
    ],
    explanation: "On open networks, use the company VPN or your own mobile data for anything sensitive.",
  },
  {
    id: "old-staff-account",
    text: "Bisi left the company three months ago, but her account still works and she sometimes logs in 'to check old emails'.",
    options: [
      "Former staff still have access; accounts must be closed when people leave",
      "Bisi's emails are probably boring",
      "The company should send her a farewell card",
      "Old emails take up storage space",
    ],
    explanation: "Leaver accounts are a common way in, both for ex-staff and for attackers who guess their passwords.",
  },
  {
    id: "screen-photo",
    text: "To help a customer quickly, a bank officer takes a photo of a customer's account page on his own phone and sends it on WhatsApp.",
    options: [
      "Customer data is now on a personal phone and a chat app, outside the bank's control",
      "The photo might be blurry",
      "WhatsApp messages are too short",
      "The customer might not have WhatsApp",
    ],
    explanation: "Copying customer data to personal devices breaks confidentiality and usually breaks data protection law too.",
  },
  {
    id: "no-updates",
    text: "The shop's computer keeps showing 'Updates available'. The manager always clicks 'Remind me later' because restarting is annoying.",
    options: [
      "Missing updates leave known security holes open for attackers",
      "The reminder pop-up is the wrong colour",
      "Restarting uses too much electricity",
      "The manager should buy a new computer",
    ],
    explanation: "Many attacks use holes that already have a fix. Updating closes them.",
  },
  {
    id: "shoulder-surf",
    text: "At a crowded POS terminal, the customer behind Emeka leans forward and watches him type his card PIN.",
    options: [
      "Shoulder surfing: someone can learn his PIN by watching",
      "The queue is too long",
      "POS terminals should be bigger",
      "Emeka should pay with cash next time",
    ],
    explanation: "Cover the keypad with your other hand. Watching someone type is the oldest way to steal a PIN.",
  },
  {
    id: "phone-otp",
    text: "Someone calls Ngozi saying they're from her bank's fraud desk and asks her to read out the code the bank just texted her 'to stop a fraudulent transfer'.",
    options: [
      "It's a scam: banks never ask for the one-time code, and reading it out lets the caller move her money",
      "The caller's network is poor",
      "Ngozi should call back later",
      "The code may have expired",
    ],
    explanation: "One-time codes are only ever typed by you, into the bank's own app or site.",
  },
  {
    id: "same-password",
    text: "Ifeanyi uses the same password for his email, his bank app and an online game forum. The forum was hacked last week.",
    options: [
      "Attackers can try the leaked forum password on his email and bank",
      "The forum games are too hard",
      "He should play fewer games",
      "His password is too long",
    ],
    explanation: "Reused passwords turn one leak into many. A password manager makes unique passwords easy.",
  },
  {
    id: "backup-same-room",
    text: "A clinic keeps its only backup of patient records on a hard drive that sits next to the main computer, in the same room.",
    options: [
      "A fire, flood or theft would take out both the records and the backup",
      "The hard drive is too heavy",
      "Patients shouldn't have records",
      "The room needs better lighting",
    ],
    explanation: "Keep at least one backup copy somewhere else (offsite or in the cloud) so one event can't destroy everything.",
  },
];

// ---------- Class 2: CIA sorting ----------
export type Cia = "Confidentiality" | "Integrity" | "Availability";
export interface Incident {
  id: string;
  text: string;
  answer: Cia;
  why: string;
}

export const INCIDENTS: Incident[] = [
  { id: "exam-leak", text: "Exam questions are posted online two days before the exam.", answer: "Confidentiality", why: "Secret information reached people who shouldn't see it." },
  { id: "grade-change", text: "A student breaks into the results portal and changes his C to an A.", answer: "Integrity", why: "Data was altered without permission." },
  { id: "portal-down", text: "The university portal crashes on registration day and nobody can register.", answer: "Availability", why: "Authorised users couldn't reach the system when they needed it." },
  { id: "ddos", text: "A flood of fake traffic knocks a bank's website offline for six hours.", answer: "Availability", why: "A denial-of-service attack stops real users getting in." },
  { id: "salary-email", text: "An HR file with everyone's salary is emailed to the whole company by mistake.", answer: "Confidentiality", why: "Private data was exposed to the wrong people." },
  { id: "invoice-edit", text: "Someone edits a supplier's invoice so the payment goes to a different account number.", answer: "Integrity", why: "The data was changed, so it can no longer be trusted." },
  { id: "ransomware", text: "Ransomware locks every file on the clinic's computers.", answer: "Availability", why: "The data still exists, but staff can't use it." },
  { id: "shoulder", text: "A visitor reads customer names off a screen at the front desk.", answer: "Confidentiality", why: "Information was seen by someone without a need to know." },
  { id: "price-tamper", text: "An online shop's prices are changed overnight so laptops sell for ₦500.", answer: "Integrity", why: "Product data was modified without authorisation." },
  { id: "power-cut", text: "A power cut with no backup generator takes the shop's POS and inventory system offline.", answer: "Availability", why: "Not every availability problem is an attack. Backups and power plans protect it." },
  { id: "news-fake", text: "A hacker posts a false statement on a company's real social media account.", answer: "Integrity", why: "Information people trust as genuine was falsified." },
  { id: "db-dump", text: "A database of 50,000 customer phone numbers is put up for sale online.", answer: "Confidentiality", why: "Private records were stolen and disclosed." },
  { id: "disk-full", text: "The email server's disk fills up and staff can't send or receive mail all morning.", answer: "Availability", why: "A system people rely on stopped working." },
  { id: "log-delete", text: "An attacker deletes lines from the server's log to hide what he did.", answer: "Integrity", why: "Records were altered, so they no longer tell the truth." },
];

export const HASH_MESSAGES = [
  "Pay N25,400 to Ada Stores for 3 laptops by Friday",
  "Release 40 bags of rice to the Uyo warehouse on Monday",
  "Approve the transfer of N180,000 to Okon Supplies",
  "Class 2 test holds in Hall B at 10am on Tuesday",
  "Send the signed contract to the Enugu office today",
  "Grant Emeka read access to the sales folder only",
];

// ---------- Class 3: Risk register ----------
export interface Risk {
  id: string;
  text: string;
  /** Accepted likelihood and impact ranges on a 1 to 5 scale. */
  likelihood: [number, number];
  impact: [number, number];
  why: string;
}

export const SHOP_INTRO =
  "Mama Nkechi runs a busy provisions shop in Uyo. She takes card payments on a POS terminal, keeps stock and sales records on one laptop, and her two staff share a WhatsApp group with suppliers. Score each risk from 1 (very low) to 5 (very high).";

export const RISKS: Risk[] = [
  { id: "pos-skim", text: "A fake 'technician' swaps the POS terminal for a tampered one that copies card details.", likelihood: [1, 3], impact: [4, 5], why: "Rare, but stolen card data could cost customers money and lose the shop its POS provider." },
  { id: "laptop-theft", text: "The laptop with all stock and sales records is stolen, and there's no backup.", likelihood: [2, 4], impact: [4, 5], why: "Laptops get stolen often, and with no backup every record is gone." },
  { id: "phish-supplier", text: "A staff member gets a WhatsApp message 'from a supplier' asking for payment to a new account.", likelihood: [3, 5], impact: [3, 5], why: "This scam is very common in Nigeria and the money is hard to get back." },
  { id: "power-outage", text: "A long power cut stops the POS and laptop during a busy weekend.", likelihood: [3, 5], impact: [2, 3], why: "Power cuts are frequent, but sales can continue with cash or transfers." },
  { id: "weak-password", text: "The laptop has no password, so anyone in the shop can open the records.", likelihood: [3, 5], impact: [2, 4], why: "Almost certain to be misused at some point, with moderate harm." },
  { id: "flood", text: "Heavy rain floods the shop and damages the laptop and stock.", likelihood: [1, 3], impact: [3, 5], why: "Less likely in a given year, but costly when it happens." },
];

/** The risk the shop should fix first, and why. */
export const FIRST_FIX = {
  question: "Which one should Mama Nkechi fix first?",
  answer: "phish-supplier",
  accepted: ["phish-supplier", "laptop-theft"],
  why: "The fake supplier payment and the unbacked-up laptop both score high on likelihood and impact. A rule like 'always phone the supplier before paying a new account' and a weekly backup cost almost nothing.",
};

// ---------- Class 4: Case files ----------
export const ACTORS = ["Cybercriminal", "Hacktivist", "Nation-state", "Insider", "Script kiddie"] as const;
export const MOTIVES = ["Money", "Protest or a cause", "Spying for a government", "Revenge", "Fun or bragging"] as const;

export interface CaseFile {
  id: string;
  title: string;
  report: string;
  actor: (typeof ACTORS)[number];
  motive: (typeof MOTIVES)[number];
  clue: string;
}

export const CASES: CaseFile[] = [
  {
    id: "ransom-hospital",
    title: "Case 1: Locked records",
    report: "A private hospital's files are encrypted overnight. A note demands 2 Bitcoin within 72 hours and offers a 'discount' for paying in 24. The same group hit three other hospitals this month.",
    actor: "Cybercriminal",
    motive: "Money",
    clue: "A ransom demand, a deadline and repeat attacks on many victims point to an organised criminal group after money.",
  },
  {
    id: "defaced-ministry",
    title: "Case 2: The changed homepage",
    report: "A government agency's website homepage is replaced with a banner protesting a new fuel price, signed by an online collective. Nothing was stolen and no money was asked for.",
    actor: "Hacktivist",
    motive: "Protest or a cause",
    clue: "A public message about a political issue, no ransom and no theft: that's hacktivism.",
  },
  {
    id: "quiet-telecom",
    title: "Case 3: Two years unnoticed",
    report: "Investigators find custom malware that sat quietly inside a telecom operator's network for two years, copying call records of diplomats. The tools were advanced and never seen before.",
    actor: "Nation-state",
    motive: "Spying for a government",
    clue: "Patience, custom tools and targets of political interest are signs of a government-backed group.",
  },
  {
    id: "fired-admin",
    title: "Case 4: The last day",
    report: "The day after he was dismissed, a former IT administrator logs in with an account nobody closed and deletes the company's customer database.",
    actor: "Insider",
    motive: "Revenge",
    clue: "Someone with inside access, acting right after being dismissed, out of anger.",
  },
  {
    id: "school-site",
    title: "Case 5: Copy and paste",
    report: "A secondary school's website goes down. The attacker used a free tool from YouTube, left his gamer tag in the page, and boasted about it on TikTok.",
    actor: "Script kiddie",
    motive: "Fun or bragging",
    clue: "Ready-made tools, low skill and showing off point to a script kiddie.",
  },
  {
    id: "sim-swap",
    title: "Case 6: The new SIM",
    report: "Customers' phone numbers are moved to new SIM cards, then their bank accounts are emptied using the one-time codes. The gang sells a 'how-to' guide on Telegram.",
    actor: "Cybercriminal",
    motive: "Money",
    clue: "Stealing from bank accounts and selling methods are about profit.",
  },
  {
    id: "leaked-contract",
    title: "Case 7: The copied files",
    report: "A sales manager who just accepted a job at a rival firm copies the full client list and pricing sheets to a personal USB stick in his last week.",
    actor: "Insider",
    motive: "Money",
    clue: "An insider taking data to benefit at a new job: the motive is personal gain.",
  },
];

// ---------- Class 5: Odd process ----------
export const NORMAL_PROCESSES = [
  { name: "System", path: "C:\\Windows\\System32\\ntoskrnl.exe", user: "SYSTEM", mem: 152 },
  { name: "explorer.exe", path: "C:\\Windows\\explorer.exe", user: "student", mem: 88420 },
  { name: "svchost.exe", path: "C:\\Windows\\System32\\svchost.exe", user: "SYSTEM", mem: 23310 },
  { name: "svchost.exe", path: "C:\\Windows\\System32\\svchost.exe", user: "NETWORK SERVICE", mem: 11872 },
  { name: "lsass.exe", path: "C:\\Windows\\System32\\lsass.exe", user: "SYSTEM", mem: 15204 },
  { name: "chrome.exe", path: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", user: "student", mem: 210544 },
  { name: "WINWORD.EXE", path: "C:\\Program Files\\Microsoft Office\\root\\Office16\\WINWORD.EXE", user: "student", mem: 96118 },
  { name: "MsMpEng.exe", path: "C:\\ProgramData\\Microsoft\\Windows Defender\\Platform\\MsMpEng.exe", user: "SYSTEM", mem: 141032 },
  { name: "spoolsv.exe", path: "C:\\Windows\\System32\\spoolsv.exe", user: "SYSTEM", mem: 9840 },
];

export const ODD_PROCESSES = [
  { name: "svch0st.exe", folder: "C:\\Users\\student\\AppData\\Roaming\\WinCache", hint: "a zero in place of the letter o, running from a user folder" },
  { name: "chrome_update.exe", folder: "C:\\Users\\Public\\Libraries\\cupd", hint: "a browser name, but running from a public folder Chrome never uses" },
  { name: "lsasss.exe", folder: "C:\\Users\\student\\AppData\\Local\\Temp\\ls", hint: "an extra s, running from the Temp folder" },
  { name: "WindowsDefender.exe", folder: "C:\\Users\\student\\Downloads\\.sys", hint: "a security product name, but running from a hidden folder in Downloads" },
];

// ---------- Class 6: Phishing inbox ----------
export interface Email {
  id: string;
  fromName: string;
  fromAddress: string;
  subject: string;
  time: string;
  body: string[];
  links: { text: string; href: string }[];
  attachment?: string;
  phishing: boolean;
  reason: string;
}

export const EMAILS: Email[] = [
  {
    id: "bvn-update",
    fromName: "Crestline Bank",
    fromAddress: "alerts@crestline-bvn-update.com",
    subject: "URGENT: Your account will be blocked in 24 hours",
    time: "07:12",
    body: [
      "Dear Customer,",
      "Due to new CBN rules your BVN must be re-validated today or your account will be BLOCKED.",
      "Click below and enter your BVN, card number and PIN to continue enjoying our services.",
    ],
    links: [{ text: "Validate my BVN now", href: "http://crestline-bvn-update.com/login.php" }],
    phishing: true,
    reason: "Urgent threat, a look-alike domain that isn't the bank's, and it asks for your PIN. No real bank asks for a PIN by email.",
  },
  {
    id: "academy-notice",
    fromName: "OKIKE Academy",
    fromAddress: "academy@okikeenterprises.com",
    subject: "Class 7 videos are now live",
    time: "08:30",
    body: [
      "Hi,",
      "The videos for Class 7: Networking Basics are now available. Sign in to the academy as usual to watch them.",
      "There's nothing you need to do with your account.",
    ],
    links: [{ text: "Open the academy", href: "https://academy.okikeenterprises.com/dashboard" }],
    phishing: false,
    reason: "The sender and link are on the academy's real domain, and it asks for nothing sensitive.",
  },
  {
    id: "job-offer",
    fromName: "Delta Oil Nigeria Recruitment",
    fromAddress: "hr.deltaoilnigeria.jobs@gmail.com",
    subject: "Congratulations! You have been shortlisted (Salary ₦1.2m/month)",
    time: "09:04",
    body: [
      "You have been selected for a Graduate Trainee role without interview.",
      "To secure your slot, pay a processing fee of ₦15,000 for your medical test and uniform within 48 hours.",
      "Send proof of payment to this email.",
    ],
    links: [{ text: "Download offer letter", href: "http://bit.ly/3offer-letter" }],
    phishing: true,
    reason: "A big company wouldn't recruit from a free Gmail address, skip interviews, or charge a fee. The shortened link hides where it goes.",
  },
  {
    id: "power-bill",
    fromName: "Metro Power Billing",
    fromAddress: "billing@metropower-payments.net",
    subject: "Your meter will be disconnected today",
    time: "10:17",
    body: [
      "Our records show an unpaid balance of ₦4,850.",
      "Pay within 2 hours using the link below to avoid disconnection and a ₦20,000 reconnection fee.",
    ],
    links: [{ text: "Pay now", href: "http://metropower-payments.net/pay?ref=88812" }],
    phishing: true,
    reason: "Pressure with a two-hour deadline and a scary fee, from a domain that isn't the provider's own.",
  },
  {
    id: "drive-share",
    fromName: "Chioma Eze (via Google Drive)",
    fromAddress: "drive-shares-dm-noreply@google.com",
    subject: "Chioma Eze shared \"Group project notes\" with you",
    time: "11:02",
    body: [
      "Chioma Eze shared a document with you.",
      "Group project notes - Class 6 presentation",
    ],
    links: [{ text: "Open", href: "https://docs.google.com/document/d/1xGp7Lk0Notes/edit" }],
    phishing: false,
    reason: "It comes from Google's real sharing address, the link goes to docs.google.com, and you were expecting group notes.",
  },
  {
    id: "mailbox-full",
    fromName: "IT Helpdesk",
    fromAddress: "helpdesk@okikeenterprises.com.mail-verify.co",
    subject: "Mailbox 98% full - verify to keep receiving mail",
    time: "11:45",
    body: [
      "Your mailbox has exceeded its storage limit.",
      "Verify your password within 24 hours or new messages will be deleted.",
    ],
    links: [{ text: "Verify account", href: "https://okikeenterprises.com.mail-verify.co/owa/" }],
    phishing: true,
    reason: "The address only starts with a real name. The real domain is mail-verify.co, read from the right. Helpdesks don't ask you to 'verify your password'.",
  },
  {
    id: "market-order",
    fromName: "Kara Market",
    fromAddress: "orders@karamarket.ng",
    subject: "Your order #KM-55102 has shipped",
    time: "12:20",
    body: [
      "Good news! Your order (1 x phone charger) has shipped and should arrive in 2 to 3 days.",
      "You can track it in the Kara Market app.",
    ],
    links: [{ text: "Track order", href: "https://karamarket.ng/account/orders/KM-55102" }],
    phishing: false,
    reason: "It matches an order you placed, the sender and link use the shop's own domain, and it asks for nothing.",
  },
  {
    id: "ceo-gift-cards",
    fromName: "Mr. Okon (CEO)",
    fromAddress: "okon.ceo.office@outlook.com",
    subject: "Quick favour - are you at your desk?",
    time: "13:05",
    body: [
      "I'm in a meeting and can't talk. I need you to buy 5 gift cards of $100 each for a client right now.",
      "Scratch them and send me the codes. I will refund you today. Keep this between us.",
    ],
    links: [],
    phishing: true,
    reason: "A boss using a personal email, secrecy, urgency and gift cards: a classic CEO fraud.",
  },
  {
    id: "exam-timetable",
    fromName: "Department of Computer Science",
    fromAddress: "exams@cs.okikeuni.edu.ng",
    subject: "Second semester exam timetable",
    time: "14:10",
    body: [
      "Dear students,",
      "The second semester exam timetable is attached and also on the department notice board.",
      "Please report any clashes to your level adviser.",
    ],
    links: [],
    attachment: "exam-timetable.pdf",
    phishing: false,
    reason: "Expected, from the department's own address, a PDF that's also on the notice board, and no request for anything.",
  },
  {
    id: "invoice-docm",
    fromName: "Accounts Payable",
    fromAddress: "accounts@supplierinvoices-ng.com",
    subject: "Overdue invoice INV-20931 attached",
    time: "14:48",
    body: [
      "Please find your overdue invoice attached.",
      "Open the file and click 'Enable Content' to view it properly.",
    ],
    links: [],
    attachment: "INV-20931.docm",
    phishing: true,
    reason: "An unexpected invoice, and a .docm file that asks you to 'Enable Content' turns on macros, a common way to install malware.",
  },
  {
    id: "password-changed",
    fromName: "Crestline Bank",
    fromAddress: "no-reply@crestlinebank.com",
    subject: "Your password was changed",
    time: "15:30",
    body: [
      "The password for your Crestline online banking was changed today at 15:22.",
      "If this was you, you don't need to do anything. If it wasn't, call the number on the back of your card.",
    ],
    links: [],
    phishing: false,
    reason: "It comes from the bank's real domain, has no link, asks for nothing, and tells you to use the number on your card.",
  },
  {
    id: "lottery",
    fromName: "Glonet Promo Team",
    fromAddress: "glonet.anniversary.promo@yahoo.com",
    subject: "You won ₦2,500,000 in our anniversary draw!!!",
    time: "16:02",
    body: [
      "Your phone number won our anniversary draw.",
      "Reply with your full name, bank account number and date of birth to claim your prize.",
    ],
    links: [],
    phishing: true,
    reason: "You can't win a draw you didn't enter. A free Yahoo address and a request for bank details give it away.",
  },
  {
    id: "zoom-invite",
    fromName: "Ada Okafor",
    fromAddress: "ada.okafor@okikeenterprises.com",
    subject: "Study group call - Thursday 6pm",
    time: "16:40",
    body: [
      "Hi all, as we agreed in class, here's the link for Thursday's study group.",
    ],
    links: [{ text: "Join meeting", href: "https://meet.google.com/abc-defg-hij" }],
    phishing: false,
    reason: "From a classmate's address you know, about a call you agreed, with a link to Google Meet's real domain.",
  },
  {
    id: "dhl-fee",
    fromName: "SwiftParcel Express",
    fromAddress: "support@swiftparcel-customs.info",
    subject: "Your parcel is held at customs",
    time: "17:15",
    body: [
      "A parcel addressed to you is held at Lagos customs.",
      "Pay a clearance fee of ₦3,200 with your card to release it.",
    ],
    links: [{ text: "Pay clearance fee", href: "http://swiftparcel-customs.info/pay" }],
    phishing: true,
    reason: "A parcel you weren't expecting, a small fee to get your card details, and a domain that isn't SwiftParcel's.",
  },
];

// ---------- Class 7: Packet journey ----------
export const LAB_HOSTS = ["portal.okike.lab", "files.okike.lab", "library.okike.lab", "mail.okike.lab"];

// ---------- Class 8: Layer sorter ----------
export const LAYER_NAMES = [
  "1 Physical",
  "2 Data Link",
  "3 Network",
  "4 Transport",
  "5 Session",
  "6 Presentation",
  "7 Application",
];

export const LAYER_ITEMS: { id: string; label: string; layer: number; why: string }[] = [
  { id: "http", label: "HTTP (web pages)", layer: 7, why: "HTTP is what your browser speaks: Application layer." },
  { id: "dns", label: "DNS (names to IP addresses)", layer: 7, why: "DNS is a service apps use: Application layer." },
  { id: "smtp", label: "SMTP (sending email)", layer: 7, why: "Email protocols sit at the Application layer." },
  { id: "jpeg", label: "JPEG image format", layer: 6, why: "How data is formatted and encoded: Presentation layer." },
  { id: "encryption", label: "Encrypting and decrypting data for an app (as TLS does)", layer: 6, why: "Translating data, including encryption, belongs to the Presentation layer in the OSI model." },
  { id: "session", label: "Opening, keeping and closing a conversation between two apps", layer: 5, why: "Managing the dialogue is the Session layer's job." },
  { id: "tcp", label: "TCP (reliable delivery, ports)", layer: 4, why: "TCP handles ports, ordering and resending: Transport layer." },
  { id: "udp", label: "UDP (fast delivery, no resend)", layer: 4, why: "UDP is the Transport layer's no-frills option." },
  { id: "ip", label: "IP address", layer: 3, why: "Logical addresses and routing between networks: Network layer." },
  { id: "router", label: "Router", layer: 3, why: "Routers forward packets by IP address: Network layer." },
  { id: "mac", label: "MAC address", layer: 2, why: "Hardware addresses on the local network: Data Link layer." },
  { id: "switch", label: "Switch", layer: 2, why: "Switches forward frames by MAC address: Data Link layer." },
  { id: "cable", label: "Ethernet cable and Wi-Fi radio signals", layer: 1, why: "Bits as electrical or radio signals: Physical layer." },
];
