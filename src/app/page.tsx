import Hero from "@/components/Hero";
import SoftwareSolutions from "@/components/SoftwareSolutions";
import AiSolutions from "@/components/AiSolutions";
import Websites from "@/components/Websites";
import AppDev from "@/components/AppDev";
import DrawingGame from "@/components/DrawingGame";
import HowItWorks from "@/components/HowItWorks";
import About from "@/components/About";
import Contact from "@/components/Contact";

export default function Home() {
  return (
    <main>
      <Hero />
      <SoftwareSolutions />
      <AiSolutions />
      <Websites />
      <AppDev />
      <DrawingGame />
      <HowItWorks />
      <About />
      <Contact />
    </main>
  );
}
