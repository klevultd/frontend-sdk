/**
 * Fix verification for security finding AIK-13.04: persistent DOM-based XSS
 * via the `demo-config` parameter on headlessdemo.klevu.com.
 *
 * These tests describe the fixed behaviour. They are expected to FAIL on the
 * vulnerable code and PASS once the fix is in place.
 */
import React from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"

vi.mock("../src/cartContext", () => ({
  useCart: () => ({ items: [], add: vi.fn(), remove: vi.fn(), clear: vi.fn() }),
}))
vi.mock("../src/globalVariablesContext", () => ({
  useGlobalVariables: () => ({
    debugMode: false,
    toggleDebugMode: vi.fn(),
    topCategories: [],
  }),
}))
vi.mock("../src/components/quicksearch", () => ({
  QuickSearch: () => null,
}))

import { Product } from "../src/components/product"
import { Footer } from "../src/components/footer"
import AppBar from "../src/components/appbar"
import * as utilsModule from "../src/utils"

const ATTACKER_URL = "https://attacker.invalid/cs/v2/search"
const KLEVU_URL = "https://eucs29v2.ksearchnet.com/cs/v2/search"

const loadConfig = async () => {
  vi.resetModules()
  return (await import("../src/config")).config
}

describe("AIK-13.04: config cannot be changed from outside", () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.history.replaceState({}, "", "/")
  })

  it("ignores a demo-config query parameter", async () => {
    const payload = encodeURIComponent(JSON.stringify({ url: ATTACKER_URL }))
    window.history.replaceState({}, "", `/search?q=shoes&demo-config=${payload}`)
    const config = await loadConfig()
    expect(config.url).toBe(KLEVU_URL)
  })

  it("does not persist URL-supplied config to localStorage", async () => {
    const payload = encodeURIComponent(JSON.stringify({ url: ATTACKER_URL }))
    window.history.replaceState({}, "", `/search?demo-config=${payload}`)
    await loadConfig()
    expect(window.localStorage.getItem("demo-config") ?? "").not.toContain(
      "attacker.invalid"
    )
  })

  it("ignores a config previously saved in localStorage (and leaves it in place)", async () => {
    const saved = JSON.stringify({ url: ATTACKER_URL, apiKey: "attacker-key" })
    window.localStorage.setItem("demo-config", saved)
    const config = await loadConfig()
    expect(config.url).toBe(KLEVU_URL)
    expect(config.apiKey).toBe("klevu-164651914788114877")
    expect(window.localStorage.getItem("demo-config")).toBe(saved)
  })

  it("no longer exposes saveConfig/resetConfig for runtime overrides", async () => {
    vi.resetModules()
    const mod: Record<string, unknown> = await import("../src/config")
    expect(mod.saveConfig).toBeUndefined()
    expect(mod.resetConfig).toBeUndefined()
  })
})

describe("AIK-13.04: config controls removed from the UI", () => {
  it("footer has no 'Change configuration' control", () => {
    render(<Footer />)
    expect(screen.queryByText("Change configuration")).toBeNull()
  })

  it("app bar has no configuration drawer button", async () => {
    const { container } = render(
      <MemoryRouter>
        <AppBar />
      </MemoryRouter>
    )
    // Only the Klevu logo, cart and debug toggle remain (no categories mocked).
    expect(container.querySelectorAll("button")).toHaveLength(1) // cart
    expect(screen.getByRole("checkbox", { name: "Debug Mode" })).toBeInTheDocument()
  })
})

describe("AIK-13.04: API-supplied HTML cannot run script", () => {
  const payloads = [
    '<img src=x onerror="window.__xss=1">',
    '<svg onload="window.__xss=1"></svg>',
    '<a href="javascript:window.__xss=1">x</a>',
    "<script>window.__xss=1</script>",
    '<iframe src="javascript:window.__xss=1"></iframe>',
  ]

  const assertInert = (root: Element) => {
    expect(root.querySelector("img, svg, script, iframe")).toBeNull()
    root.querySelectorAll("*").forEach((el) => {
      for (const attr of Array.from(el.attributes)) {
        expect(attr.name.startsWith("on")).toBe(false)
        expect(attr.value.toLowerCase()).not.toContain("javascript:")
      }
    })
  }

  it.each(payloads)("product name is rendered safely: %s", async (payload) => {
    const { container } = render(
      <Product
        product={{
          id: "p",
          name: `Shoe ${payload}`,
          imageUrl: "https://img.example/x.jpg",
          salePrice: "1",
          currency: "USD",
        } as any}
      />
    )
    const title = container.querySelector(".title")!
    expect(title).toHaveTextContent("Shoe")
    assertInert(title)
  })

  it("keeps harmless highlight markup in product names", async () => {
    const { container } = render(
      <Product
        product={{
          id: "p",
          name: 'Red <b>Shoe</b><img src=x onerror="window.__xss=1">',
          imageUrl: "https://img.example/x.jpg",
          salePrice: "1",
          currency: "USD",
        } as any}
      />
    )
    const title = container.querySelector(".title")!
    expect(title.querySelector("b")).toHaveTextContent("Shoe")
    assertInert(title)
  })

  it("the sanitizer strips scriptable markup but keeps highlight tags", async () => {
    const utils: Record<string, any> = utilsModule
    expect(typeof utils.sanitizeHtml).toBe("function")
    const out: string = utils.sanitizeHtml(
      '<b>sho</b>es<img src=x onerror=alert(1)><script>alert(1)</script>'
    )
    expect(out).toBe("<b>sho</b>es")
    expect(utils.sanitizeHtml(undefined)).toBe("")
  })
})
