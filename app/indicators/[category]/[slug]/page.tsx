import { notFound } from "next/navigation";
import IndicatorProductDetail from "@/components/IndicatorProductDetail";
import { getProductBySlug } from "@/lib/indicators-catalog";

export default async function IndicatorProductPage({
  params,
}: {
  params: Promise<{ category: string; slug: string }>;
}) {
  const { category, slug } = await params;
  const product = getProductBySlug(category, slug);
  if (!product) {
    notFound();
  }
  return <IndicatorProductDetail product={product} />;
}
