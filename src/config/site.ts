/**
 * Site-wide identity and copy supplied by Kaji (hero copy, CV contact details).
 * The phone number on the CV is deliberately not published.
 */
export const site = {
  name: "Kaji Sadman Sakib",
  shortName: "Sadman",
  description:
    "Kaji Sadman Sakib — AI/ML engineer. Recommendation systems, RAG and LLM agents. Curiosity into creation.",
  themeColor: "#08090c",
  year: 2026,

  hero: {
    headline: { lead: "Curiosity into", accent: "creation." },
    supporting: ["Exploring intelligence.", "Engineering systems.", "Building things that matter."],
  },

  contact: {
    email: "kazisadmansakib@gmail.com",
    profiles: [
      { label: "GitHub", handle: "ssakib04", href: "https://github.com/ssakib04" },
      { label: "LinkedIn", handle: "kajisadmansakib", href: "https://www.linkedin.com/in/kajisadmansakib" },
    ],
  },
} as const;

/** The homepage journey. Order defines chapter numbering. */
export const chapters = [
  { id: "opening", label: "Opening" },
  { id: "philosophy", label: "Philosophy" },
  { id: "work", label: "Work" },
  { id: "engineering", label: "Engineering" },
  { id: "laboratory", label: "Laboratory" },
  { id: "experience", label: "Experience" },
  { id: "contact", label: "Contact" },
] as const;

export type ChapterId = (typeof chapters)[number]["id"];

export const navChapters = chapters.filter((c) => !["opening", "philosophy"].includes(c.id));

export function chapterNumber(id: ChapterId) {
  return String(chapters.findIndex((c) => c.id === id) + 1).padStart(2, "0");
}

export const chapterTotal = String(chapters.length).padStart(2, "0");

/**
 * The public origin, for canonical URLs, the sitemap and share images.
 * Set NEXT_PUBLIC_SITE_URL once a domain exists; on Vercel the production
 * URL is used automatically until then.
 */
export function siteUrl(): URL {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return new URL(configured);
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return new URL(`https://${vercel}`);
  return new URL("http://localhost:3000");
}
