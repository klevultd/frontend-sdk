/**
 * Demo configuration.
 *
 * Configuration is fixed at build time. It is intentionally NOT read from the
 * URL (`?demo-config=`) or from localStorage: allowing runtime overrides let an
 * external link point the demo at an attacker-controlled search endpoint
 * (security finding AIK-13.04).
 */

type Config = {
  url: string
  apiKey: string
  categoryPageRecommendationId: string
  checkoutPageRecommendationId: string
  homePageRecommendationId1: string
  homePageRecommendationId2: string
  productPageRecommendationId: string
  recommendationsApiUrl: string
  nav: Array<{
    key: string
    label: string
  }>
  eventsApiV2Url: string
  eventsApiV1Url: string
  visitorServiceUrl: string
  ipv6ServiceUrl: string
  ipv4ServiceUrl: string
}

export const config: Config = {
  url: "https://eucs29v2.ksearchnet.com/cs/v2/search",
  apiKey: "klevu-164651914788114877",
  categoryPageRecommendationId: "k-c0013603-1783-4293-bf80-7b3002587dcb",
  checkoutPageRecommendationId: "k-ad471ddc-d8d0-4a5e-9fdf-702baf63b6b6",
  homePageRecommendationId1: "k-b1c018f7-ee85-45c0-b65f-b9556f7dc15d",
  homePageRecommendationId2: "k-97cece7f-34de-4b3a-b0bc-8e3bfec86e72",
  productPageRecommendationId: "k-efd5337c-051e-44a2-810c-e23de2be513f",
  recommendationsApiUrl: "https://config-cdn.ksearchnet.com/recommendations/",
  nav: [],
  eventsApiV1Url: "https://stats.ksearchnet.com/analytics/",
  eventsApiV2Url: "https://stats.ksearchnet.com/analytics/collect",
  visitorServiceUrl: "https://visitor.service.ksearchnet.com/public/1.0",
  ipv6ServiceUrl: "https://ipv6check.ksearchnet.com",
  ipv4ServiceUrl: "https://ipv4check.ksearchnet.com",
}
