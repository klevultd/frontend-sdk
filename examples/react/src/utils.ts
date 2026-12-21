import DOMPurify from "dompurify"

/**
 * Sanitize HTML that comes from search API responses before it is rendered
 * with dangerouslySetInnerHTML. Only simple highlight/formatting tags are kept;
 * scripts, event handlers and other markup are removed (AIK-13.04).
 */
export function sanitizeHtml(html: string | undefined | null): string {
  return DOMPurify.sanitize(html ?? "", {
    ALLOWED_TAGS: ["b", "strong", "em", "i", "u", "mark", "span"],
    ALLOWED_ATTR: [],
  })
}

import { capitalize } from "@mui/material"

export const getCategoryLabel = (category: string) => {
  return category
    .split(";")
    .map((r) => capitalize(r))
    .join(" > ")
}
