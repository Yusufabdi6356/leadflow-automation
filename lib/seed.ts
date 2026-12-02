import type { RawLead, Trigger } from "./types";

/**
 * Twelve sample submissions, oldest first. Every person and company is made up.
 * Two of them are meant to stop early: one duplicate and one invalid webhook call.
 */
export const SEED_LEADS: Array<{ trigger: Trigger; minutesAgo: number; payload: RawLead }> = [
  {
    trigger: "form",
    minutesAgo: 2890,
    payload: {
      name: "Priya Nandakumar",
      email: "priya@tidewaterortho.example",
      company: "Tidewater Orthodontics",
      budget: "15-50k",
      message:
        "Our front desk sends appointment reminders and intake forms by hand from a spreadsheet. We want this automated end to end, ideally before our second clinic opens in March.",
    },
  },
  {
    trigger: "form",
    minutesAgo: 2655,
    payload: {
      name: "Marcus Bell",
      email: "marcus.bell.sample@gmail.com",
      company: "",
      budget: "lt5k",
      message: "Looking for someone to build a simple website for my food truck with the menu and weekly locations.",
    },
  },
  {
    trigger: "form",
    minutesAgo: 2310,
    payload: {
      name: "Elena Sokolova",
      email: "elena@brightquill.io",
      company: "Brightquill Labs",
      budget: "50k+",
      message:
        "We are a seed-stage SaaS and need a product analytics dashboard on top of our usage data, plus a small data warehouse. Urgent: investor demo in three weeks.",
    },
  },
  {
    trigger: "form",
    minutesAgo: 1985,
    payload: {
      name: "Owen Achterberg",
      email: "owen@harborlinefreight.example",
      company: "Harborline Freight",
      budget: "15-50k",
      message:
        "Our dispatch team copies orders from email into our TMS all day. Can you build an AI workflow that extracts the order details and creates loads automatically?",
    },
  },
  {
    trigger: "form",
    minutesAgo: 1720,
    payload: {
      name: "Sofia Marín",
      email: "sofia@casamarin-ceramics.example",
      company: "Casa Marín Ceramics",
      budget: "5-15k",
      message: "We need a new brand identity and logo, then a redesign of our online store to match it.",
    },
  },
  {
    trigger: "api",
    minutesAgo: 1404,
    payload: {
      name: "Rank Boost Team",
      email: "offers@rankboost-pro.net",
      company: "Rank Boost Pro",
      budget: "lt5k",
      message:
        "Guaranteed first page SEO ranking and 500 backlinks at the best price! Click here http://rankboost-pro.net/deal and http://rankboost-pro.net/guest-post",
    },
  },
  {
    trigger: "form",
    minutesAgo: 1170,
    payload: {
      name: "Grace Oduya",
      email: "g.oduya@fernhill.edu",
      company: "Fernhill Community College",
      budget: "5-15k",
      message:
        "Enrollment reporting takes us a week every term. We would like a dashboard that reads our CSV exports and shows the numbers by programme.",
    },
  },
  {
    trigger: "form",
    minutesAgo: 905,
    payload: {
      name: "Jonas Weber",
      email: "jonas@kleinwerk.de",
      company: "Kleinwerk GmbH",
      budget: "15-50k",
      message:
        "We resell automation projects in the DACH region and are looking for a white-label build partner for two or three projects a quarter.",
    },
  },
  {
    trigger: "form",
    minutesAgo: 640,
    payload: {
      name: "Priya Nandakumar",
      email: "Priya@TidewaterOrtho.example",
      company: "Tidewater Orthodontics",
      budget: "15-50k",
      message: "Following up on my message from Monday about automating reminders and intake. Is anyone free for a call this week?",
    },
  },
  {
    trigger: "form",
    minutesAgo: 415,
    payload: {
      name: "Liam Carter",
      email: "liam.carter.sample@outlook.com",
      company: "",
      budget: "unsure",
      message: "Hi, are you hiring junior developers? I would love to send my portfolio and CV.",
    },
  },
  {
    trigger: "form",
    minutesAgo: 182,
    payload: {
      name: "Hana Kobayashi",
      email: "hana@lumenpath.ai",
      company: "Lumenpath AI",
      budget: "50k+",
      message:
        "We need a support chatbot that answers from our docs (RAG), hands off to a human, and has a small admin panel for the team. We want to launch ASAP.",
    },
  },
  {
    trigger: "api",
    minutesAgo: 37,
    payload: { name: "R", email: "not-an-email", budget: "cheap", message: "hi" },
  },
];

/** Pool for the "Send test lead" button. The email gets a random suffix so it never dedupes. */
export const TEST_LEADS: RawLead[] = [
  {
    name: "Dara Whitlock",
    company: "Ashgrove Vets",
    domain: "ashgrovevets.example",
    budget: "15-50k",
    message:
      "We run four vet clinics and want our booking form, reminders and review requests automated. Our current process is all manual and we want it live before the new year.",
  },
  {
    name: "Tomás Reyes",
    company: "Northpier Capital",
    domain: "northpiercapital.example",
    budget: "50k+",
    message:
      "We need an internal dashboard that pulls portfolio metrics from three systems and a weekly PDF report for partners. Deadline is end of quarter.",
  },
  {
    name: "Amara Okafor",
    company: "Little Loom Goods",
    domain: "littleloomgoods.example",
    budget: "5-15k",
    message: "Looking for a refreshed brand identity and packaging design for our textile shop, then a new landing page.",
  },
  {
    name: "Felix Brandt",
    company: "Corvane Software",
    domain: "corvane.example",
    budget: "15-50k",
    message:
      "We want an AI agent that reads inbound support emails, tags them and drafts replies in our helpdesk. We have about 400 emails a day.",
  },
].map(({ domain, ...rest }) => ({ ...rest, email: `${String(rest.name).split(" ")[0].normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()}@${domain}` }));

export function randomTestLead(random: () => number = Math.random): RawLead {
  const base = TEST_LEADS[Math.floor(random() * TEST_LEADS.length)];
  const suffix = Math.floor(random() * 36 ** 4)
    .toString(36)
    .padStart(4, "0");
  const [local, domain] = String(base.email).split("@");
  return { ...base, email: `${local}.${suffix}@${domain}` };
}
