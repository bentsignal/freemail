/* eslint-disable max-lines -- Seed fixture data reads best as one list. */

import type {
  DemoAccount,
  DemoCleanView,
  DemoMessage,
} from "./devSeedFixtures";

/**
 * The isolated backend's seeded mailbox (`scripts/backend.sh seed`): three
 * fake accounts and about forty threads dated relative to now, with pinned,
 * unread, read, archived, and spam mail, plus mail filed outside the inbox the
 * way an import leaves it. Every address uses a reserved
 * domain, so screenshots of it are safe to publish.
 */
export const ISOLATED_OWNER_NAME = "Alex Rivera";

export const ISOLATED_ACCOUNTS = [
  {
    key: "gmail",
    provider: "gmail",
    remoteAccountId: "isolated-gmail-account",
    address: "alex.rivera@example.com",
    displayName: "Personal",
  },
  {
    key: "microsoft",
    provider: "microsoft",
    remoteAccountId: "isolated-microsoft-account",
    address: "alex@northwind.example",
    displayName: "Northwind",
  },
  {
    key: "icloud",
    provider: "icloud",
    remoteAccountId: "isolated-icloud-account",
    address: "alex.rivera@example.net",
    displayName: "iCloud",
  },
  {
    key: "hosted",
    provider: "hosted",
    remoteAccountId: "alex@rivera.example",
    address: "alex@rivera.example",
    displayName: "Rivera",
  },
] as const satisfies readonly DemoAccount[];

type Seed = Pick<
  DemoMessage,
  | "account"
  | "subject"
  | "snippet"
  | "category"
  | "attachment"
  | "labels"
  | "placement"
> & {
  from: [name: string, address: string];
  hoursAgo: number;
  unread?: boolean;
  pinned?: boolean;
  body?: string;
  html?: string;
  cleanView?: DemoCleanView;
  thread?: string;
  /** Alex sent this to `from`. */
  sent?: true;
};

const NEWSLETTER_HTML = [
  '<table width="100%" cellpadding="0" cellspacing="0" style="font-family:Georgia,serif;color:#1f2933">',
  '<tr><td style="padding:24px 20px;background:#f4efe6;text-align:center">',
  '<h1 style="margin:0;font-size:26px">Trailhead Weekly</h1>',
  '<p style="margin:6px 0 0;font-size:14px;color:#52606d">Five trails worth the drive this weekend</p>',
  "</td></tr>",
  '<tr><td style="padding:20px">',
  "<p>Fall color is peaking along the ridge. We picked five hikes for every pace, from a flat lakeside loop to a full-day summit.</p>",
  '<p><a href="https://example.com/trails/ridge-loop" target="_blank">Ridge Loop, 4.2 miles</a> is the pick for families.</p>',
  '<p><a href="https://example.com/trails/summit" target="_blank">Summit Trail, 9.8 miles</a> rewards an early start.</p>',
  '<p style="text-align:center;margin:28px 0"><a href="https://example.com/trails" target="_blank" style="display:inline-block;padding:12px 22px;background:#1f2933;color:#ffffff;text-decoration:none;border-radius:6px">See all five trails</a></p>',
  '<p style="font-size:13px;color:#52606d">Questions? Write to <a href="mailto:hello@trailhead.example" target="_blank">hello@trailhead.example</a>.</p>',
  "</td></tr></table>",
].join("");

const PASSWORD_RESET_CODE =
  "3f9a1c7e5b2d4086a1e9c3b7f5d2a8e4-8a3b5e7d9c2c4f6a8e1b6d8d0c1e5f7a1b3b4d0e9c2f4f9a2b4e6d7e1c3f5a8a3b5e7d9c2c4f6a8e1b6d8d0c1e5f7a1b3b4d0e9c2f4f9a2b4e6d7e1c3f5a8a3b5e7d9c2c4f6a8e1b6d8d0c1e5f7a1b3b4d0e9c2f4f9a2b4e6d7e1c3f5a8a3b5e7d9c2c4f6a8e1b6d8d0c1e5f7a1b3b4d0e9c2f4f";

