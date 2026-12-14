import { notFound } from "next/navigation";
import IndicatorsMarketplace from "@/components/IndicatorsMarketplace";
import { getCategoryMeta } from "@/lib/indicators-catalog";

export default async function IndicatorCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const meta = getCategoryMeta(category);
  if (!meta) {
    notFound();
  }
  return <IndicatorsMarketplace activeCategory={meta.slug} />;
}
