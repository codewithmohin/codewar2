export const topics = [
  "Describe a failure that taught you more than a success.",
  "Should college students be paid to do internships?",
  "Sell me the pen you are holding, without saying its name.",
  "What would you tell your younger self on day one of college?",
  "Is social media making us more connected or more alone?",
  "Convince a friend to try public speaking for the first time.",
  "A skill everyone should learn before turning 25, and why.",
];

const FILLERS = ["um", "uh", "like", "basically", "actually", "you know", "so", "right", "kind of", "sort of"];

export type Scorecard = { fluency: number | null; relevance: number | null; wpm: number | null; fillers: number | null; seconds: number; hasTranscript: boolean; note: string };

// Simple on-device estimates. A real scoring API would plug in here (see README).
export function scoreSpeech(transcript: string, seconds: number, topic: string): Scorecard {
  const text = transcript.toLowerCase().trim();
  if (!text) return { fluency: null, relevance: null, wpm: null, fillers: null, seconds, hasTranscript: false, note: "We could not hear words to analyse. Your browser may not support speech recognition. Try Chrome or Edge, or just use the waveform for practice." };
  const words = text.split(/\s+/).filter(Boolean);
  const wpm = Math.round(words.length / Math.max(seconds / 60, 0.25));
  let fillers = 0;
  FILLERS.forEach((f) => { fillers += (text.match(new RegExp(`\\b${f}\\b`, "g")) || []).length; });
  const topicWords = topic.toLowerCase().replace(/[^a-z ]/g, "").split(" ").filter((w) => w.length > 4);
  const hits = topicWords.filter((w) => text.includes(w.slice(0, 5))).length;
  const relevance = Math.min(100, 40 + Math.round((hits / Math.max(topicWords.length, 1)) * 60));
  const paceScore = 100 - Math.min(60, Math.abs(wpm - 140) * 0.6);
  const fillerPenalty = Math.min(40, (fillers / Math.max(words.length, 1)) * 200);
  const fluency = Math.max(10, Math.round(paceScore - fillerPenalty));
  return { fluency, relevance, wpm, fillers, seconds, hasTranscript: true, note: "Estimated on your device from your browser's speech recognition. It is a practice guide, not a judgement." };
}