const PASSWORD_RESET_HTML = [
  '<table width="100%" cellpadding="0" cellspacing="0" style="font-family:Helvetica,Arial,sans-serif;color:#1f2933;background:#f4f4f4">',
  '<tr><td style="padding:32px 24px;background:#ffffff">',
  '<h1 style="margin:0 0 24px;font-size:24px">A password reset was requested for your Skyline account</h1>',
  '<table cellpadding="0" cellspacing="0"><tr><td bgcolor="#f6821f" style="border-radius:4px;padding:12px 22px"><a href="https://example.com/reset-password?token=demo" target="_blank" style="color:#ffffff;font-weight:bold;text-decoration:none">Reset password</a></td></tr></table>',
  "<p>Click the button above to reset your password, or enter this code on the password reset page:</p>",
  `<p style="padding:16px;background:#f4f4f4;font-family:Courier,monospace;font-weight:bold;text-align:center;word-break:break-all">${PASSWORD_RESET_CODE}</p>`,
  '<p>This code expires in 2 hours. If it has expired, you can <a href="https://example.com/forgot-password" target="_blank">request a new one</a>.</p>',
  "</td></tr></table>",
].join("");

const PRIYA_FIRST =
  "We're thinking the new ramen place on 5th. 7:30 work for you? Jordan's coming too.";

