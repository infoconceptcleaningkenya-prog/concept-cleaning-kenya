import { Helmet } from "react-helmet-async";

interface PageHeadProps {
  title: string;
  description: string;
  keywords?: string;
  canonical?: string;
  noIndex?: boolean;
}

const fitMetaText = (value: string, maxLength: number) => {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) return normalized;
  const shortened = normalized.slice(0, maxLength - 1);
  const lastSpace = shortened.lastIndexOf(" ");
  const safeEnd = lastSpace >= maxLength * 0.72 ? lastSpace : maxLength - 1;
  return `${shortened.slice(0, safeEnd).trimEnd()}…`;
};

const PageHead = ({ title, description, keywords, canonical, noIndex = false }: PageHeadProps) => {
  const pageTitle = fitMetaText(title, 60);
  const metaDescription = fitMetaText(description, 160);

  return (
    <Helmet>
      <title>{pageTitle}</title>
      <meta name="description" content={metaDescription} />
      {noIndex && <meta name="robots" content="noindex, nofollow" />}
      {keywords && <meta name="keywords" content={keywords} />}
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={metaDescription} />
      {canonical && <meta property="og:url" content={canonical} />}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={metaDescription} />
      {canonical && <link rel="canonical" href={canonical} />}
    </Helmet>
  );
};

export default PageHead;
