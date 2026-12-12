import { ReactNode, useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { Upload } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { MoreTools } from "@/components/more-tools";
import { AdsterraLeaderboard, AdsterraNative } from "@/components/adsterra";
import { updatePageSEO, injectPageSchema, SEOConfig } from "@/lib/seo";
import { trackEvent, trackFilesAdded, trackDownloadZip, trackDownloadFile, trackToolError } from "@/lib/analytics";

export type ToolFaq = { q: string; a: string };

/**
 * Shared shell for tool pages: SEO + schema, breadcrumb, H1, the tool
 * above the fold, then content sections, FAQ, ad slots (same placement
 * as the existing tool pages — leaderboard + native, no popunder) and
 * the More Tools internal-link block.
 */
export function ToolPageLayout(props: {
  seo: SEOConfig;
  schemaId: string;
  appName: string;
  h1: string;
  intro: ReactNode;
  tool: ReactNode;
  children: ReactNode;
  faqs: ToolFaq[];
}) {
  const { seo, schemaId, appName, h1, intro, tool, children, faqs } = props;
  useEffect(() => {
    updatePageSEO(seo);
    const url = `https://freegeotagger.com${seo.canonical}`;
    injectPageSchema(`${schemaId}-app`, {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: appName,
      applicationCategory: "PhotographyApplication",
      operatingSystem: "Web Browser",
      browserRequirements: "Chrome, Firefox, Safari, Edge",
      url,
      description: seo.description,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD", availability: "https://schema.org/InStock" },
    });
    injectPageSchema(`${schemaId}-faq`, {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    });
    injectPageSchema(`${schemaId}-breadcrumb`, {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://freegeotagger.com/" },
        { "@type": "ListItem", position: 2, name: appName, item: url },
      ],
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main id="main-content" tabIndex={-1} className="outline-none flex-1">
        <nav aria-label="Breadcrumb" className="container mx-auto px-4 max-w-6xl pt-6 pb-2">
          <ol className="flex items-center gap-2 text-xs text-muted-foreground">
            <li><Link href="/" className="hover:text-foreground transition-colors">Home</Link></li>
            <li aria-hidden="true">/</li>
            <li className="text-foreground" aria-current="page">{appName}</li>
          </ol>
        </nav>
        <section className="container mx-auto px-4 max-w-6xl pt-4 pb-8">
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight">{h1}</h1>
          <p className="mt-4 text-base md:text-lg text-muted-foreground max-w-3xl">{intro}</p>
          <div className="mt-8">{tool}</div>
        </section>
        <MoreTools currentPath={seo.canonical} />
        <div className="container mx-auto px-4 max-w-6xl">
          <AdsterraLeaderboard />
        </div>
        <section className="container mx-auto px-4 max-w-4xl py-12 border-t border-border">
          <article className="prose prose-neutral dark:prose-invert max-w-none prose-headings:font-display prose-a:text-primary">
            {children}
            <h2>Frequently asked questions</h2>
            {faqs.map((f) => (
              <div key={f.q}>
                <h3>{f.q}</h3>
                <p>{f.a}</p>
              </div>
            ))}
          </article>
          <div className="mt-10">
            <AdsterraNative />
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

export function FileDrop(props: {
  accept: string;
  multiple?: boolean;
  label: string;
  hint: string;
  onFiles: (files: File[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const handle = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    props.onFiles(Array.from(list));
  };
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={props.label}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); inputRef.current?.click(); } }}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); handle(e.dataTransfer.files); }}
      className={`rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        dragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
      }`}
    >
      <Upload className="w-8 h-8 mx-auto mb-3 text-primary" aria-hidden="true" />
      <p className="font-semibold">{props.label}</p>
      <p className="text-sm text-muted-foreground mt-1">{props.hint}</p>
      <input
        ref={inputRef}
        type="file"
        accept={props.accept}
        multiple={props.multiple}
        className="hidden"
        onChange={(e) => { handle(e.target.files); e.target.value = ""; }}
      />
    </div>
  );
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export interface ProcessedFile {
  name: string;
  blob: Blob;
  detail: string;
  verified?: boolean;
}

