/**
 * Regression: the app bar and footer (src/components/appbar.tsx, footer.tsx),
 * which lose their configuration controls in the AIK-13.04 fix. Everything
 * else on them must keep working.
 */
import React from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, within } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"

const toggleDebugMode = vi.fn()
let debugMode = false

vi.mock("../src/globalVariablesContext", () => ({
  useGlobalVariables: () => ({
    debugMode,
    toggleDebugMode,
    topCategories: [
      { id: "women", label: "Women" },
      { id: "men", label: "Men" },
      { id: "kids", label: "Kids" },
      { id: "sale", label: "Sale" },
    ],
  }),
}))
vi.mock("../src/cartContext", () => ({
  useCart: () => ({
    items: [{ id: "a" }, { id: "b" }],
    add: vi.fn(),
    remove: vi.fn(),
    clear: vi.fn(),
  }),
}))
// The quick search has its own tests; here we only check the app bar wires it up.
vi.mock("../src/components/quicksearch", () => ({
  QuickSearch: (props: { label: string; enablePersonalisation?: boolean }) => (
    <div
      data-testid="quicksearch"
      data-personalisation={String(!!props.enablePersonalisation)}
    >
      {props.label}
    </div>
  ),
}))

import ResponsiveAppBar from "../src/components/appbar"
import { Footer } from "../src/components/footer"

const renderAppBar = () =>
  render(
    <MemoryRouter>
      <ResponsiveAppBar />
    </MemoryRouter>
  )

describe("<ResponsiveAppBar />", () => {
  beforeEach(() => {
    toggleDebugMode.mockReset()
    debugMode = false
  })

  it("links the Klevu logo to the home page", () => {
    renderAppBar()
    expect(screen.getByAltText("Klevu").closest("a")).toHaveAttribute("href", "/")
  })

  it("shows the first three top categories as navigation", () => {
    renderAppBar()
    for (const [label, id] of [
      ["Women", "women"],
      ["Men", "men"],
      ["Kids", "kids"],
    ]) {
      expect(screen.getByRole("button", { name: label }).closest("a")).toHaveAttribute(
        "href",
        `/category/${id}`
      )
    }
    expect(screen.queryByRole("button", { name: "Sale" })).toBeNull()
  })

  it("shows both quick searches, with and without personalisation", () => {
    renderAppBar()
    const searches = screen.getAllByTestId("quicksearch")
    expect(searches.map((s) => s.textContent)).toEqual([
      "Quick Search",
      "QS with personalisation",
    ])
    expect(searches.map((s) => s.dataset.personalisation)).toEqual([
      "false",
      "true",
    ])
  })

  it("shows the cart with its item count", () => {
    renderAppBar()
    const cartLink = document.querySelector('a[href="/cart"]') as HTMLElement
    expect(cartLink).not.toBeNull()
    expect(cartLink.parentElement).toHaveTextContent("2")
  })

  it("toggles debug mode from the switch", () => {
    renderAppBar()
    const toggle = screen.getByRole("checkbox", { name: "Debug Mode" })
    expect(toggle).not.toBeChecked()
    fireEvent.click(toggle)
    expect(toggleDebugMode).toHaveBeenCalledWith(true)
  })

  it("reflects debug mode when it is already on", () => {
    debugMode = true
    renderAppBar()
    expect(screen.getByRole("checkbox", { name: "Debug Mode" })).toBeChecked()
  })
})

describe("<Footer />", () => {
  it("shows the Links section with its three links", () => {
    render(<Footer />)
    expect(screen.getByText("Links")).toBeInTheDocument()
    const list = screen.getByRole("list")
    const links = within(list).getAllByRole("link")
    expect(links.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Klevu homepage", "https://www.klevu.com"],
      [
        "@klevu/core GitHub",
        "https://github.com/klevultd/frontend-sdk/blob/master/packages/klevu-core/README.md",
      ],
      ["Klevu Developers", "https://developers.klevu.com/"],
    ])
    links.forEach((a) => expect(a).toHaveAttribute("target", "_blank"))
  })

  it("shows the copyright line", () => {
    render(<Footer />)
    expect(screen.getByText(/© Klevu 2022/)).toBeInTheDocument()
  })
})
