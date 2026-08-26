import { Hero } from "@/sections/Hero";
import { About } from "@/sections/About";
import { Services } from "@/sections/Services";
import { Gallery } from "@/sections/Gallery";
import { Team } from "@/sections/Team";
import { Testimonials } from "@/sections/Testimonials";
import { Booking } from "@/sections/Booking";
import { Contact } from "@/sections/Contact";

export default function Home() {
  return (
    <>
      <Hero />
      <About />
      <Services />
      <Gallery />
      <Team />
      <Testimonials />
      <Booking />
      <Contact />
    </>
  );
}
