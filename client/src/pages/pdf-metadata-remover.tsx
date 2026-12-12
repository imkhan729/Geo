import { Link } from "wouter";
import { ToolPageLayout, BatchTool } from "@/components/tool-page";
import { SEO_CONFIG } from "@/lib/seo";
import { stripPdfMetadata } from "@/lib/new-tools-utils";

const FAQS = [
  { q: "How do I remove metadata from a PDF?", a: "Drop the PDF into the tool above and click Remove PDF metadata. The title, author, subject, keywords, creator, producer, dates, XMP stream and document ID are blanked in your browser, and you download the cleaned copy. Nothing is uploaded." },
  { q: "What PDF metadata is removed?", a: "The document information dictionary (Title, Author, Subject, Keywords, Creator, Producer, CreationDate, ModDate), the XMP metadata stream, and the trailer document ID. A read-back scan verifies the values are empty." },
  { q: "Does this redact or hide the document content?", a: "No — and that distinction matters. This tool removes metadata only. The text, images, annotations, attachments and form fields are untouched. If sensitive information is in the content itself, you need redaction software, not a metadata remover." },
  { q: "Will the cleaned PDF still open normally?", a: "Yes. Values are blanked in place at the same byte length, so the cross-reference table stays valid and the file size is unchanged. Readers simply show empty document properties." },
  { q: "Why won't it process my PDF?", a: "Encrypted or password-protected PDFs are rejected, because blanking bytes inside an encrypted file would corrupt it. Remove the password in your PDF reader first, then clean the copy." },
  { q: "Are my PDFs uploaded?", a: "No. Processing happens in your browser and files are never uploaded to a server. The site uses Google Analytics and Adsterra advertising, which may set cookies." },
];

export default function PdfMetadataRemover() {
  return (
    <ToolPageLayout
      seo={SEO_CONFIG.pdfMetadataRemover}
      schemaId="pdf-metadata-remover"
      appName="PDF Metadata Remover"
      h1="PDF Metadata Remover"
      intro={<>Remove PDF metadata in your browser — title, author, dates, XMP and document ID — without touching the content and without uploading the file. Free, no account, batch supported.</>}
      faqs={FAQS}
      tool={
        <BatchTool
          toolId="pdf_metadata_remover"
          accept=".pdf,application/pdf"
          dropLabel="Drop PDF files here, or click to choose"
          dropHint="Unencrypted PDFs. Metadata blanked in place — same file size, content untouched."
          processLabel="Remove PDF metadata"
          process={async (file) => {
            const bytes = new Uint8Array(await file.arrayBuffer());
            const result = stripPdfMetadata(bytes);
            const base = file.name.replace(/\.[^.]+$/, "");
            return {
              name: `${base}-no-metadata.pdf`,
              blob: new Blob([result.bytes.buffer.slice(result.bytes.byteOffset, result.bytes.byteOffset + result.bytes.byteLength) as ArrayBuffer], { type: "application/pdf" }),
              detail: result.removed.length > 0
                ? `Blanked: ${result.removed.join(", ")}`
                : "No metadata values found — file already clean",
              verified: result.verifiedClean,
            };
          }}
        />
      }
    >
      <h2>What your PDFs reveal</h2>
      <p>Every PDF carries a document information dictionary: title, author name (often your full name or Windows username), the software that created it, and creation and modification timestamps. Many also carry an XMP metadata stream with editing history and a document ID that can link copies together. For CVs, invoices, contracts and reports shared outside your organisation, that is information you probably did not mean to send.</p>

      <h2>How it works</h2>
      <p>Values are blanked in place at exactly the same byte length, so the PDF's internal cross-reference offsets stay valid and the file opens normally with empty document properties. The output is the same size as the input — expected, not a failure. Afterwards a read-back scan confirms the info fields and XMP stream are empty. Encrypted PDFs are rejected rather than corrupted.</p>

      <h2>What this does not do</h2>
      <ul>
        <li><strong>It does not redact content.</strong> Text under a black box, hidden layers, annotations, attachments and form data remain. Metadata removal is not redaction.</li>
        <li>It does not rename the file — a filename can reveal as much as a title field.</li>
        <li>It does not remove metadata from images embedded inside the PDF. Clean those first with the <Link href="/metadata-remover">metadata remover</Link> if that matters.</li>
      </ul>
      <p>For photos and videos, see the <Link href="/exif-remover">EXIF remover</Link> and <Link href="/remove-metadata-from-video">video metadata remover</Link>.</p>
    </ToolPageLayout>
  );
}
