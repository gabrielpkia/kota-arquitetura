import CinematicHero from '@/components/hero/CinematicHero';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import Manifesto from '@/components/sections/Manifesto';
import Projects from '@/components/sections/Projects';
import Studio from '@/components/sections/Studio';
import Services from '@/components/sections/Services';
import Process from '@/components/sections/Process';
import Contact from '@/components/sections/Contact';
import SmoothScroll from '@/components/motion/SmoothScroll';
import Motion from '@/components/motion/Motion';
import Cursor from '@/components/motion/Cursor';

export default function Home() {
  return (
    <>
      <SmoothScroll />
      <Motion />
      <Header />
      <main id="conteudo">
        <CinematicHero />
        <Manifesto />
        <Projects />
        <Studio />
        <Services />
        <Process />
        <Contact />
      </main>
      <Footer />
      <Cursor />
    </>
  );
}
