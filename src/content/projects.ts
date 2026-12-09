/**
 * Project content.
 *
 * SOURCES: Kaji's AI/ML CV (primary) and, for Sift only, his technical-profile
 * CV. Nothing here may go beyond what those documents state. Missing fields
 * render as clearly identified placeholders. VoiceAudit is confidential: show
 * only details approved for public presentation.
 */

export type IllustrationName =
  | "sift"
  | "voiceaudit"
  | "marketplace"
  | "langworks"
  | "daydone"
  | "pdfqa"
  | "gesture";

export type CaseStudySectionId =
  | "overview"
  | "problem"
  | "why"
  | "role"
  | "architecture"
  | "implementation"
  | "decisions"
  | "challenges"
  | "media"
  | "lessons";

export type CaseStudySection = {
  id: CaseStudySectionId;
  body?: string[];
  points?: string[];
};

export type ProjectMedia = {
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
};

export type ProjectLink = { label: string; href: string };

export type Project = {
  slug: string;
  name: string;
  /** Short display name for tight layouts. */
  shortName?: string;
  summary?: string;
  kind: "work" | "lab";
  illustration: IllustrationName;
  /** Case-study hero composition. */
  layout: "left" | "right" | "center";
  confidential?: boolean;
  year?: string;
  stack?: string[];
  links?: ProjectLink[];
  /** An in-browser playground demonstrating an idea the project relies on. */
  playground?: { name: "kmeans" | "density"; intro: string };
  /** A real screenshot supplied by Kaji. */
  cover?: ProjectMedia;
  sections?: CaseStudySection[];
};

export const CASE_STUDY_SECTIONS: Array<{ id: CaseStudySectionId; title: string }> = [
  { id: "overview", title: "Overview" },
  { id: "problem", title: "The problem" },
  { id: "why", title: "Why it matters" },
  { id: "role", title: "Role & contribution" },
  { id: "architecture", title: "Architecture & system design" },
  { id: "implementation", title: "What it does" },
  { id: "decisions", title: "Engineering decisions" },
  { id: "challenges", title: "Challenges & trade-offs" },
  { id: "media", title: "Screens & demonstrations" },
  { id: "lessons", title: "Lessons learned" },
];

