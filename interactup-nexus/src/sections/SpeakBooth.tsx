import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Square, RotateCcw, Shuffle } from "lucide-react";
import SectionHeading from "../components/SectionHeading";
import { scoreSpeech, topics, type Scorecard } from "../lib/speech";

const DURATION = 30;
type Phase = "idle" | "recording" | "done";

export default function SpeakBooth() {
  const [topic, setTopic] = useState(topics[0]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [left, setLeft] = useState(DURATION);
  const [error, setError] = useState("");
  const [card, setCard] = useState<Scorecard | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const audioCtx = useRef<AudioContext | null>(null);
  const raf = useRef(0);
  const timer = useRef<number>(0);
  const transcript = useRef("");
  const recog = useRef<any>(null);
  const started = useRef(0);

  const draw = useCallback((analyser?: AnalyserNode) => {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext("2d")!;
    const dpr = window.devicePixelRatio || 1;
    const w = c.clientWidth, h = c.clientHeight;
    if (c.width !== w * dpr) { c.width = w * dpr; c.height = h * dpr; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const buf = new Uint8Array(analyser ? analyser.fftSize : 64);
    const loop = () => {
      ctx.clearRect(0, 0, w, h);
      if (analyser) analyser.getByteTimeDomainData(buf);
      const bars = Math.floor(w / 8);
      for (let i = 0; i < bars; i++) {
        const v = analyser ? Math.abs(buf[Math.floor((i / bars) * buf.length)] - 128) / 128 : 0.02;
        const bh = Math.max(3, v * h * 1.6);
        ctx.fillStyle = analyser ? "#F45B35" : "rgba(244,240,232,0.22)";
        ctx.fillRect(i * 8, h / 2 - bh / 2, 4, bh);
      }
      raf.current = requestAnimationFrame(loop);
    };
    cancelAnimationFrame(raf.current);
    loop();
  }, []);

  useEffect(() => { draw(); return () => cancelAnimationFrame(raf.current); }, [draw]);

  const cleanup = () => {
    window.clearInterval(timer.current);
    try { recog.current?.stop(); } catch { /* already stopped */ }
    stream.current?.getTracks().forEach((t) => t.stop());
    audioCtx.current?.close().catch(() => {});
    stream.current = null; audioCtx.current = null;
  };
  useEffect(() => () => { cleanup(); cancelAnimationFrame(raf.current); }, []);

  const finish = useCallback(() => {
    const secs = Math.max(1, Math.round((Date.now() - started.current) / 1000));
    cleanup();
    draw();
    setCard(scoreSpeech(transcript.current, secs, topic));
    setPhase("done");
  }, [draw, topic]);

  const start = async () => {
    setError(""); setCard(null); transcript.current = "";
    if (!navigator.mediaDevices?.getUserMedia) { setError("Your browser does not support microphone access. Try a recent Chrome, Edge or Safari."); return; }
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError("Microphone access was blocked. Allow the microphone in your browser's address bar, then press Start again. Nothing is uploaded or saved.");
      return;
    }
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    audioCtx.current = new AC();
    const analyser = audioCtx.current.createAnalyser();
    analyser.fftSize = 512;
    audioCtx.current.createMediaStreamSource(stream.current).connect(analyser);
    draw(analyser);
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SR) {
      try {
        recog.current = new SR(); recog.current.continuous = true; recog.current.interimResults = false; recog.current.lang = "en-IN";
        recog.current.onresult = (e: any) => { for (let i = e.resultIndex; i < e.results.length; i++) transcript.current += " " + e.results[i][0].transcript; };
        recog.current.start();
      } catch { /* recognition optional */ }
    }
    started.current = Date.now(); setLeft(DURATION); setPhase("recording");
    timer.current = window.setInterval(() => setLeft((l) => l - 1), 1000);
  };

  useEffect(() => { if (phase === "recording" && left <= 0) finish(); }, [left, phase, finish]);

  const reset = () => { setPhase("idle"); setCard(null); setLeft(DURATION); setError(""); };
  const shuffle = () => setTopic((t) => { let n = t; while (n === t) n = topics[Math.floor(Math.random() * topics.length)]; return n; });

  const metric = (label: string, val: string | number | null, unit = "") => (
    <div className="border-t border-[var(--border-dark)] pt-4"><dt className="label muted">{label}</dt><dd className="display text-5xl m-0 mt-2 tracking-tight tabular-nums">{val === null ? "--" : val}<span className="text-xl muted">{val === null ? "" : unit}</span></dd></div>
  );

  return (
    <section id="booth" className="on-dark2 section">
      <div className="container-x grid gap-14 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionHeading eyebrow="03 · Try it now" title="The 30-second speaker booth." intro="Get a topic. Speak for 30 seconds. See your pace and filler words. Your voice stays in your browser." />
          <div className="mt-10 rounded-[var(--radius-medium)] border border-[var(--border-dark)] p-7 md:p-8 bg-surface-dark">
            <p className="label text-coral mb-4">Your topic</p>
            <p className="display text-[clamp(1.6rem,2.6vw,2.1rem)] leading-[1.18] min-h-[5.5rem] tracking-normal" aria-live="polite">{topic}</p>
            {phase === "idle" && <button onClick={shuffle} className="pill mt-5 inline-flex items-center gap-2 text-[14px] bg-transparent border border-[var(--border-dark)] text-ivory cursor-pointer min-h-10 px-4 rounded-full"><Shuffle size={16} />New topic</button>}
          </div>
        </div>
        <div className="lg:col-span-7">
          <div className="rounded-[var(--radius-large)] border border-[var(--border-dark)] p-5 md:p-8 bg-obsidian">
            <div className="flex items-center justify-between mb-4">
              <span className="label flex items-center gap-2"><span className={`w-2.5 h-2.5 rounded-full ${phase === "recording" ? "bg-coral animate-pulse" : "bg-muted-light"}`} aria-hidden="true" />{phase === "recording" ? "Recording" : phase === "done" ? "Finished" : "Ready"}</span>
              <span className="display text-5xl tabular-nums" role="timer" aria-label={`${left} seconds left`}>{String(Math.max(left, 0)).padStart(2, "0")}s</span>
            </div>
            <canvas ref={canvas} className="w-full h-32 md:h-40" role="img" aria-label="Live audio waveform" />
            <div className="mt-6 flex flex-wrap gap-3">
              {phase === "idle" && <button onClick={start} className="btn btn-primary border-0"><Mic size={18} />Start 30s challenge</button>}
              {phase === "recording" && <button onClick={finish} className="btn btn-ghost-dark"><Square size={16} />Finish early</button>}
              {phase === "done" && <button onClick={reset} className="btn btn-primary border-0"><RotateCcw size={18} />Try again</button>}
            </div>
            {error && <p role="alert" className="mt-4 text-[14px] text-gold">{error}</p>}
            {phase === "done" && card && (
              <div className="mt-8">
                <dl className="grid grid-cols-2 gap-x-6 gap-y-6 m-0">
                  {metric("Fluency score", card.fluency, "/100")}
                  {metric("Topic relevance", card.relevance, "%")}
                  {metric("Pace", card.wpm, " wpm")}
                  {metric("Filler words", card.fillers)}
                </dl>
                <p className="text-[13px] muted mt-5">{card.note}</p>
              </div>
            )}
            {phase === "idle" && !error && <p className="text-[13px] muted mt-5">Your browser will ask for microphone access. Audio is analysed on your device and never uploaded.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