const SEEDS = [
  {
    account: "microsoft",
    from: ["Maya Chen", "maya@northwind.example"],
    subject: "Can we move tomorrow's review?",
    snippet: "Could we start at 11 instead of 10? My customer call runs long.",
    category: "action_required",
    hoursAgo: 0.2,
    unread: true,
    pinned: true,
  },
  {
    account: "gmail",
    from: ["Harbor Outfitters", "orders@harbor.example"],
    subject: "Your order has shipped",
    snippet: "Order #1842 arrives tomorrow between 10 AM and 2 PM.",
    category: "transactional",
    hoursAgo: 0.5,
    unread: true,
    pinned: true,
  },
  {
    account: "hosted",
    from: ["Morgan Lee", "morgan@studio.example"],
    subject: "Re: Brand refresh kickoff",
    snippet:
      "Thursday at 10 works for us. I'll bring the first round of directions.",
    category: "action_required",
    hoursAgo: 3,
    unread: true,
  },
  {
    account: "hosted",
    from: ["Fathom Hosting", "billing@fathom.example"],
    subject: "Your invoice for November",
    snippet: "Your monthly invoice is ready. The total is $12.00.",
    category: "transactional",
    hoursAgo: 30,
  },
  {
    account: "icloud",
    from: ["Jordan Rivera", "jordan@example.org"],
    subject: "Photos from the weekend",
    snippet:
      "I finally copied over the photos from Sunday. The lake one is great.",
    category: "personal",
    hoursAgo: 1,
    pinned: true,
    attachment: {
      remoteAttachmentId: "isolated-lake-photo",
      fileName: "lake.jpg",
      contentType: "image/jpeg",
      size: 842_194,
    },
  },
  {
    account: "gmail",
    from: ["Trailhead Weekly", "news@trailhead.example"],
    subject: "Five trails worth the drive this weekend",
    snippet: "Fall color is peaking along the ridge. We picked five hikes.",
    category: "newsletter",
    hoursAgo: 1.2,
    body: "Fall color is peaking along the ridge. We picked five hikes for every pace.\n\nRidge Loop, 4.2 miles: https://example.com/trails/ridge-loop\nSummit Trail, 9.8 miles: https://example.com/trails/summit\n\nSee all five trails: https://example.com/trails",
    html: NEWSLETTER_HTML,
    cleanView: {
      markdown:
        "Fall color is peaking along the ridge. We picked five hikes for every pace, from a flat lakeside loop to a full-day summit.\n\n[Ridge Loop, 4.2 miles](https://example.com/trails/ridge-loop) is the pick for families.\n\n[Summit Trail, 9.8 miles](https://example.com/trails/summit) rewards an early start.\n\n[See all five trails](https://example.com/trails)",
      summaryMarkdown:
        "Five fall hikes picked for this weekend, from a flat lakeside loop to a full-day summit.\n\n- **Ridge Loop**, 4.2 miles, good for families\n- **Summit Trail**, 9.8 miles, start early\n\n[See all five trails](https://example.com/trails)",
    },
  },
  {
    account: "gmail",
    from: ["Skyline", "noreply@skyline.example"],
    subject: "Reset your Skyline password",
    snippet: "A password reset was requested for your Skyline account.",
    category: "transactional",
    hoursAgo: 0.15,
    unread: true,
    body: `A password reset was requested for your Skyline account.\n\nEnter this code on the password reset page:\n\n${PASSWORD_RESET_CODE}\n\nThis code expires in 2 hours.`,
    html: PASSWORD_RESET_HTML,
    cleanView: {
      markdown:
        "A password reset was requested for your Skyline account.\n\nClick the button to reset your password, or enter the code below on the password reset page. It expires in 2 hours. If it has expired, [request a new one](https://example.com/forgot-password).",
      summaryMarkdown:
        "A password reset was requested for your Skyline account. The code expires in 2 hours. If you didn't ask for it, ignore this email.",
      code: { label: "Password reset code", value: PASSWORD_RESET_CODE },
    },
  },
  {
    account: "icloud",
    from: ["Lumen Accounts", "no-reply@lumen.example"],
    subject: "Your Lumen sign-in code",
    snippet: "Use 482 913 to finish signing in. It expires in 10 minutes.",
    category: "transactional",
    hoursAgo: 0.1,
    unread: true,
    body: "Use 482913 to finish signing in to Lumen. It expires in 10 minutes.\n\nIf you didn't try to sign in, you can ignore this email.",
    html: '<div style="font-family:-apple-system,Helvetica,sans-serif;padding:16px"><p>Use this code to finish signing in to Lumen:</p><p style="font-size:30px;letter-spacing:6px;font-weight:700">482913</p><p>It expires in 10 minutes. If you didn\'t try to sign in, <a href="https://example.com/security" target="_blank">secure your account</a>.</p></div>',
    cleanView: {
      markdown:
        "Use this code to finish signing in to Lumen. It expires in 10 minutes. If you didn't try to sign in, [secure your account](https://example.com/security).",
      summaryMarkdown:
        "A sign-in code for Lumen. It expires in 10 minutes. If you didn't try to sign in, you can ignore it.",
      code: { label: "Sign-in code", value: "482913" },
    },
  },
  {
    account: "microsoft",
    from: ["Northwind Billing", "billing@vendor.example"],
    subject: "Invoice 4401 is due Friday",
    snippet: "Invoice 4401 for $286.00 is attached and due this Friday.",
    category: "action_required",
    hoursAgo: 1.5,
    unread: true,
    pinned: true,
    attachment: {
      remoteAttachmentId: "isolated-invoice-pdf",
      fileName: "invoice-4401.pdf",
      contentType: "application/pdf",
      size: 92_410,
    },
  },
  {
    account: "gmail",
    from: ["Priya Patel", "priya@example.org"],
    subject: "Dinner Thursday?",
    snippet: "We're thinking the new ramen place on 5th. 7:30 work for you?",
    category: "personal",
    hoursAgo: 6,
    thread: "dinner",
    body: `Hi Alex,\n\n${PRIYA_FIRST}\n\nPriya\n\n--\nPriya Patel\nSent from my iPhone`,
    cleanView: {
      markdown: `Hi Alex,\n\n${PRIYA_FIRST}\n\nPriya`,
      summaryMarkdown:
        "Priya suggests the new ramen place on 5th, Thursday at 7:30, with Jordan.",
    },
  },
  {
    account: "gmail",
    from: ["Priya Patel", "priya@example.org"],
    subject: "Re: Dinner Thursday?",
    snippet: "Sounds great. Could we make it 8?",
    category: "personal",
    hoursAgo: 4,
    thread: "dinner",
    sent: true,
    body: `Sounds great. Could we make it 8? I'm at the climbing gym until 7:15.\n\nAlex\n\nOn Thu, Priya Patel <priya@example.org> wrote:\n> Hi Alex,\n>\n> ${PRIYA_FIRST}\n>\n> Priya`,
  },
  {
    account: "gmail",
    from: ["Priya Patel", "priya@example.org"],
    subject: "Re: Dinner Thursday?",
    snippet: "8 is perfect. I'll book a table for three under Patel.",
    category: "personal",
    hoursAgo: 2,
    unread: true,
    thread: "dinner",
    body: "8 is perfect. I'll book a table for three under Patel.\n\nPriya\n\n--\nPriya Patel\nSent from my iPhone\n\nOn Thu, Alex Rivera <alex.rivera@example.com> wrote:\n> Sounds great. Could we make it 8? I'm at the climbing gym until 7:15.",
    cleanView: {
      markdown:
        "8 is perfect. I'll book a table for three under Patel.\n\nPriya",
      summaryMarkdown: "Priya will book a table for three at 8.",
    },
  },
  {
    account: "microsoft",
    from: ["Sam Okafor", "sam@northwind.example"],
    subject: "Q4 roadmap draft",
    snippet:
      "Here's the first pass at the Q4 roadmap. Comments welcome by Monday.",
    category: "action_required",
    hoursAgo: 3,
    unread: true,
    attachment: {
      remoteAttachmentId: "isolated-roadmap",
      fileName: "q4-roadmap.key",
      contentType: "application/x-iwork-keynote-sffkey",
      size: 4_210_334,
    },
  },
  {
    account: "gmail",
    from: ["Developer Tools", "security@devtools.example"],
    subject: "A new sign-in needs your review",
    snippet: "A new device signed in from Richmond, Virginia.",
    category: "action_required",
    hoursAgo: 4,
  },
  {
    account: "icloud",
    from: ["City Library", "holds@library.example"],
    subject: "Your hold is ready for pickup",
    snippet: "The Overstory is waiting for you at the Main Street branch.",
    category: "notification",
    hoursAgo: 5,
    unread: true,
  },
  {
    account: "gmail",
    from: ["The Morning Brief", "news@brief.example"],
    subject: "Tuesday: markets, weather, and a long read",
    snippet:
      "Three things to know this morning, plus a story worth your commute.",
    category: "newsletter",
    hoursAgo: 6,
  },
  {
    account: "microsoft",
    from: ["Lena Novak", "lena@northwind.example"],
    subject: "Re: Offsite venue options",
    snippet: "I called both places. The lakeside one can hold 40 people.",
    category: "action_required",
    hoursAgo: 7,
    unread: true,
    thread: "offsite",
  },
  {
    account: "gmail",
    from: ["Metro Transit", "alerts@transit.example"],
    subject: "Service change on the Blue Line",
    snippet: "Weekend trains will run every 20 minutes for track work.",
    category: "notification",
    hoursAgo: 9,
  },
  {
    account: "icloud",
    from: ["Dr. Kim's Office", "frontdesk@dental.example"],
    subject: "Appointment reminder",
    snippet: "You're scheduled for a cleaning next Wednesday at 9:00 AM.",
    category: "transactional",
    hoursAgo: 11,
  },
  {
    account: "gmail",
    from: ["Casey Lee", "casey@example.com"],
    subject: "Trail run Saturday",
    snippet: "Meeting at the north trailhead at 8. Bring water, it'll be hot.",
    category: "personal",
    hoursAgo: 14,
    unread: true,
  },
  {
    account: "microsoft",
    from: ["Build Bot", "ci@northwind.example"],
    subject: "Nightly build passed",
    snippet: "All 1,284 checks passed on main in 14 minutes.",
    category: "notification",
    hoursAgo: 16,
  },
  {
    account: "gmail",
    from: ["Fern & Fig", "hello@fernfig.example"],
    subject: "Your table is confirmed",
    snippet: "Party of four, Friday at 7:00 PM. Reply to change your booking.",
    category: "transactional",
    hoursAgo: 20,
  },
  {
    account: "icloud",
    from: ["Jordan Rivera", "jordan@example.org"],
    subject: "Mom's birthday",
    snippet:
      "Want to split a gift? I was thinking a nice pair of gardening gloves.",
    category: "personal",
    hoursAgo: 24,
    unread: true,
  },
  {
    account: "microsoft",
    from: ["People Team", "people@northwind.example"],
    subject: "Open enrollment ends Friday",
    snippet: "Review your benefits selections before the window closes.",
    category: "action_required",
    hoursAgo: 28,
  },
  {
    account: "gmail",
    from: ["Cloud Storage", "billing@storage.example"],
    subject: "Your receipt for October",
    snippet: "Thanks for your payment of $2.99 for 200 GB of storage.",
    category: "transactional",
    hoursAgo: 32,
    attachment: {
      remoteAttachmentId: "isolated-storage-receipt",
      fileName: "receipt-october.pdf",
      contentType: "application/pdf",
      size: 41_202,
    },
  },
  {
    account: "gmail",
    from: ["Design Weekly", "digest@designweekly.example"],
    subject: "Five type specimens worth bookmarking",
    snippet: "This week: variable fonts, grid systems, and a new serif.",
    category: "newsletter",
    hoursAgo: 36,
  },
  {
    account: "microsoft",
    from: ["Maya Chen", "maya@northwind.example"],
    subject: "Customer notes from Acme",
    snippet: "They want SSO before renewal. Notes attached from today's call.",
    category: "action_required",
    hoursAgo: 40,
    attachment: {
      remoteAttachmentId: "isolated-acme-notes",
      fileName: "acme-call-notes.docx",
      contentType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      size: 38_510,
    },
  },
  {
    account: "icloud",
    from: ["Green Grocer", "orders@grocer.example"],
    subject: "Your delivery is on its way",
    snippet: "Your groceries will arrive between 5 and 6 PM.",
    category: "transactional",
    hoursAgo: 44,
  },
  {
    account: "gmail",
    from: ["Ravi Shah", "ravi@example.com"],
    subject: "Book club pick",
    snippet: "Next month is Piranesi. Short and strange, you'll like it.",
    category: "personal",
    hoursAgo: 50,
  },
  {
    account: "microsoft",
    from: ["IT Helpdesk", "it@northwind.example"],
    subject: "Laptop refresh scheduled",
    snippet: "Your new laptop is ready. Pick it up from the third floor.",
    category: "notification",
    hoursAgo: 56,
  },
  {
    account: "gmail",
    from: ["Airline Check-in", "checkin@air.example"],
    subject: "Check in for your flight to Denver",
    snippet: "Flight 482 departs Thursday at 6:15 AM. Check in now.",
    category: "transactional",
    hoursAgo: 62,
    unread: true,
  },
  {
    account: "icloud",
    from: ["Neighborhood Assoc.", "board@neighbors.example"],
    subject: "Street fair volunteers",
    snippet: "We still need two people for the lemonade stand on Saturday.",
    category: "newsletter",
    hoursAgo: 70,
  },
  {
    account: "gmail",
    from: ["Photo Prints", "studio@prints.example"],
    subject: "Your prints are ready",
    snippet: "Twelve 4x6 prints are ready for pickup.",
    category: "transactional",
    hoursAgo: 80,
  },
  {
    account: "microsoft",
    from: ["Sam Okafor", "sam@northwind.example"],
    subject: "Lunch and learn next week",
    snippet: "I'll walk through the new deploy pipeline. Pizza provided.",
    category: "notification",
    hoursAgo: 90,
  },
  {
    account: "gmail",
    from: ["Running Club", "club@runners.example"],
    subject: "November training plan",
    snippet: "Four weeks of base miles before the turkey trot.",
    category: "newsletter",
    hoursAgo: 100,
  },
  {
    account: "icloud",
    from: ["Priya Patel", "priya@example.org"],
    subject: "Recipe you asked for",
    snippet: "Here's the lemon pasta. Don't skip the zest.",
    category: "personal",
    hoursAgo: 120,
  },
  {
    account: "gmail",
    from: ["Podcast Weekly", "hello@podcasts.example"],
    subject: "New episodes from shows you follow",
    snippet: "Three new episodes, including a two-part history special.",
    category: "newsletter",
    hoursAgo: 140,
  },
  {
    account: "gmail",
    from: ["Priya Patel", "priya@example.org"],
    subject: "Re: Dinner Thursday?",
    snippet: "Perfect, I'll book for four.",
    category: "personal",
    hoursAgo: 1.8,
    unread: true,
    thread: "dinner",
  },
  {
    account: "microsoft",
    from: ["Alex Rivera", "alex@northwind.example"],
    subject: "Offsite venue options",
    snippet: "Can someone call the two venues and check capacity?",
    category: "action_required",
    hoursAgo: 30,
    thread: "offsite",
  },
  {
    account: "gmail",
    from: ["Home Insurance", "policy@insure.example"],
    subject: "Your policy renewal",
    snippet: "Your homeowner's policy renews next month. No action needed.",
    category: "transactional",
    hoursAgo: 150,
    placement: "archive",
  },
  {
    account: "microsoft",
    from: ["Lena Novak", "lena@northwind.example"],
    subject: "Slides from Monday",
    snippet: "Here are the slides from the all-hands.",
    category: "notification",
    hoursAgo: 160,
    placement: "archive",
    attachment: {
      remoteAttachmentId: "isolated-allhands-slides",
      fileName: "all-hands.pdf",
      contentType: "application/pdf",
      size: 2_301_120,
    },
  },
  {
    account: "icloud",
    from: ["Jordan Rivera", "jordan@example.org"],
    subject: "Thanksgiving plans",
    snippet: "Mom says dinner's at 3. I'm bringing pie.",
    category: "personal",
    hoursAgo: 170,
    placement: "archive",
  },
  {
    account: "gmail",
    from: ["Harbor Outfitters", "orders@harbor.example"],
    subject: "Your return was received",
    snippet: "Your refund of $48.00 is on its way.",
    category: "transactional",
    hoursAgo: 180,
    placement: "archive",
  },
  {
    account: "microsoft",
    from: ["Build Bot", "ci@northwind.example"],
    subject: "Nightly build failed",
    snippet: "Two checks failed on main. See the run for details.",
    category: "notification",
    hoursAgo: 190,
    placement: "archive",
  },
  {
    account: "gmail",
    from: ["Prize Center", "winner@prizes.example"],
    subject: "You've been selected!!!",
    snippet: "Claim your $1,000 gift card before midnight.",
    category: "noise",
    hoursAgo: 8,
    unread: true,
    placement: "spam",
  },
  {
    account: "icloud",
    from: ["Account Security", "verify@accounts.example"],
    subject: "Urgent: verify your account",
    snippet: "Your account will be suspended unless you confirm your details.",
    category: "noise",
    hoursAgo: 18,
    unread: true,
    placement: "spam",
  },
  {
    account: "gmail",
    from: ["Crypto Gains", "invest@gains.example"],
    subject: "Turn $100 into $10,000",
    snippet: "Our members doubled their money last month.",
    category: "noise",
    hoursAgo: 26,
    placement: "spam",
  },
  {
    account: "microsoft",
    from: ["Pharmacy Deals", "deals@pharmacy.example"],
    subject: "80% off today only",
    snippet: "Limited stock. Order now.",
    category: "noise",
    hoursAgo: 46,
    placement: "spam",
  },
  {
    account: "hosted",
    from: ["Casa Alfama", "stay@alfama.example"],
    subject: "Lisbon itinerary",
    snippet: "Check-in is at 3pm. The tram stop is two minutes away.",
    category: "transactional",
    hoursAgo: 400,
    placement: "folder",
    labels: ["folder:Projects/Trips"],
  },
  {
    account: "hosted",
    from: ["Sintra Ferries", "tickets@ferries.example"],
    subject: "Your ferry tickets to Sintra",
    snippet: "Two adult tickets, departing 9:40am from Cais do Sodré.",
    category: "transactional",
    hoursAgo: 410,
    placement: "folder",
    labels: ["folder:Projects/Trips"],
  },
  {
    account: "hosted",
    from: ["Oak Street Property", "leasing@oakstreet.example"],
    subject: "Lease renewal signed",
    snippet:
      "Your signed renewal is attached. Thanks for staying another year.",
    category: "transactional",
    hoursAgo: 520,
    placement: "folder",
    labels: ["archive"],
  },
  {
    account: "hosted",
    from: ["Lens Repair Co", "service@lensrepair.example"],
    subject: "Camera repair invoice",
    snippet: "Sensor cleaning and a new shutter button: $112.00, paid.",
    category: "transactional",
    hoursAgo: 640,
    placement: "folder",
    labels: ["folder:Receipts"],
  },
  {
    account: "hosted",
    from: ["Cruise Rewards", "prize@cruise.example"],
    subject: "Claim your free Lisbon cruise",
    snippet: "You were picked for a free cruise. Reply with your card number.",
    category: "noise",
    hoursAgo: 300,
    placement: "folder",
    labels: ["junk"],
  },
  {
    account: "icloud",
    from: ["City Library", "holds@library.example"],
    subject: "Your hold is ready",
    snippet: "Pick up 'The Lisbon Traviata' by Friday.",
    category: "notification",
    hoursAgo: 700,
    placement: "folder",
    labels: ["Library"],
  },
  {
    account: "gmail",
    from: ["Sam Okafor", "sam@example.org"],
    subject: "Reunion photos",
    snippet: "Finally uploaded everything from the reunion. Lisbon next year?",
    category: "personal",
    hoursAgo: 800,
    placement: "folder",
    labels: [],
  },
] satisfies Seed[];

