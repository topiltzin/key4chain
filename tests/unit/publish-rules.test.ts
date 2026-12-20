import { describe, expect, test } from "vitest";
import { publishBlockers } from "@/features/catalog/publish-rules";

const artisan = {
  consentGivenAt: new Date("2026-01-01"),
  consentWithdrawnAt: null,
  certifiedTalavera: false,
};
const keychain = {
  category: "keychain" as const,
  label: "talavera_inspired" as const,
  materials: "Painted wood, steel ring",
  safetyInfo: "Not a toy. Small parts.",
  glazeSafety: "",
};

describe("publishBlockers", () => {
  test("allows a complete product", () => {
    expect(publishBlockers(keychain, artisan, 1)).toEqual([]);
  });

  test("requires consent that is given and not withdrawn", () => {
    const neverGiven = { ...artisan, consentGivenAt: null };
    const withdrawn = { ...artisan, consentWithdrawnAt: new Date("2026-02-01") };

    expect(publishBlockers(keychain, neverGiven, 1)).toEqual(["artisan_consent"]);
    expect(publishBlockers(keychain, withdrawn, 1)).toEqual(["artisan_consent"]);
  });

  test("requires a photo, materials and safety information", () => {
    const bare = { ...keychain, materials: " ", safetyInfo: "" };

    expect(publishBlockers(bare, artisan, 0)).toEqual(["photo", "materials", "safety_info"]);
  });

  test("allows the certified label only for a certified artisan", () => {
    const certified = {
      ...keychain,
      label: "certified_talavera" as const,
      glazeSafety: "Lead-free glaze",
    };

    expect(publishBlockers(certified, artisan, 1)).toEqual(["artisan_not_certified"]);
    expect(publishBlockers(certified, { ...artisan, certifiedTalavera: true }, 1)).toEqual([]);
  });

  test("requires a glaze statement for earrings and ceramics", () => {
    const earring = { ...keychain, category: "earring" as const };
    const ceramicKeychain = { ...keychain, materials: "Glazed ceramic, steel ring" };

    expect(publishBlockers(earring, artisan, 1)).toEqual(["glaze_safety"]);
    expect(publishBlockers(ceramicKeychain, artisan, 1)).toEqual(["glaze_safety"]);
  });
});
