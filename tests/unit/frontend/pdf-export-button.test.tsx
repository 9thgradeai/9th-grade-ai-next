"use client";

import { beforeEach, describe, expect, it, vi } from "vitest";
import { configure, fireEvent, render, screen, waitFor } from "@testing-library/react";

import PdfExportButton from "@/components/ui/PdfExportButton";
import { api } from "@/lib/services/api";

configure({ testIdAttribute: "data-cy" });

vi.mock("@/lib/services/api", () => ({
  api: { exportQuestionSetPdf: vi.fn() },
}));

const toastError = vi.fn();
const toastSuccess = vi.fn();
vi.mock("@/lib/toast-ctx", () => ({
  useToastSafe: () => ({ success: toastSuccess, error: toastError }),
}));

const exportPdfMock = api.exportQuestionSetPdf as ReturnType<typeof vi.fn>;

const EXAM_FILENAME = "BCS_50th_BCS_Preliminary_2026_Concise.pdf";
const EXPORT_RESULT = {
  html: "<!DOCTYPE html><html><head><title>BCS_50th_BCS_Preliminary_2026_Concise</title></head><body><p>Question</p></body></html>",
  filename: EXAM_FILENAME,
  title: "50th BCS Preliminary",
  subtitle: "BCS · PYQ",
  layout: "concise",
  contentMode: "questions_only",
  questions: [],
};

describe("PdfExportButton", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    exportPdfMock.mockResolvedValue(EXPORT_RESULT);
  });

  it("opens the export modal and exposes all layout/content options", async () => {
    render(
      <PdfExportButton
        title="50th BCS Preliminary"
        subtitle="BCS · PYQ"
        ecosystem="BCS"
        paperId={7}
        meta={{ year: 2026, totalQuestions: 100, durationMin: 60 }}
      />,
    );

    fireEvent.click(screen.getByTestId("export-pdf-button"));

    expect(await screen.findByText("Export PDF", { selector: "h2" })).toBeInTheDocument();
    expect(screen.getByText("Single Column")).toBeInTheDocument();
    expect(screen.getByText("Double Column")).toBeInTheDocument();
    expect(screen.getByText("Concise Exam Sheet")).toBeInTheDocument();
    expect(screen.getByText("Questions Only")).toBeInTheDocument();
    expect(screen.getByText("Questions + Answer Key Grid")).toBeInTheDocument();
    expect(screen.getByText("Questions + Answers & Explanations")).toBeInTheDocument();
  });

  it("submits the selected layout/content with the paper id", async () => {
    render(<PdfExportButton title="BB Officer 2024" ecosystem="BANGLADESH_BANK" paperId={42} />);

    fireEvent.click(screen.getByTestId("export-pdf-button"));
    await screen.findByText("Export PDF", { selector: "h2" });

    fireEvent.click(screen.getByLabelText(/Double Column/i));
    fireEvent.click(screen.getByLabelText(/Questions \+ Answer Key Grid/i));
    fireEvent.click(screen.getByTestId("confirm-export-pdf"));

    await waitFor(() => expect(exportPdfMock).toHaveBeenCalledTimes(1));
    expect(exportPdfMock).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "BB Officer 2024",
        ecosystem: "BANGLADESH_BANK",
        paperId: 42,
        layoutMode: "double",
        contentMode: "questions_answers",
      }),
    );
    expect(toastSuccess).toHaveBeenCalled();
  });

  it("sends inline question ids for a filtered question list", async () => {
    render(
      <PdfExportButton
        title="Filtered Questions"
        questionIds={[3, 9, 12]}
        meta={{ totalQuestions: 3 }}
      />,
    );

    fireEvent.click(screen.getByTestId("export-pdf-button"));
    await screen.findByText("Export PDF", { selector: "h2" });
    fireEvent.click(screen.getByTestId("confirm-export-pdf"));

    await waitFor(() => expect(exportPdfMock).toHaveBeenCalledTimes(1));
    expect(exportPdfMock).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Filtered Questions",
        questionIds: [3, 9, 12],
        layoutMode: "concise",
        contentMode: "questions_only",
      }),
    );
  });

  it("uses the exam-specific server filename as the default PDF name", async () => {
    render(
      <PdfExportButton
        title="50th BCS Preliminary"
        subtitle="BCS · PYQ"
        ecosystem="BCS"
        paperId={7}
        meta={{ year: 2026 }}
      />,
    );

    fireEvent.click(screen.getByTestId("export-pdf-button"));
    await screen.findByText("Export PDF", { selector: "h2" });
    fireEvent.click(screen.getByTestId("confirm-export-pdf"));

    await waitFor(() => expect(toastSuccess).toHaveBeenCalled());
    // The saved PDF's name comes from the server-computed, exam-specific filename.
    expect(toastSuccess.mock.calls[0][0]).toContain(EXAM_FILENAME);
  });

  it("shows a toast error when the server export fails", async () => {
    exportPdfMock.mockRejectedValueOnce(new Error("PDF_EXPORT_RENDER_ERROR"));
    render(<PdfExportButton title="Failing Paper" paperId={5} />);

    fireEvent.click(screen.getByTestId("export-pdf-button"));
    await screen.findByText("Export PDF", { selector: "h2" });
    fireEvent.click(screen.getByTestId("confirm-export-pdf"));

    await waitFor(() => expect(toastError).toHaveBeenCalled());
    expect(toastError.mock.calls[0][0]).toContain("PDF_EXPORT_RENDER_ERROR");
  });
});
