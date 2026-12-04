import { describe, expect, test } from "vitest";
import {
  flatPriceGuestLimit,
  flatPriceGroupLine,
  groupSizeLine,
  hasFixedTotalPrice,
  isFlatPriceOffer,
} from "../src/convex/tourCatalog";

// The live Cebu City Tour carries this capacity note from the old per-guest
// pricing; it describes who the tour suits, not a traveller limit.
const suitsEveryGroup = "Solo/Friends/Family/Partner";

describe("flat-price offers", () => {
  test("only the Cebu City Tour and the van rental are fixed by slug", () => {
    expect(hasFixedTotalPrice("cebu-city")).toBe(true);
    expect(hasFixedTotalPrice("private-transport")).toBe(true);
    expect(hasFixedTotalPrice("combo-package")).toBe(false);
    expect(hasFixedTotalPrice("moalboal")).toBe(false);
  });

  test("offers added to Private Transportation are fixed by their category", () => {
    expect(
      isFlatPriceOffer({
        slug: "airport-transfer",
        category: "Private Transportation",
      }),
    ).toBe(true);
    expect(
      isFlatPriceOffer({ slug: "moalboal-badian", category: "combo-package" }),
    ).toBe(false);
  });

  test("the price covers the tour's full capacity", () => {
    expect(flatPriceGuestLimit({ capacity: 12 })).toBe(12);
    expect(flatPriceGuestLimit({ capacity: 0 })).toBe(1);
    expect(flatPriceGroupLine({ capacity: 8 })).toBe("Up to 8 travellers");
  });

  test("the group line never reads a capacity note as the traveller limit", () => {
    const cebuCity = {
      slug: "cebu-city",
      category: "City Tour/ Heritage",
      capacity: 12,
      capacityLabel: suitsEveryGroup,
    };

    expect(groupSizeLine(cebuCity)).toBe("Up to 12 travellers");
    expect(groupSizeLine({ ...cebuCity, capacity: 8 })).toBe(
      "Up to 8 travellers",
    );
  });

  test("a per-guest tour keeps the operator's own capacity note", () => {
    expect(
      groupSizeLine({
        slug: "oslob",
        category: "Marine Wildlife Experience",
        capacity: 12,
        capacityLabel: "Joiner Group",
      }),
    ).toBe("Joiner Group");
    expect(
      groupSizeLine({
        slug: "siquijor",
        capacity: 10,
        capacityLabel: "  ",
      }),
    ).toBe("Max 10 guests");
  });
});
