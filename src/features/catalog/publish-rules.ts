import type { Artisan } from "../../db/schema/artisans";
import type { Product } from "../../db/schema/products";

export type PublishBlocker =
  | "artisan_consent"
  | "photo"
  | "materials"
  | "safety_info"
  | "artisan_not_certified"
  | "glaze_safety";

export function isPublishable(
  artisan: Pick<Artisan, "consentGivenAt" | "consentWithdrawnAt">,
): boolean {
  return artisan.consentGivenAt !== null && artisan.consentWithdrawnAt === null;
}

type ProductFacts = Pick<
  Product,
  "category" | "label" | "materials" | "safetyInfo" | "glazeSafety"
>;
type ArtisanFacts = Pick<Artisan, "consentGivenAt" | "consentWithdrawnAt" | "certifiedTalavera">;

export function publishBlockers(
  product: ProductFacts,
  artisan: ArtisanFacts,
  imageCount: number,
): PublishBlocker[] {
  // Earrings and ceramics: every earring or Talavera piece, and any keychain sold as ceramic.
  const needsGlazeStatement =
    product.category !== "keychain" ||
    product.label !== "talavera_inspired" ||
    /ceramic|clay|glaze/i.test(product.materials);
  const rules: [PublishBlocker, boolean][] = [
    ["artisan_consent", !isPublishable(artisan)],
    ["photo", imageCount === 0],
    ["materials", product.materials.trim() === ""],
    ["safety_info", product.safetyInfo.trim() === ""],
    ["artisan_not_certified", product.label === "certified_talavera" && !artisan.certifiedTalavera],
    ["glaze_safety", needsGlazeStatement && product.glazeSafety.trim() === ""],
  ];
  return rules.filter(([, blocked]) => blocked).map(([blocker]) => blocker);
}
