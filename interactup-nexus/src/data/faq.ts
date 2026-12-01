export type Faq = { q: string; a: string; points?: string[] };

// Answer-first copy: each answer leads with the direct answer in the first
// sentence, then adds detail. Keep this in sync with the FAQPage JSON-LD in index.html.
export const faqs: Faq[] = [
  {
    q: "What is InteractUp?",
    a: "InteractUp is a free student and young-professional community in India for public speaking, peer support, career networking and startup collaboration. It runs 14 initiatives including speaking battles, wellness circles and city meetups for more than 5,000 members.",
  },
  {
    q: "How much does it cost to join InteractUp?",
    a: "Joining InteractUp is free. The WhatsApp community and most programs cost nothing; a few specialised programs are marked Paid on the apply list, with the price shown before you register.",
  },
  {
    q: "How do I join InteractUp?",
    a: "Tap any Join or Register button on this page. It opens the same registration page or WhatsApp community used on the original site, and you can be inside the community in under a minute.",
    points: ["Pick a program or the community", "Tap Join or Register", "Say hello in your first circle"],
  },
  {
    q: "Who is InteractUp for?",
    a: "InteractUp is for students, MBAs, CAs, creatives and early-stage founders who want to speak confidently, find supportive peers and build careers or startups together. Beginners are welcome in every program.",
  },
  {
    q: "What happens if I lose a round in the Streak Arena?",
    a: "A loss only pauses your streak. You keep the level you have already reached, and your next win continues the ladder from there. Every certificate you earn carries a verification ID for your resume or LinkedIn.",
  },
];
