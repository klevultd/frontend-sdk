/**
 * Regression: the product card (src/components/product.tsx).
 *
 * The product name is rendered as HTML so that search highlighting and HTML
 * entities from the Klevu API display correctly. These tests pin that visible
 * behaviour plus the rest of the card (link, price, cart, debug info).
 */
import React from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"

const cartAdd = vi.fn()
let debugMode = false

vi.mock("../src/cartContext", () => ({
  useCart: () => ({ items: [], add: cartAdd, remove: vi.fn(), clear: vi.fn() }),
}))
vi.mock("../src/globalVariablesContext", () => ({
  useGlobalVariables: () => ({
    debugMode,
    toggleDebugMode: vi.fn(),
    topCategories: [],
  }),
}))

import { Product } from "../src/components/product"

const baseProduct = (overrides: Record<string, unknown> = {}): any => ({
  id: "p-1",
  itemGroupId: "g-1",
  name: "Classic Sneaker",
  imageUrl: "https://img.example/needtochange/sneaker.jpg",
  salePrice: "49.99",
  currency: "USD",
  ...overrides,
})

const titleOf = (container: HTMLElement) =>
  container.querySelector(".title") as HTMLElement

describe("<Product />", () => {
  beforeEach(() => {
    cartAdd.mockReset()
    debugMode = false
  })

  it("shows a plain product name", () => {
    const { container } = render(<Product product={baseProduct()} />)
    expect(titleOf(container)).toHaveTextContent("Classic Sneaker")
  })

  it("renders search highlight markup in the name as formatting, not as text", () => {
    const { container } = render(
      <Product product={baseProduct({ name: "Classic <b>Sneak</b>er" })} />
    )
    const title = titleOf(container)
    expect(title).toHaveTextContent("Classic Sneaker")
    expect(title.querySelector("b")).toHaveTextContent("Sneak")
    expect(title.textContent).not.toContain("<b>")
  })

  it("decodes HTML entities in the name", () => {
    const { container } = render(
      <Product product={baseProduct({ name: "Socks &amp; Laces" })} />
    )
    expect(titleOf(container)).toHaveTextContent("Socks & Laces")
  })

  it("links to the variant page when the product has an item group", () => {
    render(<Product product={baseProduct()} />)
    expect(screen.getByRole("link")).toHaveAttribute("href", "/products/g-1/p-1")
  })

  it("links to the product page when there is no item group", () => {
    render(<Product product={baseProduct({ itemGroupId: undefined })} />)
    expect(screen.getByRole("link")).toHaveAttribute("href", "/products/p-1")
  })

  it("formats the sale price in the product currency", () => {
    const { container } = render(<Product product={baseProduct()} />)
    const expected = new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: "USD",
    }).format(49.99)
    expect(container.querySelector(".price")).toHaveTextContent(expected)
  })

  it("adds the product to the cart without following the link", () => {
    const product = baseProduct()
    render(<Product product={product} />)
    fireEvent.click(screen.getByRole("button", { name: "Add to cart" }))
    expect(cartAdd).toHaveBeenCalledWith(product)
  })

  it("hides the add-to-cart button when asked to", () => {
    render(<Product product={baseProduct()} hideAddToCart />)
    expect(screen.queryByRole("button", { name: "Add to cart" })).toBeNull()
  })

  it("calls onClick when the card is clicked", () => {
    const onClick = vi.fn((e: React.MouseEvent) => e.preventDefault())
    render(<Product product={baseProduct()} onClick={onClick} />)
    fireEvent.click(screen.getByRole("link"))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it("shows ranking scores only in debug mode", () => {
    const product = baseProduct({ score: "1.23456789" })
    const { unmount } = render(<Product product={product} />)
    expect(screen.queryByText("Score:")).toBeNull()
    unmount()

    debugMode = true
    render(<Product product={product} />)
    expect(screen.getByText("Score:")).toBeInTheDocument()
    expect(screen.getByText("1.23457")).toBeInTheDocument()
  })
})
