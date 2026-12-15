"use client";

import { useEffect, useRef, useState } from "react";
import { ScanLine, X } from "lucide-react";
import { cn } from "@/lib/utils";

type DetectedBarcode = { rawValue?: string };
type BarcodeDetectorInstance = {
  detect: (source: CanvasImageSource) => Promise<DetectedBarcode[]>;
};
type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => BarcodeDetectorInstance;

function detectorCtor(): BarcodeDetectorCtor | null {
  if (typeof window === "undefined") return null;
  const ctor = (window as Window & { BarcodeDetector?: BarcodeDetectorCtor })
    .BarcodeDetector;
  return ctor ?? null;
}

export function BarcodeScanButton({
  onScan,
  className,
  label,
}: {
  onScan: (code: string) => void;
  className?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    if (!open) return;
    const video = videoRef.current;
    let stopped = false;
    let stream: MediaStream | null = null;
    let timer = 0;

    async function start() {
      const Ctor = detectorCtor();
      if (!Ctor || !video) {
        setError(
          "This browser cannot scan with the camera. Focus the search field and use a handheld scanner.",
        );
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
      } catch {
        if (!stopped) setError("Camera permission was blocked.");
        return;
      }
      if (stopped) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      video.srcObject = stream;
      await video.play().catch(() => undefined);

      let detector: BarcodeDetectorInstance;
      try {
        detector = new Ctor({ formats: ["code_128"] });
      } catch {
        detector = new Ctor();
      }

      const tick = async () => {
        if (stopped) return;
        try {
          const found = await detector.detect(video);
          const value = found.find((item) => item.rawValue?.trim())?.rawValue?.trim();
          if (value) {
            onScanRef.current(value);
            setOpen(false);
            return;
          }
        } catch {
          /* frame not ready */
        }
        timer = window.setTimeout(() => void tick(), 220);
      };
      timer = window.setTimeout(() => void tick(), 280);
    }

    setError(null);
    void start();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
      if (video) video.srcObject = null;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label={label ?? "Scan barcode"}
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-full border border-border bg-paper text-ink hover:bg-sand",
          className,
        )}
        onClick={() => setOpen(true)}
      >
        <ScanLine className="size-4" strokeWidth={1.6} />
      </button>
      {open ? (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-ink/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="store-barcode-scan-title"
            className="w-full max-w-md rounded-2xl bg-paper p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="store-barcode-scan-title" className="font-display text-3xl">
                  Scan barcode
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Hold a Code 128 barcode inside the frame.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close scanner"
                className="grid size-9 place-items-center rounded-full text-muted hover:bg-sand hover:text-ink"
                onClick={() => setOpen(false)}
              >
                <X className="size-4" />
              </button>
            </div>
            <video
              ref={videoRef}
              muted
              playsInline
              className="mt-4 aspect-video w-full rounded-xl bg-ink object-cover"
            />
            {error ? (
              <p className="mt-3 text-sm text-olive">{error}</p>
            ) : (
              <p className="mt-3 text-sm text-muted">Looking for a barcode…</p>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
