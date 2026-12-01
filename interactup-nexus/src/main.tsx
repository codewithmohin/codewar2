import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { MotionConfig } from "motion/react";
import App from "./App";
import "./styles/globals.css";

const tree = (
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </StrictMode>
);

const rootEl = document.getElementById("root")!;

// The build prerenders the page into index.html (SSG). Hydrate that markup so
// primary text and links exist in the initial HTML; fall back to client render
// in dev, where no prerendered markup exists.
if (rootEl.innerHTML.trim().length > 0) {
  hydrateRoot(rootEl, tree);
} else {
  createRoot(rootEl).render(tree);
}
