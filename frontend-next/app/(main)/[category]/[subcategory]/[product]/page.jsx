import { notFound } from "next/navigation";
import SingleProductDisplay from "../../../../../components/SingleProductDisplay";
import { brandedTitle, toBackendProductSlug, toBackendSubcategorySlug, toPublicProductSlug } from "../../../../../lib/siteConfig";
import { neutralizeUnverifiedClaims } from "../../../../../lib/contentCompliance";
import SeoLandingPage from "../../../../../components/SeoLandingPage";
import { getSeoLandingPage, pathFromSegments, seoLandingMetadata } from "../../../../../lib/seoLanding";

const BASE = "https://printkee.com";
const BACKEND = process.env.BACKEND_URL;

// Returns the product payload, or null only when the backend confirms 404.
// Any other failure (network error, timeout, 5xx) is thrown so the response is a
// temporary 5xx instead of a false "Not found" that makes Google drop the URL.
async function getProduct(category, subcategory, product) {
  const backendSubcategory = toBackendSubcategorySlug(subcategory);
  const backendProduct = toBackendProductSlug(product);
  const res = await fetch(
    `${BACKEND}/api/product/product-fetch/${encodeURIComponent(category)}/${encodeURIComponent(backendSubcategory)}/${encodeURIComponent(backendProduct)}`,
    { cache: "no-store" }
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Product API returned ${res.status} for ${category}/${subcategory}/${product}`);
  return neutralizeUnverifiedClaims(await res.json());
}

async function getRelatedProducts(category, subcategory, product) {
  const backendSubcategory = toBackendSubcategorySlug(subcategory);
  const backendProduct = toBackendProductSlug(product);
  try {
    const res = await fetch(
      `${BACKEND}/api/product/related-products/${encodeURIComponent(category)}/${encodeURIComponent(backendSubcategory)}/${encodeURIComponent(backendProduct)}`,
      { cache: "no-store" }
    );
    return res.ok ? neutralizeUnverifiedClaims(await res.json()) : [];
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }) {
  const { category, subcategory, product } = await params;
  const data = await getProduct(category, subcategory, product);
  if (!data) {
    const seoPage = await getSeoLandingPage(pathFromSegments(category, subcategory, product));
    return seoPage ? seoLandingMetadata(seoPage) : { title: "Product Not Found | Printkee", robots: { index: false, follow: false } };
  }

  const prod = data.product;
  const sub = data.subcategory;
  const cat = data.category;
  const requestedCanonical = `${BASE}/${category}/${subcategory}/${toPublicProductSlug(product)}`;
  const canonical = data.seoQuality?.expectedCanonical || requestedCanonical;

  const desc =
    prod?.seo?.metaDescription ||
    prod?.description?.short ||
    `Explore premium ${prod?.name} from our ${sub?.name} range.`;
  const rawTitle = prod?.seo?.metaTitle || `${prod?.name} | ${sub?.name}`;
  const title = brandedTitle(rawTitle);
  const rawImage = prod?.images?.[0]?.url;
  const image = rawImage && !rawImage.startsWith("http") ? `${BASE}${encodeURI(rawImage)}` : rawImage;
  // Self-canonical eligible products are indexable. A consolidated variant keeps
  // "index" with a canonical to its preferred URL (no noindex + canonical mix).
  const consolidated = Boolean(data.seoQuality?.consolidatedTo) && canonical === data.seoQuality.consolidatedTo;
  const indexable = (data.seoQuality?.eligible === true && canonical === requestedCanonical) || consolidated;
  const imageAlt = prod?.images?.[0]?.altText || prod?.name;

  return {
    title: { absolute: title },
    description: desc,
    keywords: prod?.seo?.keywords || [
      prod?.name,
      sub?.name,
      cat?.name,
      "corporate gifting India",
    ],
    alternates: { canonical },
    robots: {
      index: indexable,
      follow: true,
      googleBot: { index: indexable, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    },
    openGraph: {
      title,
      description: desc,
      url: canonical,
      type: "website",
      images: image ? [{ url: image, alt: imageAlt }] : [],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: desc,
      images: image ? [image] : [],
    },
  };
}

export default async function ProductPage({ params }) {
  const { category, subcategory, product } = await params;

  const [data, relatedProducts] = await Promise.all([
    getProduct(category, subcategory, product),
    getRelatedProducts(category, subcategory, product),
  ]);

  if (!data) {
    const seoPage = await getSeoLandingPage(pathFromSegments(category, subcategory, product));
    if (!seoPage) notFound();
    return <SeoLandingPage page={seoPage} />;
  }

  const productData = data?.product || null;
  const subcategoryData = data?.subcategory || null;
  const categoryData = data?.category || null;

  const canonical = data.seoQuality?.expectedCanonical || `${BASE}/${category}/${subcategory}/${toPublicProductSlug(product)}`;

  const schemaProperties = [
    ["Dimensions", productData?.attributes?.dimensions],
    ["Weight", productData?.attributes?.weight],
    ["GSM", productData?.attributes?.gsm],
    ["Capacity", productData?.attributes?.capacity],
    ["Printing Methods", productData?.attributes?.printingMethods?.join(", ")],
    ["Branding Areas", productData?.attributes?.brandingAreas?.join(", ")],
    ["Packaging", productData?.attributes?.packaging],
    ["Customization", productData?.attributes?.customization],
    ["Care Instructions", productData?.attributes?.careInstructions],
  ].filter(([, value]) => value).map(([name, value]) => ({ "@type": "PropertyValue", name, value }));

  /* ── Product JSON-LD ── */
  const productSchema = productData
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: productData.name,
        description:
          productData.description?.short ||
          (productData.description?.long || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() ||
          productData.name,
        url: canonical,
        image: [...(productData.images || []), ...(productData.subImages || [])]
          .map((img) => img?.url).filter(Boolean)
          .map((url) => (url.startsWith("http") ? url : `${BASE}${url.startsWith("/") ? "" : "/"}${encodeURI(url)}`)),
        sku: productData.sku || undefined,
        category: [categoryData?.name, subcategoryData?.name].filter(Boolean).join(" > ") || undefined,
        material: productData.attributes?.material || undefined,
        size: productData.attributes?.size?.join(", ") || undefined,
        weight: productData.attributes?.weight || undefined,
        additionalProperty: schemaProperties.length ? schemaProperties : undefined,
      }
    : null;

  /* ── BreadcrumbList JSON-LD ── */
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: BASE,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: categoryData?.name || category,
        item: `${BASE}/${category}`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: subcategoryData?.name || subcategory,
        item: `${BASE}/${category}/${subcategory}`,
      },
      {
        "@type": "ListItem",
        position: 4,
        name: productData?.name || product,
        item: canonical,
      },
    ],
  };

  /* ── ProductFAQ JSON-LD (from subcategory FAQs if available) ── */
  const productFAQSchema =
    productData?.faqs?.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: productData.faqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: { "@type": "Answer", text: faq.answer },
          })),
        }
      : null;

  return (
    <>
      {productSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {productFAQSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(productFAQSchema) }}
        />
      )}
      <SingleProductDisplay
        productData={productData}
        subcategoryData={subcategoryData}
        categoryData={categoryData}
        relatedProducts={relatedProducts}
      />
    </>
  );
}
