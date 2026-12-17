"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import styles from "../styles/SingleProductDisplay.module.css";
import { useParams, useRouter } from "next/navigation";
import { FaChevronLeft } from "react-icons/fa";
import { MdRequestQuote } from "react-icons/md";
import EnquiryModal from "./EnquiryModal";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import { Navigation, Pagination } from "swiper/modules";
import WhyChooseUsProduct from "./category/WhyChooseUsProduct";
import ProductFAQ from "./category/FAQProduct";
import ProductCTA from "./category/ProductCTA";
import productContent from "../data/productcontent";
import { recordProductView } from "../utils/recentlyViewed";
import { trackViewItem } from "../utils/analytics";
import { BUSINESS, toPublicProductSlug } from "../lib/siteConfig";

const SingleProductDisplay = ({
  productData,
  subcategoryData,
  categoryData,
  relatedProducts = [],
}) => {
  const { category: categorySlug, subcategory: subcategorySlug, product: productSlug } = useParams();
  const router = useRouter();

  /* Approved document SEO title + CTA wording, keyed by product slug.
     Rendered in addition to (never replacing) the existing H1 / metadata. */
  const docContent = productContent[productSlug] || {};
  const verifiedCtaDescription = `Share the product, quantity, artwork, target date and delivery location for a tailored quotation. Call ${BUSINESS.phoneDisplay} if you would like to discuss the requirement.`;

  const [selectedStyle, setSelectedStyle] = useState(
    productData?.attributes?.size?.[0] || ""
  );
  const [quantity, setQuantity] = useState(1);
  const [mainImage, setMainImage] = useState(
    productData?.images?.[0]?.url || productData?.subImages?.[0]?.url || ""
  );
  const [showModal, setShowModal] = useState(false);

  /* Sync image/style when productData prop changes (e.g. navigation) */
  useEffect(() => {
    if (!productData) return;
    setSelectedStyle(productData.attributes?.size?.[0] || "");
    setMainImage(
      productData.images?.[0]?.url || productData.subImages?.[0]?.url || ""
    );
  }, [productData]);

  /* Local browsing history — powers the "Recently Viewed" rail on the
     Diwali campaign page. Storage-only; nothing leaves the device. */
  useEffect(() => {
    if (!productData || !categorySlug || !subcategorySlug) return;
    recordProductView({
      slug: productData.slug || productSlug,
      name: productData.name,
      image: productData.images?.[0]?.url || productData.subImages?.[0]?.url || "",
      price: productData.price ?? null,
      salePrice: productData.salePrice ?? null,
      categorySlug,
      subcategorySlug,
    });
    trackViewItem({
      id: productData._id || productData.slug || productSlug,
      name: productData.name,
      category: categoryData?.name || categorySlug,
      subcategory: subcategoryData?.name || subcategorySlug,
    });
  }, [productData, productSlug, categorySlug, subcategorySlug, categoryData?.name, subcategoryData?.name]);

  if (!productData || !subcategoryData || !categoryData) {
    return (
      <div style={{ padding: "2rem", textAlign: "center" }}>
        <p>Unable to load product. Please ensure the backend is running.</p>
      </div>
    );
  }

  return (
    <>
      <div className={styles["single-product-page"]}>
        <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/${categorySlug}`}>{categoryData.name}</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/${categorySlug}/${subcategorySlug}`}>{subcategoryData.name}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{productData.name}</span>
        </nav>
        <div className={styles["single-product-container"]}>

          {/* PRODUCT IMAGES */}
          <div className={styles["product-right"]}>
            <div className={styles["image-section"]}>
              {productData.subImages?.length > 0 && (
                <div className={styles["thumbnail-column"]}>
                  {productData.subImages.map((img, i) => (
                    <Image
                      width={64}
                      height={64}
                      key={i}
                      src={img.url}
                      loading="lazy"
                      alt={img.altText || productData.name}
                      className={`${styles.thumbnail} ${mainImage === img.url ? styles.active : ""}`}
                      onClick={() => setMainImage(img.url)}
                    />
                  ))}
                </div>
              )}

              <div className={styles["main-image-wrapper"]}>
                <Image
                  width={800}
                  height={800}
                  src={mainImage || "/assets/placeholder.webp"}
                  alt={productData.images?.[0]?.altText || productData.name}
                  className={styles["main-image"]}
                />
              </div>
            </div>
          </div>

          {/* PRODUCT DETAILS */}
          <div className={styles["product-left"]}>
            <button
              className={styles["back-button-2"]}
              onClick={() =>
                window.history.length > 2
                  ? router.back()
                  : router.push(`/${categorySlug}/${subcategorySlug}`)
              }
            >
              <FaChevronLeft /> Back to {subcategoryData.name}
            </button>

            <h1 className={styles["product-title-1"]}>{productData.name}</h1>

            {docContent.seoTitle && (
              <p className={styles["product-seo-title"]}>{docContent.seoTitle}</p>
            )}

            <h3 className={styles["description-title"]}>Description:</h3>
            <div
              className={styles["product-description"]}
              dangerouslySetInnerHTML={{ __html: productData.description?.long || "" }}
            />

            {/* STYLES */}
            {productData.attributes?.size?.length > 0 && (
              <div className={styles["style-section"]}>
                <label>Style:</label>
                <div className={styles["style-buttons"]}>
                  {productData.attributes.size.map((style) => (
                    <button
                      key={style}
                      className={selectedStyle === style ? styles.active : ""}
                      onClick={() => setSelectedStyle(style)}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* QUANTITY */}
            <div className={styles["quantity-section"]}>
              <label>Quantity:</label>
              <div className={styles["quantity-controls"]}>
                <button onClick={() => setQuantity(Math.max(1, quantity - 1))}>-</button>
                <span>{quantity}</span>
                <button onClick={() => setQuantity(quantity + 1)}>+</button>
              </div>
            </div>

            {/* CTA */}
            <div className={styles["cart-buttons"]}>
              <button
                className={styles["add-to-cart-2"]}
                onClick={() => {
                  let route = "/customize";
                  if (subcategorySlug === "polo-t-shirts") route = "/customize/polotshirt";
                  if (subcategorySlug === "round-neck-t-shirts") route = "/customize/roundneck";
                  if (subcategorySlug === "caps") route = "/customize/cap";
                  sessionStorage.setItem(
                    "customizerState",
                    JSON.stringify({
                      productName: productData.name,
                      productImages: [
                        productData.images?.[0]?.url,
                        ...(productData.subImages?.map((img) => img.url) || []),
                      ],
                      subcategory: subcategoryData.name,
                    })
                  );
                  router.push(route);
                }}
              >
                Customize Now
              </button>

              <button className={styles["get-quote"]} onClick={() => setShowModal(true)}>
                Get a Quote <MdRequestQuote />
              </button>
            </div>
          </div>
        </div>

        {/* IDEAL FOR */}
        {productData.idealFor?.length > 0 && (
          <div className={styles["product-info-section"]}>
            <h3 className={styles["info-title"]}>Ideal For</h3>
            <ul className={styles["info-list"]}>
              {productData.idealFor.map((item, i) => (
                <li key={`ideal-${i}`}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {/* PRODUCT FEATURES */}
        {productData.features?.length > 0 && (
          <div className={styles["product-info-section"]}>
            <h3 className={styles["info-title"]}>Product Features</h3>
            <ul className={styles["info-list"]}>
              {productData.features.map((item, i) => (
                <li key={`feature-${i}`}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {/* SPECIFICATIONS */}
        <div className={styles["product-spec-section"]}>
          <h3 className={styles["spec-title"]}>Product Specifications</h3>
          <table className={styles["spec-table"]}>
            <tbody>
              {productData.sku && (
                <tr><td>SKU</td><td>{productData.sku}</td></tr>
              )}
              {productData.attributes?.material && (
                <tr><td>Material</td><td>{productData.attributes.material}</td></tr>
              )}
              {productData.attributes?.size?.length > 0 && (
                <tr>
                  <td>Available Sizes</td>
                  <td>{productData.attributes.size.join(", ")}</td>
                </tr>
              )}
              {productData.attributes?.color?.length > 0 && (
                <tr>
                  <td>Available Colours</td>
                  <td>{productData.attributes.color.join(", ")}</td>
                </tr>
              )}
              {[
                ["Dimensions", productData.attributes?.dimensions],
                ["Weight", productData.attributes?.weight],
                ["GSM", productData.attributes?.gsm],
                ["Capacity", productData.attributes?.capacity],
                ["Printing Methods", productData.attributes?.printingMethods?.join(", ")],
                ["Branding Areas", productData.attributes?.brandingAreas?.join(", ")],
                ["Packaging", productData.attributes?.packaging],
                ["Minimum Order", productData.attributes?.moq],
                ["Lead Time", productData.attributes?.leadTime],
                ["Sample Availability", productData.attributes?.sampleAvailability],
                ["Customization", productData.attributes?.customization],
                ["Care Instructions", productData.attributes?.careInstructions],
              ].filter(([, value]) => value).map(([label, value]) => (
                <tr key={label}><td>{label}</td><td>{value}</td></tr>
              ))}
              {productData.additionalInfo?.length > 0 &&
                productData.additionalInfo.map((info, i) => (
                  <tr key={`add-${i}`}><td>{info.label}</td><td>{info.value}</td></tr>
                ))}
              {productData.specifications?.length > 0 &&
                productData.specifications.map((spec, i) => (
                  <tr key={`spec-${i}`}><td>{spec.key}</td><td>{spec.value}</td></tr>
                ))}
            </tbody>
          </table>
        </div>

        <WhyChooseUsProduct
          productName={productData.name}
          subcategoryName={subcategoryData.name}
        />

        {/* RELATED PRODUCTS */}
        {relatedProducts.length > 0 && (
          <div className={styles["related-products-section"]}>
            <h2 className={styles["related-title"]}>You May Also Like</h2>
            <Swiper
              modules={[Navigation, Pagination]}
              spaceBetween={20}
              slidesPerView={2}
              navigation
              pagination={{ clickable: true }}
              breakpoints={{
                640: { slidesPerView: 2 },
                768: { slidesPerView: 3 },
                1024: { slidesPerView: 4 },
              }}
            >
              {relatedProducts.map((relProd, i) => (
                <SwiperSlide key={i}>
                  {/* A real <a href> so crawlers can follow related-product links. */}
                  <Link
                    href={`/${categorySlug}/${subcategorySlug}/${encodeURIComponent(toPublicProductSlug(relProd.slug))}`}
                    className={styles["related-product-card"]}
                  >
                    <Image
                      width={360}
                      height={360}
                      src={relProd.images?.[0]?.url || "/assets/placeholder.webp"}
                      alt={relProd.images?.[0]?.altText || relProd.name}
                      className={styles["related-product-image"]}
                    />
                    <p className={styles["related-product-name"]}>{relProd.name}</p>
                  </Link>
                </SwiperSlide>
              ))}
            </Swiper>
          </div>
        )}
      </div>

      {productData.faqs?.length > 0 && (
        <ProductFAQ
          productName={productData.name}
          subcategoryName={subcategoryData.name}
          categoryName={categoryData.name}
          faqs={productData.faqs}
        />
      )}

      <ProductCTA title={docContent.ctaTitle} description={verifiedCtaDescription} />

      <EnquiryModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        image={productData.images?.[0]?.url}
        description={`Get a personalized quote for ${productData.name}.`}
        productName={productData.name}
        productCode={productData.sku}
        formName="Product enquiry"
      />
    </>
  );
};

export default SingleProductDisplay;
