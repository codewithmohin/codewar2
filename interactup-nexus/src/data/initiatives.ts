export type Category = "Community" | "Wellness" | "Speaking" | "Career" | "Startups" | "Creative";
export type Initiative = {
  id: string;
  name: string;
  category: Category;
  cost: string;
  rhythm: string;
  desc: string;
  offers: string;
  url: string;
  cta: string;
  image: string;
  accent: "coral" | "sage" | "lavender" | "gold";
};

// All registration links are copied unchanged from interactup.in.
export const initiatives: Initiative[] = [
  { id: "whatsapp", name: "InteractUp WhatsApp Official", category: "Community", cost: "Free", rhythm: "Always open", accent: "coral",
    desc: "The main entry point to talk, interact and join weekend debates.",
    offers: "Weekend debates, speech contests and open fluency rounds. Your way into the Inner Circle.",
    url: "https://chat.whatsapp.com/HrgxdxPQEn9DAlp4PFH6d0", cta: "Join on WhatsApp", image: "/img/speaking_battle.webp" },
  { id: "connect", name: "Connect Circle", category: "Wellness", cost: "Free", rhythm: "Bi-weekly", accent: "sage",
    desc: "Curated circles of 10-12 peers for emotional support, social wellness and real friendship.",
    offers: "Bi-weekly online catch-ups, offline meetups, a judgment-free space.",
    url: "https://forms.gle/EJ5njy2RpcLyCZdo7", cta: "Register", image: "/img/meetup_bangalore.webp" },
  { id: "fluency", name: "Certified Fluency Coaching", category: "Speaking", cost: "Free coaching", rhythm: "Weekly batches", accent: "coral",
    desc: "Weekly 4-person coaching with Mrs. Shweta Shukla to beat stage fear.",
    offers: "Impromptu speaking games, body language tutoring, verified winner badges.",
    url: "https://forms.gle/SZy3e6jAoV2F4b1NA", cta: "Secure a slot", image: "/img/orators_arena.webp" },
  { id: "linkedin", name: "LinkedIn Personal Branding", category: "Career", cost: "Paid (2500 Rs)", rhythm: "Lifetime access", accent: "gold",
    desc: "A mastermind group to grow organic LinkedIn reach and build a confident personal brand.",
    offers: "Weekly content prompts, profile audits, joint mastermind sessions.",
    url: "https://lnkd.in/dD9iUi76", cta: "View details", image: "/img/cv_review.webp" },
  { id: "mind", name: "Mind Nutrients Peer Network", category: "Speaking", cost: "Invite only", rhythm: "Weekly", accent: "lavender",
    desc: "An invite-only network where members take turns teaching a topic in 10 minutes.",
    offers: "Learn 6 topics in an hour, practise structuring your thoughts.",
    url: "https://forms.gle/HPDf9FKAobU9k91t7", cta: "Apply", image: "/img/inspire_agam.webp" },
  { id: "blueprint", name: "Blueprint Syndicate Partners", category: "Startups", cost: "Free partner program", rhythm: "Execution based", accent: "coral",
    desc: "Join the core team as a partner to co-create and launch community projects.",
    offers: "Core-team operations experience, portfolio projects, leadership mentorship.",
    url: "https://forms.gle/HYiU5XBBmQqhFTzx6", cta: "Apply", image: "/img/startup_scaleup.webp" },
  { id: "theatre", name: "Weirdo Theatre Collective", category: "Creative", cost: "Free", rhythm: "Weekend practice", accent: "lavender",
    desc: "A creative collective for writers, actors and artists. Beginners are welcome.",
    offers: "Script-reading rounds, performance practice, storytelling.",
    url: "https://forms.gle/PW6s6u4vn4RMKpxs8", cta: "Volunteer", image: "/img/turncoat.webp" },
  { id: "mba", name: "Professionals Group (MBA)", category: "Career", cost: "Free", rhythm: "City meetups", accent: "gold",
    desc: "Local networking meetups for MBA and CA professionals.",
    offers: "City chapters, referrals, friendships beyond LinkedIn.",
    url: "https://forms.gle/VrsZXdP883nYTSEh6", cta: "Submit details", image: "/img/meetup_bangalore.webp" },
  { id: "nonmba", name: "Professionals Group (Non-MBA)", category: "Career", cost: "Free", rhythm: "City meetups", accent: "gold",
    desc: "Local corporate chapters and referrals for working professionals.",
    offers: "City chapters, referrals, a supportive peer network.",
    url: "https://forms.gle/LbWEk6DzjZNLBHP2A", cta: "Submit details", image: "/img/hustle_market.webp" },
];

export const accentClass: Record<Initiative["accent"], string> = {
  coral: "bg-coral", sage: "bg-sage", lavender: "bg-lavender", gold: "bg-gold",
};
