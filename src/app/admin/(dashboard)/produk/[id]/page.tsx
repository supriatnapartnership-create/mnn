import { notFound } from "next/navigation";
import { getProducts } from "@/lib/repository";
import { ProductEditor } from "@/components/product-editor";

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = id === "baru" ? undefined : (await getProducts(true)).find((p) => p.id === id);
  if (id !== "baru" && !product) notFound();
  return <ProductEditor product={product} />;
}
