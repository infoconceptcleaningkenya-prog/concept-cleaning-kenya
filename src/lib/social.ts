export const SITE_URL = "https://concept-cleaning-kenya.lovable.app";

export const buildSocialCaption = (title: string, excerpt: string | null, slug: string) => {
  const link = `${SITE_URL}/blog/${slug}`;
  return `🧼 ${title}

${excerpt ?? ""}

📍 Serving Nairobi, Kiambu, Kajiado & Machakos

📲 Book Now via WhatsApp

🔗 Read more:
${link}`;
};
