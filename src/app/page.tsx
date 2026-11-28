import Footer from "@/components/layout/Footer";
import GetInTouch from "@/components/sections/GetInTouch";
import GitHubActivity from "@/components/sections/GitHubActivity";
import Hero from "@/components/sections/Hero";
import Intro from "@/components/sections/Intro";
import Projects from "@/components/sections/Projects";
import TechStack from "@/components/sections/TechStack";
import Testimonials from "@/components/sections/Testimonials";
import { structuredData } from "@/lib/seo";

export default function Home() {
  return (
    <main id="main">
      <script
        type="application/ld+json"
        // JSON from our own data files; "<" is escaped so it can't close the tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData()).replace(/</g, "\\u003c") }}
      />
      <Hero />
      <Intro />
      <Projects />
      <TechStack />
      <GitHubActivity />
      <Testimonials />
      <GetInTouch />
      <Footer />
    </main>
  );
}
