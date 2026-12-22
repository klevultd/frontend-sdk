/**
 * Regression: helpers in src/utils.ts that sit next to the new sanitizer.
 */
import { describe, expect, it } from "vitest"
import { getCategoryLabel } from "../src/utils"

describe("getCategoryLabel", () => {
  it("capitalises a single category", () => {
    expect(getCategoryLabel("shoes")).toBe("Shoes")
  })

  it("turns a category path into a breadcrumb label", () => {
    expect(getCategoryLabel("women;footwear;sneakers")).toBe(
      "Women > Footwear > Sneakers"
    )
  })

  it("keeps already-capitalised names", () => {
    expect(getCategoryLabel("Men;Jackets")).toBe("Men > Jackets")
  })
})
