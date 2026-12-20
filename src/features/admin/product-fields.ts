import { asc, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { artisans, categoryEnum, labelEnum, type Product } from "@/db/schema";
import { categoryLabels, productLabels } from "@/features/catalog/messages";
import type { FieldSpec } from "@/components/action-form";

const textFields = [
  ["description", "Description", "textarea"],
  ["size", "Size", "text"],
  ["materials", "Materials", "text"],
  ["care", "Care", "text"],
  ["glazeSafety", "Glaze and lead statement", "textarea"],
  ["foodSafeProof", "Proof of food safety (leave empty if decorative)", "textarea"],
  ["safetyInfo", "Safety information", "textarea"],
  ["manufacturer", "Manufacturer", "text"],
  ["euResponsible", "EU responsible business", "text"],
] as const;

export async function productFields(product?: Product): Promise<FieldSpec[]> {
  const makers = await db()
    .select({ value: artisans.id, label: artisans.name })
    .from(artisans)
    .where(isNull(artisans.consentWithdrawnAt))
    .orderBy(asc(artisans.name));
  return [
    ...(product ? [{ name: "id", label: "", type: "hidden" as const, value: product.id }] : []),
    { name: "name", label: "Name", value: product?.name },
    { name: "slug", label: "Web address (slug)", value: product?.slug },
    {
      name: "artisanId",
      label: "Artisan",
      type: "select",
      options: makers,
      value: product?.artisanId,
    },
    {
      name: "category",
      label: "Category",
      type: "select",
      value: product?.category,
      options: categoryEnum.enumValues.map((value) => ({ value, label: categoryLabels[value] })),
    },
    {
      name: "label",
      label: "Type",
      type: "select",
      value: product?.label ?? "talavera_inspired",
      options: labelEnum.enumValues.map((value) => ({ value, label: productLabels[value] })),
    },
    {
      name: "price",
      label: "Price in euros, VAT included",
      type: "number",
      step: "0.01",
      value: product ? (product.priceCents / 100).toFixed(2) : "",
    },
    {
      name: "stockAdjustment",
      label: product ? "Add or remove stock" : "Stock",
      hint: product ? `Now ${product.stock}. Use a negative number to remove.` : undefined,
      type: "number",
      step: "1",
      value: "0",
    },
    ...textFields.map(([name, label, type]) => ({
      name,
      label,
      type,
      value: product?.[name] ?? "",
    })),
  ];
}
