"use client";

import { useEffect } from "react";

import { captureException } from "@/lib/sentry";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

// Last-resort error boundary that wraps the entire app. Renders its own <html>/<body>
// because the root layout may not have mounted. Keep it minimal; no providers, no fonts.
export default function GlobalError({ error, reset }: GlobalErrorProps): JSX.Element {
  useEffect(() => {
    captureException(error);
  }, [error]);

  // The same screen-based formulas as the site's tokens (globals.css may not be loaded here).
  const B = "max(0.92rem, calc(0.8rem + 0.18vw))";
  const U = `calc(${B} / 0.92)`;
  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "Archivo, system-ui, -apple-system, sans-serif",
          fontSize: B,
          lineHeight: 1.5,
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: `calc(2 * ${U})`,
          background: "#ffffff",
          color: "#1b1715",
        }}
      >
        <div style={{ maxWidth: `calc(30 * ${U})`, textAlign: "center" }}>
          <h1
            style={{
              fontFamily: "Besley, Georgia, serif",
              fontSize: "max(1.3rem, calc(1.2rem + 0.5vw))",
              fontWeight: 500,
              margin: 0,
            }}
          >
            Something went wrong
          </h1>
          <p style={{ marginTop: `calc(0.75 * ${U})`, color: "#5d5551" }}>
            The site hit a serious problem. Nothing has been charged. Please try again.
          </p>
          {error.digest ? (
            <p
              style={{
                marginTop: `calc(0.5 * ${U})`,
                fontSize: "max(0.81rem, calc(0.74rem + 0.12vw))",
                color: "#5d5551",
              }}
            >
              Ref: {error.digest}
            </p>
          ) : null}
          <button
            onClick={reset}
            style={{
              marginTop: `calc(1.25 * ${U})`,
              padding: "0.8em 1.35em",
              borderRadius: "0.2rem",
              border: "none",
              font: "inherit",
              fontWeight: 600,
              background: "#7d1a20",
              color: "white",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
