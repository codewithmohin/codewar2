export type EventItem = { id: string; src: string; w: number; h: number; category: string; tag: string; title: string; desc: string };

export const eventFilters = [
  { id: "all", label: "All" },
  { id: "talks", label: "Leader Talks" },
  { id: "battles", label: "Debates & Battles" },
  { id: "workshops", label: "Workshops & Meetups" },
];

// Event posters and visuals published on interactup.in.
export const events: EventItem[] = [
  {
    "id": "inspire_agam",
    "src": "/img/inspire_agam.webp",
    "w": 541,
    "h": 676,
    "category": "talks",
    "tag": "Leader Talks",
    "title": "Inspire Talk: Agam Agarwal",
    "desc": "Tech Lead Agam Agarwal shares keys to scaling operations and cracking software mastermind frameworks."
  },
  {
    "id": "inspire_rajeev",
    "src": "/img/inspire_rajeev.webp",
    "w": 533,
    "h": 679,
    "category": "talks",
    "tag": "Leader Talks",
    "title": "Inspire Talk: Rajeev Tiwari",
    "desc": "VP-level strategic insights on leading teams, driving execution, and launching soft-skill growth hubs."
  },
  {
    "id": "cfa_talk",
    "src": "/img/cfa_talk.webp",
    "w": 575,
    "h": 723,
    "category": "talks",
    "tag": "Leader Talks",
    "title": "Leader Talk: CA & CFA Elite",
    "desc": "A dedicated masterclass for CA and CFA aspirants on breaking operational and corporate casework bottlenecks."
  },
  {
    "id": "volvo_talk",
    "src": "/img/volvo_talk.webp",
    "w": 508,
    "h": 721,
    "category": "talks",
    "tag": "Leader Talks",
    "title": "Leader Talk: HR Lead, Volvo India",
    "desc": "Deep dive into recruitment psychology, resume casing reviews, and building corporate communication value."
  },
  {
    "id": "paytm_talk",
    "src": "/img/paytm_talk.webp",
    "w": 509,
    "h": 718,
    "category": "talks",
    "tag": "Leader Talks",
    "title": "Leader Talk: VP, Paytm",
    "desc": "Tech operations, scaling customer products, and starting up as early-stage Gen-Z builders."
  },
  {
    "id": "darpan_talk",
    "src": "/img/darpan_talk.webp",
    "w": 521,
    "h": 724,
    "category": "talks",
    "tag": "Leader Talks",
    "title": "Leader Talk: Darpan Vashishtha",
    "desc": "Corporate career blueprints, imposter syndrome elimination, and structured personal branding strategies."
  },
  {
    "id": "bain_talk",
    "src": "/img/bain_talk.webp",
    "w": 473,
    "h": 575,
    "category": "talks",
    "tag": "Leader Talks",
    "title": "Leader Talk: VP, Bain & Company",
    "desc": "Case interview frameworks, casing essentials, and operations mastery from a top-tier consulting leader."
  },
  {
    "id": "speaking_battle_intense",
    "src": "/img/speaking_battle_intense.webp",
    "w": 477,
    "h": 703,
    "category": "battles",
    "tag": "Debates & Battles",
    "title": "Intense Speaking Battle",
    "desc": "A high-energy impromptu debating tournament designed to help students eliminate speaking anxiety."
  },
  {
    "id": "speaking_battle",
    "src": "/img/speaking_battle.webp",
    "w": 861,
    "h": 480,
    "category": "battles",
    "tag": "Debates & Battles",
    "title": "Weekly Speaking Battle",
    "desc": "Weekend active showcases where builders practice impromptu debates under Mrs. Shweta Shukla's coaching."
  },
  {
    "id": "orators_arena",
    "src": "/img/orators_arena.webp",
    "w": 573,
    "h": 717,
    "category": "battles",
    "tag": "Debates & Battles",
    "title": "The Orator's Arena Tournament",
    "desc": "Public speaking battles structured with dynamic topics and peer-evaluated scoring feedback."
  },
  {
    "id": "turncoat",
    "src": "/img/turncoat.webp",
    "w": 568,
    "h": 717,
    "category": "battles",
    "tag": "Debates & Battles",
    "title": "Turncoat Debate Challenge",
    "desc": "Impromptu turncoat round practice to boost mental agility and conquer stage fear in 3 days."
  },
  {
    "id": "hustle_market",
    "src": "/img/hustle_market.webp",
    "w": 717,
    "h": 724,
    "category": "workshops",
    "tag": "Workshops & Meetups",
    "title": "Hustle & Market Masterclass",
    "desc": "Interactive marketing strategies, brand cases, and collaborative startup ideation check sheets."
  },
  {
    "id": "cv_review",
    "src": "/img/cv_review.webp",
    "w": 538,
    "h": 534,
    "category": "workshops",
    "tag": "Workshops & Meetups",
    "title": "CV Review & Mock Interviews",
    "desc": "One-on-one resume feedback directories and casing nutrients to unlock top-tier jobs."
  },
  {
    "id": "meetup_bangalore",
    "src": "/img/meetup_bangalore.webp",
    "w": 478,
    "h": 717,
    "category": "workshops",
    "tag": "Workshops & Meetups",
    "title": "Professional Meetup Bangalore",
    "desc": "Offline city networking mixer bringing CA, MBA, and tech builders together in Bangalore."
  },
  {
    "id": "startup_scaleup",
    "src": "/img/startup_scaleup.webp",
    "w": 497,
    "h": 721,
    "category": "workshops",
    "tag": "Workshops & Meetups",
    "title": "StartUp to ScaleUp: Satya Mehta",
    "desc": "Founding operations checklists, minimum viable products, and pitch frameworks for early-stage builders."
  }
];