export function isolatedMailbox(now: number) {
  return SEEDS.map((seed: Seed, index) => {
    const id = `isolated-${index}`;
    const [name, address] = seed.from;
    return {
      account: seed.account,
      remoteMessageId: id,
      remoteThreadId: `isolated-thread-${seed.thread ?? index}`,
      internetMessageId: `<${id}@seed.example>`,
      from: { address, name },
      subject: seed.subject,
      snippet: seed.snippet,
      body: seed.body ?? `${seed.snippet}\n\n${name}`,
      ...(seed.html ? { html: seed.html } : {}),
      ...(seed.cleanView ? { cleanView: seed.cleanView } : {}),
      receivedAt: Math.round(now - seed.hoursAgo * 60 * 60 * 1000),
      isRead: seed.unread !== true,
      ...(seed.sent ? { sent: true } : {}),
      isPinned: seed.pinned === true,
      category: seed.category,
      importance: seed.category === "noise" ? 0.05 : 0.5,
      confidence: 0.9,
      reason: "Seeded demo mail.",
      summary: seed.snippet,
      shouldEmbed: false,
      ...(seed.attachment ? { attachment: seed.attachment } : {}),
      ...(seed.placement ? { placement: seed.placement } : {}),
      ...(seed.labels ? { labels: seed.labels } : {}),
      recipientName: ISOLATED_OWNER_NAME,
    } satisfies DemoMessage;
  });
}
