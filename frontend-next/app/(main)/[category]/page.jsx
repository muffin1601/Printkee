import { notFound } from "next/navigation";
import SubcategoryDisplay from "../../../components/SubcategoryDisplay";
import aboutSubcategoryData from "../../../data/faqsdata";
import seoConfig from "../../../data/seoConfig";
import { brandedTitle } from "../../../lib/siteConfig";
import SeoLandingPage from "../../../components/SeoLandingPage";
import { getSeoLandingPage, pathFromSegments, seoLandingMetadata } from "../../../lib/seoLanding";

const BASE = "https://printkee.com";
const BACKEND = process.env.BACKEND_URL;

// null only for a confirmed 404; other failures throw (temporary 5xx, not a false 404).
async function getCategory(slug) {
  const res = await fetch(`${BACKEND}/api/category/categories/${encodeURIComponent(slug)}`, {
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Category API returned ${res.status} for ${slug}`);
  return res.json();
}

export async function generateMetadata({ params }) {
  const { category } = await params;
  const seo = seoConfig[`/${category}`];
  const data = await getCategory(category);
  if (!data) {
    const seoPage = await getSeoLandingPage(pathFromSegments(category));
    return seoPage ? seoLandingMetadata(seoPage) : { title: "Category Not Found | Printkee", robots: { index: false, follow: false } };
  }

  const canonical = `${BASE}/${category}`;

  const rawTitle = seo?.title
    || data?.seo?.metaTitle
    || data?.name;
  const title = brandedTitle(rawTitle);
  const description = seo?.description
    || data?.seo?.metaDescription
    || data?.description
    || `Explore ${data?.name} at Printkee.`;
  const image = data?.image || `${BASE}/assets/printkeeLogo.webp`;

  return {
    title: { absolute: title },
    description,
    keywords: data?.seo?.keywords || [data?.name, "corporate gifts", `${data?.name} India`],
    alternates: { canonical },
    openGraph: {
      title:       seo?.openGraph?.title       || title,
      description: seo?.openGraph?.description || description,
      url:         canonical,
      type:        "website",
      images:      [{ url: image, alt: data?.name || category }],
    },
    twitter: {
      card:        "summary_large_image",
      title:       seo?.twitter?.title       || title,
      description: seo?.twitter?.description || description,
      images:      [image],
    },
  };
}

export default async function CategoryPage({ params }) {
  const { category } = await params;
  const seo = seoConfig[`/${category}`];
  const categoryData = await getCategory(category);

  if (!categoryData) {
    const seoPage = await getSeoLandingPage(pathFromSegments(category));
    if (!seoPage) notFound();
    return <SeoLandingPage page={seoPage} />;
  }

  /* ── BreadcrumbList JSON-LD ── */
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: BASE },
      {
        "@type": "ListItem",
        position: 2,
        name: seo?.h1 || categoryData?.name || category,
        item: `${BASE}/${category}`,
      },
    ],
  };

  /* ── FAQPage JSON-LD ── */
  const faqData = aboutSubcategoryData[category];
  const faqSchema =
    faqData?.faqs?.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqData.faqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: { "@type": "Answer", text: faq.answer },
          })),
        }
      : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}
      <SubcategoryDisplay
        categoryData={categoryData}
        seoH1={seo?.h1}
        seoH2={seo?.h2}
      />
    </>
  );
}
