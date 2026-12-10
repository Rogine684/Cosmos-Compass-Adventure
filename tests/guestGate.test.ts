import { describe, expect, test } from "vitest";
import { gateHref, HIDDEN_PRICE } from "../src/lib/guest";

// Guests browse freely, but a real price is never shown and every action that
// opens full tour information or starts a booking goes through sign-in first.
describe("guest pricing gate", () => {
  test("the price placeholder is the agreed wording", () => {
    expect(HIDDEN_PRICE).toBe("₱ ----");
  });

  test("a signed-in guest goes straight to the page they asked for", () => {
    expect(gateHref(true, "/tours/moalboal-snorkeling")).toBe(
      "/tours/moalboal-snorkeling",
    );
    expect(gateHref(true, "/book?tour=oslob")).toBe("/book?tour=oslob");
  });

  test("a visitor who is not signed in is sent to sign-in, then back", () => {
    expect(gateHref(false, "/tours/oslob")).toBe(
      `/auth?returnTo=${encodeURIComponent("/tours/oslob")}`,
    );
    expect(gateHref(false, "/book?tour=oslob")).toBe(
      `/auth?returnTo=${encodeURIComponent("/book?tour=oslob")}`,
    );
  });
});
