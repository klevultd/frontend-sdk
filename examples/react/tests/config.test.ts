/**
 * Regression: the demo's built-in Klevu configuration.
 *
 * The demo must keep talking to the same Klevu demo store endpoints with the
 * same API key and recommendation ids, whatever happens to how the config is
 * loaded.
 */
import { beforeEach, describe, expect, it, vi } from "vitest"

const loadConfig = async () => (await import("../src/config")).config

describe("demo config defaults", () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it("uses the Klevu demo store search endpoint and API key", async () => {
    const config = await loadConfig()
    expect(config.url).toBe("https://eucs29v2.ksearchnet.com/cs/v2/search")
    expect(config.apiKey).toBe("klevu-164651914788114877")
  })

  it("keeps the recommendation ids used by the demo pages", async () => {
    const config = await loadConfig()
    expect(config.categoryPageRecommendationId).toBe(
      "k-c0013603-1783-4293-bf80-7b3002587dcb"
    )
    expect(config.checkoutPageRecommendationId).toBe(
      "k-ad471ddc-d8d0-4a5e-9fdf-702baf63b6b6"
    )
    expect(config.homePageRecommendationId1).toBe(
      "k-b1c018f7-ee85-45c0-b65f-b9556f7dc15d"
    )
    expect(config.homePageRecommendationId2).toBe(
      "k-97cece7f-34de-4b3a-b0bc-8e3bfec86e72"
    )
    expect(config.productPageRecommendationId).toBe(
      "k-efd5337c-051e-44a2-810c-e23de2be513f"
    )
    expect(config.recommendationsApiUrl).toBe(
      "https://config-cdn.ksearchnet.com/recommendations/"
    )
  })

  it("keeps the analytics, visitor and IP-check service endpoints", async () => {
    const config = await loadConfig()
    expect(config.eventsApiV1Url).toBe("https://stats.ksearchnet.com/analytics/")
    expect(config.eventsApiV2Url).toBe(
      "https://stats.ksearchnet.com/analytics/collect"
    )
    expect(config.visitorServiceUrl).toBe(
      "https://visitor.service.ksearchnet.com/public/1.0"
    )
    expect(config.ipv6ServiceUrl).toBe("https://ipv6check.ksearchnet.com")
    expect(config.ipv4ServiceUrl).toBe("https://ipv4check.ksearchnet.com")
  })

  it("has no custom navigation by default (app bar falls back to top categories)", async () => {
    const config = await loadConfig()
    expect(config.nav).toEqual([])
  })

  it("loads when localStorage holds no saved config", async () => {
    window.localStorage.removeItem("demo-config")
    const config = await loadConfig()
    expect(config.url).toBe("https://eucs29v2.ksearchnet.com/cs/v2/search")
  })

  it("loads without throwing when localStorage holds malformed JSON", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    window.localStorage.setItem("demo-config", "{not json")
    const config = await loadConfig()
    expect(config.apiKey).toBe("klevu-164651914788114877")
  })
})
