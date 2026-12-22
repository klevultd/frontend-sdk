/**
 * Regression: the quick search dropdown (src/components/quicksearch.tsx).
 *
 * Suggestions and category names come back from Klevu with highlight markup
 * and are rendered as HTML. These tests pin what the user sees in the
 * dropdown with the Klevu SDK mocked out.
 */
import React from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"

const klevuFetch = vi.fn()

vi.mock("@klevu/core", () => {
  const descriptor = (kind: string) => (...args: any[]) => ({ kind, args })
  return {
    KlevuFetch: (...args: any[]) => klevuFetch(...args),
    KlevuKMCSettings: vi.fn(async () => ({
      root: { klevu_webstorePopularTerms: ["jeans", "boots"] },
    })),
    KlevuLastSearches: { get: () => [{ term: "red dress", timestamp: 1 }] },
    KlevuListenDomEvent: vi.fn(() => () => {}),
    KlevuDomEvents: { LastSearchUpdate: "klevu-last-search-update" },
    KlevuTypeOfRecord: { Product: "KLEVU_PRODUCT", Category: "KLEVU_CATEGORY" },
    search: descriptor("search"),
    suggestions: descriptor("suggestions"),
    trendingProducts: descriptor("trending"),
    personalisation: descriptor("personalisation"),
    sendSearchEvent: descriptor("sendSearchEvent"),
  }
})
vi.mock("../src/globalVariablesContext", () => ({
  useGlobalVariables: () => ({
    debugMode: false,
    toggleDebugMode: vi.fn(),
    topCategories: [],
  }),
}))
vi.mock("../src/cartContext", () => ({
  useCart: () => ({ items: [], add: vi.fn(), remove: vi.fn(), clear: vi.fn() }),
}))

import { QuickSearch } from "../src/components/quicksearch"

const product = (id: string, name: string): any => ({
  id,
  itemGroupId: "",
  name,
  imageUrl: "https://img.example/x.jpg",
  salePrice: "10",
  currency: "USD",
})

/** A fake KlevuFetch response that answers by the query id prefix. */
const fetchResponse = (opts: {
  products?: any[]
  suggestions?: string[]
  categories?: string[]
  trending?: any[]
}) => ({
  queriesById: (id: string) => {
    if (id.startsWith("search")) {
      return {
        records: opts.products ?? [],
        searchClickEvent: () => vi.fn(),
      }
    }
    if (id.startsWith("categoriesId")) {
      return { records: (opts.categories ?? []).map((name) => ({ name })) }
    }
    if (id.startsWith("trending")) {
      return { records: opts.trending ?? [] }
    }
    return undefined
  },
  suggestionsById: () => ({
    suggestions: (opts.suggestions ?? []).map((suggest) => ({ suggest })),
  }),
})

const renderQuickSearch = (props: Partial<React.ComponentProps<typeof QuickSearch>> = {}) =>
  render(<QuickSearch label="Quick Search" currentUrl="/" {...props} />)

const input = () => screen.getByPlaceholderText("Search for products")

