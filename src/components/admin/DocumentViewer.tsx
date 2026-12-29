"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { apiGetBlob } from "@/lib/api";
import { errorMessage } from "@/lib/vrc";

export interface DocRef {
  field: string;
  label: string;
  /** API path, e.g. /api/licenses/4/document/front_image/ */
  path: string;
}

type Loaded =
  | { state: "loading" }
  | { state: "error"; message: string; missing: boolean }
  | { state: "ready"; url: string; type: string };

/**
 * One private document, large, with zoom and rotate. Fetching it is what the server counts as
 * "opened", so the document is only requested when it is shown. Calls `onOpened` once it displays.
 */
export function DocumentViewer({
  doc,
  onOpened,
}: {
  doc: DocRef;
  onOpened: (field: string, missing: boolean) => void;
}): JSX.Element {
  const [loaded, setLoaded] = useState<Loaded>({ state: "loading" });
  const [zoom, setZoom] = useState(1);
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    let live = true;
    let url: string | null = null;
    setLoaded({ state: "loading" });
    setZoom(1);
    setTurn(0);
    apiGetBlob(doc.path)
      .then(({ blob }) => {
        if (!live) return;
        url = URL.createObjectURL(blob);
        setLoaded({ state: "ready", url, type: blob.type });
        onOpened(doc.field, false);
      })
      .catch((err: { status?: number }) => {
        if (!live) return;
        const missing = err?.status === 404;
        setLoaded({
          state: "error",
          missing,
          message: missing
            ? "No file was uploaded."
            : errorMessage(err, "Could not open the file."),
        });
        if (missing) onOpened(doc.field, true);
      });
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
    // onOpened is stable per review; the document path decides what is loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.path]);

  if (loaded.state === "loading")
    return (
      <p role="status" className="text-textMuted py-fl-l text-center">
        Opening {doc.label}…
      </p>
    );
  if (loaded.state === "error")
    return (
      <p role="alert" className="text-textMuted py-fl-l text-center">
        {loaded.message}
      </p>
    );
  const isImage = loaded.type.startsWith("image/");
  return (
    <div className="space-y-2" data-testid="document-viewer">
      {isImage ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label={`${doc.label} controls`}>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setZoom((z) => Math.min(4, z + 0.5))}
          >
            Zoom in
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setZoom((z) => Math.max(0.5, z - 0.5))}
          >
            Zoom out
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setTurn((t) => (t + 90) % 360)}>
            Rotate
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setZoom(1);
              setTurn(0);
            }}
          >
            Reset
          </Button>
        </div>
      ) : null}
      <div className="border-border bg-muted h-[clamp(14rem,62dvh,60rem)] overflow-auto border">
        {isImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={loaded.url}
            alt={doc.label}
            className="m-auto block max-w-none"
            style={{
              width: `${zoom * 100}%`,
              transform: `rotate(${turn}deg)`,
              transformOrigin: "center",
            }}
          />
        ) : (
          <iframe src={loaded.url} title={doc.label} className="h-full w-full" />
        )}
      </div>
    </div>
  );
}
