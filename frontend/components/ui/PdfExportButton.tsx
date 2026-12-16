"use client";

/**
 * Shared "Export PDF" button + options popover.
 *
 * Powers the QuestionBank tab (BCS + Bank PYQ paper cards/headers and filtered
 * question lists) and can be reused for any practice/mock question set: pass
 * either `paperId`, `questionIds`, or inline `questions`.
 *
 * The export itself is rendered server-side as print-ready HTML
 * (see /api/question-bank/export). The client injects the HTML into a hidden
 * iframe, waits for fonts to be ready, and triggers window.print(). No
 * Chromium / Puppeteer / Playwright is involved on either side.
 */

import { useCallback, useState, useRef, useEffect } from "react";
import { DownloadSimple, FilePdf, Spinner, X } from "@phosphor-icons/react";

import { Modal } from "@/components/dashboard/ui/Modal";
import { useToastSafe } from "@/lib/toast-ctx";
import { api } from "@/lib/services/api";

export type PdfLayoutChoice = "single" | "double" | "concise";
export type PdfContentChoice = "questions_only" | "questions_answers" | "questions_answers_explanations";

export type PdfExportQuestions = Array<{
  question?: string;
  options?: string[];
  correctAnswer?: string;
  explanation?: string;
  subject?: string;
  sourceExam?: string;
  year?: number | null;
  questionNumber?: number | null;
}>;

export type PdfExportButtonProps = {
  title: string;
  subtitle?: string;
  ecosystem?: string;
  /** Load a paper's questions server-side (preferred — smallest payload). */
  paperId?: number;
  /** Export specific question ids (e.g. filtered list). */
  questionIds?: number[];
  /** Export inline questions (e.g. practice/mock sets that exist only in browser). */
  questions?: PdfExportQuestions;
  meta?: { year?: number | null; totalQuestions?: number; durationMin?: number | null };
  disabled?: boolean;
  compact?: boolean;
  label?: string;
  dataCy?: string;
};

const LAYOUT_OPTIONS: { value: PdfLayoutChoice; label: string; hint: string }[] = [
  { value: "single", label: "Single Column", hint: "comfortable reading / study" },
  { value: "double", label: "Double Column", hint: "balanced 2-column A4" },
  { value: "concise", label: "Concise Exam Sheet", hint: "100Q ≤ 2 pages · 200Q ≤ 4 pages" },
];

const CONTENT_OPTIONS: { value: PdfContentChoice; label: string; hint: string }[] = [
  { value: "questions_only", label: "Questions Only", hint: "no answers" },
  { value: "questions_answers", label: "Questions + Answer Key Grid", hint: "compact 10-column grid" },
  { value: "questions_answers_explanations", label: "Questions + Answers & Explanations", hint: "full study copy" },
];

