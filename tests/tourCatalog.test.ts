import { describe, expect, test } from "vitest";
import {
  bookingGuestLimit,
  flatPriceGroupLine,
  groupSizeLine,
  hasFixedTotalPrice,
  isFlatPriceOffer,
  travellerLimit,
} from "../src/convex/tourCatalog";

// The live Cebu City Tour carries this capacity note from its per-guest
// pricing; it describes who the tour suits, not a traveller limit.
const suitsEveryGroup = "Solo/Friends/Family/Partner";

describe("flat-price offers", () => {
  test("only the private van rental is fixed by slug", () => {
    expect(hasFixedTotalPrice("private-transport")).toBe(true);
    expect(hasFixedTotalPrice("cebu-city")).toBe(false);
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

  test("the Cebu City Tour is priced per guest again", () => {
    expect(
      isFlatPriceOffer({ slug: "cebu-city", category: "City Tour/ Heritage" }),
    ).toBe(false);
  });

  test("the tour's capacity is the number the operator set", () => {
    expect(travellerLimit({ capacity: 12 })).toBe(12);
    expect(travellerLimit({ capacity: 0 })).toBe(1);
    expect(flatPriceGroupLine({ capacity: 8 })).toBe("Up to 8 travellers");
  });

  test("a per-guest tour takes up to 999 travellers in one booking", () => {
    expect(
      bookingGuestLimit({
        slug: "cebu-city",
        category: "City Tour/ Heritage",
        capacity: 12,
      }),
    ).toBe(999);
    expect(bookingGuestLimit({ slug: "moalboal", capacity: 12 })).toBe(999);
    expect(
      bookingGuestLimit({
        slug: "private-transport",
        category: "Private Transportation",
        capacity: 12,
      }),
    ).toBe(12);
  });

  test("a per-guest tour keeps the operator's own capacity note", () => {
    expect(
      groupSizeLine({
        slug: "cebu-city",
        category: "City Tour/ Heritage",
        capacity: 12,
        capacityLabel: suitsEveryGroup,
      }),
    ).toBe(suitsEveryGroup);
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

  test("a flat-price offer states the travellers one price covers", () => {
    expect(
      groupSizeLine({
        slug: "private-transport",
        category: "Private Transportation",
        capacity: 12,
        capacityLabel: "12",
      }),
    ).toBe("Up to 12 travellers");
  });
});
