import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { CaseStudy } from "@/components/case-study/case-study";
import { JsonLd } from "@/components/seo/json-ld";
import { site, siteUrl } from "@/config/site";
import { getNextProject, getProject, projects } from "@/content/projects";

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};
  const description = project.summary ?? `${project.name} — a case study in preparation.`;
  return {
    title: project.name,
    description,
    alternates: { canonical: `/work/${project.slug}` },
    openGraph: { type: "article", title: project.name, description, url: `/work/${project.slug}` },
    twitter: { card: "summary_large_image", title: project.name, description },
  };
}

/**
 * The slug is URL data, so it is read inside a Suspense boundary: the route's
 * shared App Shell stays reusable across every case-study link. Each slug is
 * still prerendered (generateStaticParams), and links to case studies prefetch
 * per link, so in practice the fallback is not seen.
 */
export default function CaseStudyPage({ params }: PageProps<"/work/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-svh" />}>
      <CaseStudyContent params={params} />
    </Suspense>
  );
}

async function CaseStudyContent({ params }: { params: PageProps<"/work/[slug]">["params"] }) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CreativeWork",
          name: project.name,
          ...(project.summary && { description: project.summary }),
          ...(project.year && { dateCreated: project.year.slice(0, 4) }),
          ...(project.stack && { keywords: project.stack.join(", ") }),
          ...(project.links && { sameAs: project.links.map((link) => link.href) }),
          url: new URL(`/work/${project.slug}`, siteUrl()).href,
          creator: { "@type": "Person", name: site.name, url: siteUrl().href },
        }}
      />
      <CaseStudy project={project} next={getNextProject(slug)} />
    </>
  );
}
