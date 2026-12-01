import { Suspense } from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Hero from "./sections/Hero";
import CommunityIntro from "./sections/CommunityIntro";
import Impact from "./sections/Impact";
import SpeakBooth from "./sections/SpeakBooth";
import CircleMatches from "./sections/CircleMatches";
import EventGallery from "./sections/EventGallery";
import StreakArena from "./sections/StreakArena";
import Initiatives from "./sections/Initiatives";
import CoreCommittee from "./sections/CoreCommittee";
import StartupLaunch from "./sections/StartupLaunch";
import ApplicationPortal from "./sections/ApplicationPortal";
import Faq from "./sections/Faq";
import FinalCTA from "./sections/FinalCTA";

export default function App() {
  return (
    <>
      <a href="#explore" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-coral focus:text-obsidian focus:px-4 focus:py-2 focus:rounded">Skip to content</a>
      <Navbar />
      <main>
        <Hero />
        <Suspense fallback={null}><CommunityIntro /></Suspense>
        <Suspense fallback={null}><Impact /></Suspense>
        <Suspense fallback={null}><SpeakBooth /></Suspense>
        <Suspense fallback={null}><CircleMatches /></Suspense>
        <Suspense fallback={null}><EventGallery /></Suspense>
        <Suspense fallback={null}><StreakArena /></Suspense>
        <Suspense fallback={null}><Initiatives /></Suspense>
        <Suspense fallback={null}><CoreCommittee /></Suspense>
        <Suspense fallback={null}><StartupLaunch /></Suspense>
        <Suspense fallback={null}><ApplicationPortal /></Suspense>
        <Suspense fallback={null}><Faq /></Suspense>
        <Suspense fallback={null}><FinalCTA /></Suspense>
      </main>
      <Suspense fallback={null}><Footer /></Suspense>
    </>
  );
}
