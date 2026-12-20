import { describe, expect, test } from "vitest";
import { explorePackagesLabel } from "../src/lib/explore-packages";

// The homepage category card CTA is now a fixed label; the per-card offer
// count moved onto its own line above the button (see the card component).
describe("homepage category CTA", () => {
  test("every category card uses the same Explore CTA", () => {
    expect(explorePackagesLabel(12)).toBe("Click To Explore Tour Offer");
    expect(explorePackagesLabel(10)).toBe("Click To Explore Tour Offer");
    expect(explorePackagesLabel(5)).toBe("Click To Explore Tour Offer");
    expect(explorePackagesLabel(2)).toBe("Click To Explore Tour Offer");
    expect(explorePackagesLabel(1)).toBe("Click To Explore Tour Offer");
  });
});
