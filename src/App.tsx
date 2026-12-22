import { useCallback, useState } from "react";
import { MotionConfig } from "framer-motion";
import { bus } from "@/gl/bus";
import { Cursor } from "@/components/Cursor";
import { Nav } from "@/components/Nav";
import { Preloader } from "@/components/Preloader";
import { ScrollProgress } from "@/components/ScrollProgress";
import { StageCanvas } from "@/components/StageCanvas";
import { useQuality } from "@/lib/quality";
import { About } from "@/sections/About";
import { Band } from "@/sections/Band";
import { Contact } from "@/sections/Contact";
import { Experience } from "@/sections/Experience";
import { Footer } from "@/sections/Footer";
import { Hero } from "@/sections/Hero";
import { Principles } from "@/sections/Principles";
import { Research } from "@/sections/Research";
import { Stack } from "@/sections/Stack";
import { Work } from "@/sections/Work";

export default function App() {
  // the 3D layer has drawn a frame
  const [ready, setReady] = useState(false);
  // the preloader has lifted
  const [revealed, setRevealed] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const onDone = useCallback(() => {
    performance.mark("revealed");
    setRevealed(true);
    bus.start();
  }, []);

  const still = useQuality() === "still";

  return (
    <MotionConfig reducedMotion={still ? "always" : "user"}>
      <StageCanvas onReady={onReady} />
      <Preloader ready={ready} onDone={onDone} />
      <ScrollProgress />
      <Cursor />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-bg"
      >
        Skip to content
      </a>
      <Nav show={revealed} />
      <main id="main" className="relative z-10">
        <Hero show={revealed} />
        <About />
        <Principles />
        <Experience />
        <Work />
        <Band />
        <Research />
        <Stack />
        <Contact />
      </main>
      <Footer />
      <div aria-hidden className="grain" />
    </MotionConfig>
  );
}