describe("<QuickSearch />", () => {
  beforeEach(() => {
    klevuFetch.mockReset()
  })

  it("renders the search box with its label", () => {
    renderQuickSearch()
    expect(screen.getByLabelText("Quick Search")).toBeInTheDocument()
    expect(input()).toHaveAttribute("autocomplete", "off")
  })

  it("shows popular searches, last searches and trending products on focus", async () => {
    klevuFetch.mockResolvedValue(
      fetchResponse({ trending: [product("t1", "Trending Tee")] })
    )
    renderQuickSearch()
    fireEvent.focus(input())

    expect(await screen.findByText("Popular searches")).toBeInTheDocument()
    expect(screen.getByText("jeans")).toBeInTheDocument()
    expect(screen.getByText("Last searches")).toBeInTheDocument()
    expect(screen.getByText("red dress")).toBeInTheDocument()
    expect(await screen.findByText("Trending products")).toBeInTheDocument()
    expect(screen.getByText("Trending Tee")).toBeInTheDocument()
  })

  it("does not search for terms shorter than 3 characters", async () => {
    klevuFetch.mockResolvedValue(fetchResponse({}))
    renderQuickSearch()
    fireEvent.change(input(), { target: { value: "ab" } })
    await new Promise((r) => setTimeout(r, 400))
    const searchCalls = klevuFetch.mock.calls.filter((call) =>
      call.some((d: any) => d?.kind === "search")
    )
    expect(searchCalls).toHaveLength(0)
  })

  it("shows highlighted suggestions, found categories and products for a search", async () => {
    klevuFetch.mockResolvedValue(
      fetchResponse({
        products: [product("p1", "Red <b>Shoe</b>"), product("p2", "Blue Shoe")],
        suggestions: ["<b>sho</b>es", "<b>sho</b>rts"],
        categories: ["<b>Sho</b>es &amp; Boots"],
      })
    )
    renderQuickSearch()
    fireEvent.focus(input())
    fireEvent.change(input(), { target: { value: "sho" } })

    const suggestionsHeading = await screen.findByText(
      "Suggestions",
      {},
      { timeout: 2000 }
    )
    const suggestionList = suggestionsHeading.nextElementSibling as HTMLElement
    const items = within(suggestionList).getAllByRole("listitem")
    expect(items.map((li) => li.textContent)).toEqual(["shoes", "shorts"])
    expect(items[0].querySelector("b")).toHaveTextContent("sho")

    const categoriesHeading = screen.getByText("Found categories")
    const categoryItem = within(
      categoriesHeading.nextElementSibling as HTMLElement
    ).getByRole("listitem")
    expect(categoryItem).toHaveTextContent("Shoes & Boots")
    expect(categoryItem.querySelector("b")).toHaveTextContent("Sho")

    expect(screen.getByText("Search results")).toBeInTheDocument()
    expect(screen.getByText("Blue Shoe")).toBeInTheDocument()
    expect(screen.queryByText("Popular searches")).toBeNull()
  })

  it("strips scripts and event handlers from suggestions and categories but keeps highlights", async () => {
    delete (window as any).__xss
    klevuFetch.mockResolvedValue(
      fetchResponse({
        suggestions: [
          '<b>sho</b>es<img src=x onerror="window.__xss=1">',
          "<b>sho</b>rts<script>window.__xss=1</script>",
          '<a href="javascript:window.__xss=1">shoe</a>',
          '<svg onload="window.__xss=1"></svg>socks',
        ],
        categories: ['<b>Sho</b>es<img src=x onerror="window.__xss=1">'],
      })
    )
    renderQuickSearch()
    fireEvent.focus(input())
    fireEvent.change(input(), { target: { value: "sho" } })

    const suggestionsHeading = await screen.findByText(
      "Suggestions",
      {},
      { timeout: 2000 }
    )
    const suggestionList = suggestionsHeading.nextElementSibling as HTMLElement
    const categoryList = screen.getByText("Found categories")
      .nextElementSibling as HTMLElement

    const assertInert = (root: HTMLElement) => {
      expect(root.querySelector("img, script, svg, iframe")).toBeNull()
      root.querySelectorAll("*").forEach((el) => {
        for (const attr of Array.from(el.attributes)) {
          expect(attr.name.startsWith("on")).toBe(false)
          expect(attr.value.toLowerCase()).not.toContain("javascript:")
        }
      })
    }
    assertInert(suggestionList)
    assertInert(categoryList)

    const suggestionItems = within(suggestionList).getAllByRole("listitem")
    expect(suggestionItems.map((li) => li.textContent)).toEqual([
      "shoes",
      "shorts",
      "shoe",
      "socks",
    ])
    expect(suggestionItems[0].querySelector("b")).toHaveTextContent("sho")

    const categoryItem = within(categoryList).getByRole("listitem")
    expect(categoryItem).toHaveTextContent("Shoes")
    expect(categoryItem.querySelector("b")).toHaveTextContent("Sho")

    expect((window as any).__xss).toBeUndefined()
  })

  it("queries products, categories and suggestions for the typed term", async () => {
    klevuFetch.mockResolvedValue(fetchResponse({}))
    renderQuickSearch()
    fireEvent.change(input(), { target: { value: "jacket" } })
    await waitFor(
      () =>
        expect(
          klevuFetch.mock.calls.some((call) =>
            call.some((d: any) => d?.kind === "suggestions")
          )
        ).toBe(true),
      { timeout: 2000 }
    )
    const call = klevuFetch.mock.calls.find((c) =>
      c.some((d: any) => d?.kind === "suggestions")
    )!
    expect(call.map((d: any) => d.kind)).toEqual([
      "search",
      "search",
      "suggestions",
    ])
    expect(call.every((d: any) => d.args[0] === "jacket")).toBe(true)
  })

  it("calls onSearchClick with the term when Enter is pressed", () => {
    klevuFetch.mockResolvedValue(fetchResponse({}))
    const onSearchClick = vi.fn()
    renderQuickSearch({ onSearchClick })
    fireEvent.change(input(), { target: { value: "boots" } })
    fireEvent.keyDown(input(), { key: "Enter" })
    expect(onSearchClick).toHaveBeenCalledWith("boots")
  })

  it("calls onProductClick when a search result is clicked", async () => {
    const shoe = product("p1", "Trail Shoe")
    klevuFetch.mockResolvedValue(fetchResponse({ products: [shoe] }))
    const onProductClick = vi.fn()
    renderQuickSearch({ onProductClick })
    fireEvent.focus(input())
    fireEvent.change(input(), { target: { value: "trail" } })
    const name = await screen.findByText("Trail Shoe", {}, { timeout: 2000 })
    fireEvent.click(name.closest("a")!)
    expect(onProductClick).toHaveBeenCalledWith(shoe)
  })
})