function OptionGroup<T extends string>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: { value: T; label: string; hint: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] mb-2">
        {legend}
      </legend>
      <div className="space-y-2">
        {options.map((o) => {
          const active = value === o.value;
          return (
            <label
              key={o.value}
              className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                active
                  ? "border-[var(--accent)] bg-[var(--accent-muted)]"
                  : "border-[var(--border-default)] bg-[var(--surface)] hover:border-[var(--accent)]/50"
              }`}
            >
              <input
                type="radio"
                name={legend}
                value={o.value}
                checked={active}
                onChange={() => onChange(o.value)}
                className="mt-0.5 accent-[var(--accent)]"
              />
              <span className="min-w-0">
                <span className={`block text-sm font-medium ${active ? "text-[var(--accent)]" : "text-[var(--text-primary)]"}`}>
                  {o.label}
                </span>
                <span className="block text-[11px] text-[var(--text-muted)] mt-0.5">{o.hint}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export default function PdfExportButton({
  title,
  subtitle,
  ecosystem,
  paperId,
  questionIds,
  questions,
  meta,
  disabled = false,
  compact = false,
  label = "Export PDF",
  dataCy = "export-pdf-button",
}: PdfExportButtonProps) {
  const toast = useToastSafe();
  const [open, setOpen] = useState(false);
  const [layoutMode, setLayoutMode] = useState<PdfLayoutChoice>("concise");
  const [contentMode, setContentMode] = useState<PdfContentChoice>("questions_only");
  const [exporting, setExporting] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  // Clean up any leftover iframe on unmount
  useEffect(() => {
    return () => {
      if (iframeRef.current) {
        try {
          iframeRef.current.remove();
        } catch {
          // ignore
        }
        iframeRef.current = null;
      }
    };
  }, []);

  const doExport = useCallback(async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const result = await api.exportQuestionSetPdf({
        title,
        subtitle,
        ecosystem,
        layoutMode,
        contentMode,
        ...(paperId ? { paperId } : {}),
        ...(questionIds && questionIds.length > 0 ? { questionIds } : {}),
        ...(questions && questions.length > 0 && !paperId && !questionIds?.length ? { questions } : {}),
        ...(meta ? { meta } : {}),
      });

      const html = result.html;

      // Create a hidden iframe, inject the print HTML, wait for fonts, then print.
      const iframe = document.createElement("iframe");
      iframe.style.position = "fixed";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "0";
      iframe.style.left = "-9999px";
      iframeRef.current = iframe;
      document.body.appendChild(iframe);

      const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!iframeDoc) {
        throw new Error("Unable to create print iframe");
      }

      iframeDoc.open();
      iframeDoc.write(html);
      iframeDoc.close();

      // Browsers derive the default "Save as PDF" filename from the printed
      // document's title. Apply the server-computed, exam-specific name so the
      // saved file is named after the exam/paper actually being exported.
      const pdfName = (result.filename || `${title}.pdf`).replace(/\.pdf$/i, "");
      iframeDoc.title = pdfName;

      // Wait for web fonts (Noto Sans Bengali, Inter) to be ready before printing.
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("Print font load timed out")), 15_000);
        const check = () => {
          try {
            const fonts = (iframeDoc as unknown as { fonts?: { ready: Promise<unknown> } }).fonts;
            if (fonts) {
              fonts.ready.then(() => {
                clearTimeout(timer);
                resolve();
              }, () => {
                clearTimeout(timer);
                resolve(); // fonts.ready may reject in some browsers — print anyway
              });
            } else {
              clearTimeout(timer);
              resolve();
            }
          } catch {
            clearTimeout(timer);
            resolve();
          }
        };
        // Give the document a moment to parse the <style> block
        iframe.contentWindow?.focus();
        check();
      });

      // Trigger print. Some browsers read the parent document's title rather
      // than the iframe's when naming the PDF, so set it temporarily too.
      const previousTitle = document.title;
      document.title = pdfName;
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        document.title = previousTitle;
      }

      toast.success(`PDF প্রিন্ট করুন / "${pdfName}.pdf" নামে সংরক্ষণ করুন।`);
      setOpen(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Print export failed";
      console.error("[PdfExportButton] export failed:", err);
      toast.error(`PDF তৈরি করা যায়নি: ${message}`);
    } finally {
      setExporting(false);
      // Clean up the iframe
      if (iframeRef.current) {
        try {
          iframeRef.current.remove();
        } catch {
          // ignore
        }
        iframeRef.current = null;
      }
    }
  }, [contentMode, ecosystem, exporting, layoutMode, meta, paperId, questionIds, questions, subtitle, title, toast]);

  const trigger = (
    <button
      type="button"
      onClick={() => setOpen(true)}
      disabled={disabled}
      data-cy={dataCy}
      className={`inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] ${
        compact ? "text-[11px] px-3 min-h-11 font-mono" : "text-sm px-4 min-h-11 font-medium"
      }`}
    >
      <FilePdf className="w-4 h-4" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );

  return (
    <>
      {trigger}
      <Modal
        isOpen={open}
        onClose={() => (exporting ? undefined : setOpen(false))}
        title="Export PDF"
        description={`${title}${subtitle ? ` — ${subtitle}` : ""}`}
        size="md"
      >
        <div className="p-5 space-y-5">
          <OptionGroup legend="Layout Mode" options={LAYOUT_OPTIONS} value={layoutMode} onChange={setLayoutMode} />
          <OptionGroup legend="Content Mode" options={CONTENT_OPTIONS} value={contentMode} onChange={setContentMode} />

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={exporting}
              className="min-h-11 px-4 rounded-full text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40"
            >
              <X className="w-4 h-4 inline mr-1" aria-hidden="true" /> বাতিল
            </button>
            <button
              type="button"
              onClick={() => void doExport()}
              disabled={exporting}
              data-cy="confirm-export-pdf"
              className="min-h-11 px-5 rounded-full text-sm font-medium bg-[var(--accent)] text-[var(--text-inverse)] hover:bg-[var(--accent-hover)] disabled:opacity-50 inline-flex items-center gap-2"
            >
              {exporting ? <Spinner className="w-4 h-4 animate-spin" aria-hidden="true" /> : <DownloadSimple className="w-4 h-4" aria-hidden="true" />}
              {exporting ? "তৈরি হচ্ছে…" : "Download PDF"}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
