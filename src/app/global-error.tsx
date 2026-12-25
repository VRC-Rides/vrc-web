"use client";

import { useEffect } from "react";

import { captureException } from "@/lib/sentry";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

// Last-resort error boundary that wraps the entire app. Renders its own <html>/<body>
// because the root layout may not have mounted. Keep it minimal — no providers, no fonts.
export default function GlobalError({ error, reset }: GlobalErrorProps): JSX.Element {
  useEffect(() => {
    captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "Archivo, system-ui, -apple-system, sans-serif",
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "2rem",
          background: "#ffffff",
          color: "#16181d",
        }}
      >
        <div style={{ maxWidth: 480, textAlign: "center" }}>
          <h1
            style={{
              fontSize: "clamp(1.75rem, 1.5rem + 1vw, 2.25rem)",
              fontWeight: 600,
              margin: 0,
            }}
          >
            Something went wrong
          </h1>
          <p style={{ marginTop: 12, color: "#454a55", fontSize: "1.0625rem" }}>
            The site hit a serious problem. Nothing has been charged. Please try again.
          </p>
          {error.digest ? (
            <p style={{ marginTop: 8, fontSize: "0.875rem", color: "#454a55" }}>
              Ref: {error.digest}
            </p>
          ) : null}
          <button
            onClick={reset}
            style={{
              marginTop: 20,
              padding: "0.75rem 1.5rem",
              borderRadius: 10,
              border: "none",
              fontSize: "1rem",
              fontWeight: 600,
              background: "#6f1d27",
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
