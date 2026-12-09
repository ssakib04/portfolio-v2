/**
 * Profile content, from Kaji's AI/ML CV.
 *
 * The philosophy is a DRAFT written in Kaji's voice from his CV, at his
 * request, as a stand-in until he writes his own.
 */

export const role = {
  title: "AI / ML Engineer",
  focus: ["Recommendation systems", "RAG & LLM agents"],
};

/** DRAFT — replace with Kaji's own words. */
export const philosophy = {
  statement: "I like problems that start as a question and end as something people actually use.",
  principles: [
    {
      numeral: "i",
      title: "Exploring intelligence.",
      body: "Curiosity comes first. I learn a problem by building inside it: a model, a prototype, a measurement — until its shape is clear.",
    },
    {
      numeral: "ii",
      title: "Engineering systems.",
      body: "A model is a component, not the product. The real work is the system around it: data, retrieval, tools, interfaces, and the evaluation that keeps it honest.",
    },
    {
      numeral: "iii",
      title: "Building things that matter.",
      body: "Experiment to production. The measure is not what a model scores, but what it changes for the people using it.",
    },
  ],
};

export const capabilities = [
  {
    id: "ml",
    title: "Machine learning & data",
    items: ["Python", "PyTorch", "TensorFlow", "scikit-learn", "Pandas", "NumPy", "SQL", "Feature engineering", "Model evaluation"],
  },
  {
    id: "patterns",
    title: "Clustering, recommenders & vision",
    items: ["K-Means", "HDBSCAN", "Recommenders", "Computer vision"],
  },
  {
    id: "llm",
    title: "LLM applications & agents",
    items: ["OpenAI API", "LangChain / LangGraph workflows", "Tool calling", "AI agents"],
  },
  {
    id: "rag",
    title: "Retrieval-augmented generation",
    items: ["RAG", "Grounded Q&A"],
  },
  {
    id: "integration",
    title: "Systems & integrations",
    items: ["MCP (FastMCP)", "REST APIs", "n8n", "Make.com"],
  },
  {
    id: "engineering",
    title: "Backend & delivery",
    items: ["Docker", "Git", "Linux", "Streamlit", "Cloud deployment"],
  },
] as const;

export type ExperienceEntry = {
  role: string;
  org: string;
  period: string;
  points: string[];
};

export const experience: ExperienceEntry[] = [
  {
    role: "Software Engineer",
    org: "BJIT",
    period: "Nov 2026 – Present",
    points: ["Full-time software engineering."],
  },
  {
    role: "Trainee Software Engineer (AI)",
    org: "BJIT",
    period: "Jul 2026 – Oct 2026",
    points: [
      "Building applied AI in a professional engineering team: custom MCP server/client, Streamlit apps and multi-step LLM agent workflows.",
      "Collaborating through Git, technical discussions and code reviews, growing fast on production-minded practices.",
    ],
  },
  {
    role: "Web Developer (Intern → Developer)",
    org: "BritSync Internationals",
    period: "Feb 2025 – Aug 2025",
    points: [
      "Enhanced the AICEO AI assistant with Python and API integrations; promoted from intern to developer.",
      "Automated data pipelines, lead extraction and outreach with n8n and Make.com, powering data dashboards; built internal React.js tools.",
    ],
  },
  {
    role: "Machine Learning Intern",
    org: "Prodigy InfoTech",
    period: "Oct 2024 – Dec 2024",
    points: [
      "Delivered three ML projects end to end: K-Means customer segmentation, regression-based house price prediction, and MediaPipe gesture recognition.",
    ],
  },
  {
    role: "Freelance Web & Brand Developer",
    org: "Fizo, Hakkani & others",
    period: "2025 – Present",
    points: ["Delivered brand identity and Framer websites for clients, managing scope and delivery independently."],
  },
];

export const education = {
  degree: "B.Sc. in Computer Science and Engineering",
  school: "BRAC University, Dhaka",
  period: "2019 – 2024",
  details: ["CGPA 3.52 / 4.00", "VC's List (2 semesters)", "Dean's List (1 semester)", "Coursework: Machine Learning, Web Development"],
};

/** Smaller studies for the laboratory, beyond the case-study projects. */
export const labNotes = [
  { id: "EXP-03", name: "Customer segmentation", detail: "K-Means", source: "Prodigy InfoTech, 2024", playground: "kmeans" as const },
  { id: "EXP-04", name: "House price prediction", detail: "Regression", source: "Prodigy InfoTech, 2024" },
];
