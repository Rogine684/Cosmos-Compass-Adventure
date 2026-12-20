import { describe, expect, it } from "vitest";
import { detectBrowser, detectPlatform } from "../src/lib/install-prompt";

const UA = {
  chromeWin:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  edgeWin:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
  firefoxWin:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:129.0) Gecko/20100101 Firefox/129.0",
  safariMac:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15",
  iphoneSafari:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  iphoneChrome:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0.6478.153 Mobile/15E148 Safari/604.1",
  iphoneFirefox:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/128.0 Mobile/15E148 Safari/605.1.15",
  androidChrome:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  ipadSafari:
    "Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
};

describe("install steps follow the device and the browser", () => {
  it("tells the device apart", () => {
    expect(detectPlatform(UA.iphoneSafari)).toBe("ios");
    expect(detectPlatform(UA.ipadSafari)).toBe("ios");
    expect(detectPlatform(UA.androidChrome)).toBe("android");
    expect(detectPlatform(UA.chromeWin)).toBe("desktop");
    expect(detectPlatform(UA.safariMac)).toBe("desktop");
    expect(detectPlatform(UA.firefoxWin)).toBe("desktop");
  });

  it("tells the browser apart", () => {
    expect(detectBrowser(UA.chromeWin)).toBe("chrome");
    expect(detectBrowser(UA.edgeWin)).toBe("edge");
    expect(detectBrowser(UA.firefoxWin)).toBe("firefox");
    expect(detectBrowser(UA.safariMac)).toBe("safari");
    expect(detectBrowser(UA.iphoneSafari)).toBe("safari");
    expect(detectBrowser(UA.iphoneChrome)).toBe("chrome");
    expect(detectBrowser(UA.iphoneFirefox)).toBe("firefox");
    expect(detectBrowser(UA.androidChrome)).toBe("chrome");
    expect(detectBrowser("")).toBe("other");
  });

  it("knows only Safari can add to an iPhone home screen", () => {
    // The page shows "Open Safari, then add it" unless both are true.
    const safariOnIphone =
      detectPlatform(UA.iphoneSafari) === "ios" &&
      detectBrowser(UA.iphoneSafari) === "safari";
    const chromeOnIphone =
      detectPlatform(UA.iphoneChrome) === "ios" &&
      detectBrowser(UA.iphoneChrome) === "safari";
    expect(safariOnIphone).toBe(true);
    expect(chromeOnIphone).toBe(false);
  });
});
