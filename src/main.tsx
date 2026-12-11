import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { ErrorBoundary } from "./os/ErrorBoundary";
import { installCursor } from "./os/cursor";
import "./theme/tokens.css";
import "./theme/os.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

installCursor();
createRoot(root).render(
  <StrictMode>
    <ErrorBoundary
      fallback={() => (
        <div className="crashed" role="alert">
          <h1>Something broke.</h1>
          <p>The whole desktop crashed. Reloading usually fixes it.</p>
          <button type="button" className="bevel primary" onClick={() => window.location.reload()}>
            Reload
          </button>
        </div>
      )}
    >
      <App />
    </ErrorBoundary>
  </StrictMode>
);
