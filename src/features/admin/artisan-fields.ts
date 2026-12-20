import type { Artisan } from "@/db/schema";
import type { FieldSpec } from "@/components/action-form";

export function artisanFields(artisan?: Artisan): FieldSpec[] {
  return [
    ...(artisan ? [{ name: "id", label: "", type: "hidden" as const, value: artisan.id }] : []),
    { name: "name", label: "Name", value: artisan?.name },
    { name: "slug", label: "Web address (slug)", value: artisan?.slug },
    { name: "town", label: "Town", value: artisan?.town },
    { name: "craft", label: "Craft", value: artisan?.craft },
    { name: "story", label: "Story", type: "textarea", value: artisan?.story ?? "" },
    { name: "quote", label: "Quote", value: artisan?.quote ?? "" },
    {
      name: "certifiedTalavera",
      label: "Certified Talavera maker",
      type: "checkbox",
      value: artisan?.certifiedTalavera ? "on" : "",
    },
    {
      name: "certificationReference",
      label: "Certification reference",
      value: artisan?.certificationReference ?? "",
    },
    {
      name: "consentGivenAt",
      label: "Date consent was given",
      type: "date",
      hint: "Required before any of their products can be published.",
      value: artisan?.consentGivenAt?.toISOString().slice(0, 10),
    },
    { name: "consentNote", label: "How consent was given", value: artisan?.consentNote ?? "" },
  ];
}
