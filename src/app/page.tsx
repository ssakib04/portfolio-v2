import { Prologue } from "@/components/experience/prologue";
import { HeroSection } from "@/components/sections/hero/hero-section";
import { EngineeringSection } from "@/components/sections/engineering-section";
import { ContactSection, ExperienceSection, WorkSection } from "@/components/sections/journey";
import { LabSection } from "@/components/sections/lab-section";
import { PhilosophySection } from "@/components/sections/philosophy/philosophy-section";
import { JsonLd } from "@/components/seo/json-ld";
import { site, siteUrl } from "@/config/site";
import { capabilities, role } from "@/content/profile";

export default function HomePage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Person",
          name: site.name,
          url: siteUrl().href,
          email: `mailto:${site.contact.email}`,
          jobTitle: role.title,
          alumniOf: { "@type": "CollegeOrUniversity", name: "BRAC University" },
          knowsAbout: capabilities.flatMap((group) => group.items),
          sameAs: site.contact.profiles.map((profile) => profile.href),
        }}
      />
      <Prologue />
      <HeroSection />
      <PhilosophySection />
      <WorkSection />
      <EngineeringSection />
      <LabSection />
      <ExperienceSection />
      <ContactSection />
    </>
  );
}