export const projects: Project[] = [
  {
    slug: "sift",
    name: "Sift",
    summary: "An all-in-one AI recruitment platform: job posting, email CV intake, AI-led interviews and candidate assessment.",
    kind: "work",
    illustration: "sift",
    layout: "left",
    year: "2026",
    stack: ["AI agents", "Backend", "Frontend", "Services", "Docker Compose"],
    links: [{ label: "github.com/ssakib04/sift", href: "https://github.com/ssakib04/sift" }],
    cover: {
      src: "/work/sift/recruiter-desk.webp",
      alt: "Sift's recruiter desk: a 'Good morning' greeting, a recruitment-analytics chart of candidates applied over thirty days, and tiles for active jobs, applicants, interviews and candidates needing review.",
      caption: "Recruiter desk — recruitment analytics and the day's hiring state.",
      width: 2400,
      height: 1368,
    },
    sections: [
      {
        id: "overview",
        body: [
          "Sift covers the recruitment loop in one platform, from publishing a role to assessing the people who apply for it.",
        ],
      },
      {
        id: "implementation",
        points: [
          "Posts jobs directly from the platform.",
          "Takes in CVs automatically from applicants' incoming emails.",
          "An AI agent conducts the interviews itself.",
          "Assesses each candidate on the CV combined with the interview.",
        ],
      },
      {
        id: "architecture",
        body: ["A recruitment platform with backend, frontend and services, built around AI agents and run with Docker Compose."],
      },
    ],
  },
  {
    slug: "voiceaudit",
    name: "VoiceAudit",
    summary: "Enterprise voice analytics and quality assurance.",
    kind: "work",
    illustration: "voiceaudit",
    layout: "right",
    confidential: true,
  },
  {
    slug: "product-intelligence",
    name: "Amazon Marketplace Product Intelligence Platform",
    shortName: "Product Intelligence",
    summary: "An end-to-end platform unifying recommendation, clustering and retrieval-augmented Q&A over Amazon marketplace data.",
    kind: "work",
    illustration: "marketplace",
    layout: "center",
    year: "2026",
    stack: ["Python", "Recommendation systems", "RAG", "HDBSCAN"],
    playground: {
      name: "density",
      intro:
        "The platform finds market segments with HDBSCAN. This simplified density-clustering playground (DBSCAN, not the project's code) shows the core idea: clusters emerge from where the data is dense, without deciding how many there should be.",
    },
    links: [
      {
        label: "github.com/ssakib04/Amazon-Marketplace-Product-Intelligence-Platform",
        href: "https://github.com/ssakib04/Amazon-Marketplace-Product-Intelligence-Platform",
      },
    ],
    sections: [
      {
        id: "overview",
        body: ["One platform that unifies recommendation, clustering and retrieval-augmented Q&A over Amazon marketplace data."],
      },
      {
        id: "architecture",
        points: [
          "Recommendations — personalized product suggestions.",
          "Segmentation — HDBSCAN density-based clustering to uncover market segments.",
          "RAG layer — natural-language questions about products and markets, answered with grounded responses.",
        ],
      },
      {
        id: "decisions",
        body: [
          "Segmentation uses HDBSCAN, a density-based method, so market segments emerge from the data without fixing the number of clusters in advance.",
        ],
      },
    ],
  },
  {
    slug: "langworks-mcp",
    name: "LangWorks & Custom MCP Client/Server",
    shortName: "LangWorks & MCP",
    summary: "A custom Model Context Protocol server and client that let an LLM discover and call custom tools end to end.",
    kind: "work",
    illustration: "langworks",
    layout: "left",
    year: "2026",
    stack: ["Python", "FastMCP", "Streamlit", "LLM tool calling"],
    links: [
      { label: "github.com/ssakib04/LangWorks", href: "https://github.com/ssakib04/LangWorks" },
      { label: "github.com/ssakib04/custom_mcp_server", href: "https://github.com/ssakib04/custom_mcp_server" },
    ],
    sections: [
      {
        id: "overview",
        body: [
          "An MCP server and client built from scratch, with a Streamlit interface, so an LLM can discover and call custom tools end to end.",
        ],
      },
      {
        id: "architecture",
        points: ["Custom MCP server and client.", "SSE transport, cloud-ready.", "Streamlit UI on top."],
      },
      {
        id: "implementation",
        body: ["LangWorks prototypes the LLM workflows around it:"],
        points: ["Tool calling", "Conditional routing", "Parallel execution", "Chatbot memory"],
      },
    ],
  },
  {
    slug: "daydone",
    name: "DayDone",
    kind: "work",
    illustration: "daydone",
    layout: "right",
  },
  {
    slug: "pdf-qa",
    name: "PDF Q&A",
    summary: "Retrieval-augmented question answering over documents, built with the OpenAI API.",
    kind: "lab",
    illustration: "pdfqa",
    layout: "center",
    year: "2024–2025",
    stack: ["RAG", "OpenAI API"],
    sections: [{ id: "overview", body: ["Document question answering using retrieval-augmented generation with the OpenAI API."] }],
  },
  {
    slug: "hand-gesture-detection",
    name: "Hand Gesture Detection",
    shortName: "Hand Gestures",
    summary: "Real-time hand gesture detection with MediaPipe, for human–computer interaction.",
    kind: "lab",
    illustration: "gesture",
    layout: "left",
    year: "2024–2025",
    stack: ["MediaPipe", "Computer vision"],
    sections: [{ id: "overview", body: ["Hand gesture detection with MediaPipe for real-time human–computer interaction."] }],
  },
];

export const workProjects = projects.filter((p) => p.kind === "work");
export const labProjects = projects.filter((p) => p.kind === "lab");

export function getProject(slug: string) {
  return projects.find((p) => p.slug === slug);
}

export function getNextProject(slug: string) {
  const index = projects.findIndex((p) => p.slug === slug);
  return projects[(index + 1) % projects.length];
}
