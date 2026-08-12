(() => {
  "use strict";

  window.collectVisualMetrics = function collectVisualMetrics(options = {}) {
    const maxElements = Math.max(1, Math.min(Number(options.maxElements || 800), 2000));
    const viewportId = String(options.viewportId || `${window.innerWidth}x${window.innerHeight}`);
    const stateId = String(options.stateId || document.body?.dataset?.state || "default");
    const selector = options.selector || [
      "[data-visual-measure]",
      "[data-visual-id]",
      "[data-protected]",
      "h1", "h2", "h3", "h4", "p", "li", "a", "button", "input", "textarea", "select", "label",
      "header", "nav", "main", "section", "article", "aside", "footer"
    ].join(",");

    const candidates = Array.from(document.querySelectorAll(selector));
    const seen = new Set();
    const elements = [];

    for (const element of candidates) {
      if (elements.length >= maxElements || seen.has(element)) continue;
      seen.add(element);
      if (element.getAttribute("data-visual-measure") === "false") continue;
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) continue;
      if (rect.width <= 0 || rect.height <= 0) continue;

      const explicitId = element.getAttribute("data-visual-id") || element.id || null;
      const generatedId = `${element.tagName.toLowerCase()}:${elements.length + 1}`;
      const parsePx = value => {
        const parsed = Number.parseFloat(value);
        return Number.isFinite(parsed) ? parsed : null;
      };
      const textLength = (element.innerText || element.value || "").trim().length;
      elements.push({
        id: explicitId || generatedId,
        stable_id: Boolean(explicitId),
        tag: element.tagName.toLowerCase(),
        protected: element.hasAttribute("data-protected"),
        text_length: textLength,
        rect: {x: rect.x, y: rect.y, width: rect.width, height: rect.height},
        client_width: element.clientWidth,
        client_height: element.clientHeight,
        scroll_width: element.scrollWidth,
        scroll_height: element.scrollHeight,
        styles: {
          font_family: style.fontFamily,
          font_size_px: parsePx(style.fontSize),
          line_height_px: style.lineHeight === "normal" ? null : parsePx(style.lineHeight),
          font_weight: style.fontWeight,
          letter_spacing_px: style.letterSpacing === "normal" ? 0 : parsePx(style.letterSpacing),
          text_align: style.textAlign,
          display: style.display,
          visibility: style.visibility
        }
      });
    }

    const root = document.documentElement;
    const safeUrl = `${location.origin}${location.pathname}${location.hash}`;
    return {
      schema_version: "frontend-capture-1.0.0",
      captured_at: new Date().toISOString(),
      url: safeUrl,
      viewport: {
        id: viewportId,
        state_id: stateId,
        width: window.innerWidth,
        height: window.innerHeight,
        device_pixel_ratio: window.devicePixelRatio || 1
      },
      document: {
        client_width: root.clientWidth,
        client_height: root.clientHeight,
        scroll_width: root.scrollWidth,
        scroll_height: root.scrollHeight
      },
      elements,
      collector: {
        profile: "visual-measurement-mvp-v1",
        selector,
        candidate_count: candidates.length,
        captured_count: elements.length,
        truncated: elements.length >= maxElements
      }
    };
  };

  return "collectVisualMetrics ready";
})();
