import { code128SvgMarkup } from "./code128";

export type BarcodeLabel = {
  title: string;
  subtitle?: string;
  sku?: string;
  value: string;
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** Open the browser print dialog with one shelf label per barcode. */
export function printBarcodeLabels(labels: BarcodeLabel[]): void {
  const printable = labels.filter((label) => label.value.trim());
  if (!printable.length || typeof document === "undefined") return;

  const body = printable
    .map((label) => {
      const value = label.value.trim();
      return `<section class="label">
        <p class="name">${escapeHtml(label.title)}</p>
        ${label.subtitle ? `<p class="meta">${escapeHtml(label.subtitle)}</p>` : ""}
        ${label.sku ? `<p class="meta">SKU ${escapeHtml(label.sku)}</p>` : ""}
        ${code128SvgMarkup(value)}
        <p class="code">${escapeHtml(value)}</p>
      </section>`;
    })
    .join("");

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Barcode labels</title>
    <style>
      @page { size: 62mm 40mm; margin: 4mm; }
      * { box-sizing: border-box; }
      body { margin: 0; color: #111; font-family: Arial, sans-serif; }
      .label { page-break-after: always; text-align: center; }
      .label:last-child { page-break-after: auto; }
      .name { margin: 0; font-size: 12px; font-weight: 700; }
      .meta { margin: 1mm 0 0; font-size: 10px; }
      svg { display: block; width: 54mm; height: auto; margin: 2mm auto 0; }
      .code { margin: 1mm 0 0; font-family: ui-monospace, Consolas, monospace; font-size: 11px; letter-spacing: 0.08em; }
    </style></head><body>${body}</body></html>`;

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText =
    "position:fixed;width:0;height:0;border:0;right:0;bottom:0;";
  document.body.appendChild(iframe);
  const frame = iframe.contentWindow;
  const doc = frame?.document;
  if (!doc || !frame) {
    iframe.remove();
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();
  window.setTimeout(() => {
    frame.focus();
    frame.print();
    window.setTimeout(() => iframe.remove(), 1000);
  }, 150);
}