export interface FileError {
  name: string;
  error: string;
}

/**
 * Generic batch tool: drop files, process each locally, list results with
 * per-file download, ZIP for batches. Aggregated GA4 events only —
 * file names and contents are never sent.
 */
export function BatchTool(props: {
  toolId: string;
  accept: string;
  dropLabel: string;
  dropHint: string;
  processLabel: string;
  process: (file: File) => Promise<ProcessedFile>;
  extraControls?: ReactNode;
  /** Re-run processing when this changes (e.g. options). */
  processKey?: string;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [results, setResults] = useState<ProcessedFile[]>([]);
  const [errors, setErrors] = useState<FileError[]>([]);
  const [busy, setBusy] = useState(false);

  const onFiles = (picked: File[]) => {
    trackFilesAdded(props.toolId, picked);
    setFiles(picked);
    setResults([]);
    setErrors([]);
  };

  const run = async () => {
    setBusy(true);
    const ok: ProcessedFile[] = [];
    const bad: FileError[] = [];
    for (const file of files) {
      try {
        ok.push(await props.process(file));
      } catch (err) {
        bad.push({ name: file.name, error: err instanceof Error ? err.message : String(err) });
      }
    }
    setResults(ok);
    setErrors(bad);
    setBusy(false);
    trackEvent("tool_complete", {
      tool: props.toolId,
      file_count: files.length,
      success_count: ok.length,
      fail_count: bad.length,
    });
    if (bad.length > 0) trackToolError(props.toolId, "process_failed", bad.length);
  };

  const downloadZip = async () => {
    const { default: JSZip } = await import("jszip");
    const zip = new JSZip();
    for (const r of results) zip.file(r.name, r.blob);
    const blob = await zip.generateAsync({ type: "blob" });
    downloadBlob(blob, `${props.toolId}.zip`);
    trackDownloadZip(props.toolId, results.length);
  };

  return (
    <div className="space-y-4">
      <FileDrop
        accept={props.accept}
        multiple
        label={props.dropLabel}
        hint={props.dropHint}
        onFiles={onFiles}
      />
      {props.extraControls}
      {files.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={run}
            disabled={busy}
            className="rounded-lg bg-primary text-primary-foreground px-5 py-2.5 font-semibold disabled:opacity-50"
          >
            {busy ? "Processing…" : `${props.processLabel} (${files.length} file${files.length === 1 ? "" : "s"})`}
          </button>
          <span className="text-sm text-muted-foreground">
            {files.length} file{files.length === 1 ? "" : "s"} selected — processed in your browser, never uploaded.
          </span>
        </div>
      )}
      {errors.map((e) => (
        <p key={e.name} className="text-sm text-destructive">
          {e.name}: {e.error}
        </p>
      ))}
      {results.length > 0 && (
        <div className="space-y-2">
          {results.map((r) => (
            <div key={r.name} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3">
              <div className="min-w-0">
                <p className="font-medium text-sm truncate">{r.name}</p>
                <p className="text-xs text-muted-foreground">
                  {r.detail}
                  {r.verified !== undefined && (r.verified ? " · Verified clean by read-back." : " · Read-back still found metadata — check before sharing.")}
                </p>
              </div>
              <button
                onClick={() => { downloadBlob(r.blob, r.name); trackDownloadFile(props.toolId, r.name.split(".").pop() ?? "file"); }}
                className="rounded-lg border border-border px-4 py-2 text-sm font-semibold hover:border-primary/50"
              >
                Download
              </button>
            </div>
          ))}
          {results.length > 1 && (
            <button
              onClick={downloadZip}
              className="rounded-lg bg-primary text-primary-foreground px-5 py-2.5 font-semibold"
            >
              Download all as ZIP
            </button>
          )}
        </div>
      )}
    </div>
  );
}
