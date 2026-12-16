export type PdfLayoutMode = "single" | "double" | "concise";
export type PdfContentMode = "questions_only" | "questions_answers" | "questions_answers_explanations";

export type QuestionSetPdfQuestion = {
  number: number;
  question: string;
  options: string[]; // plain option texts (A-D)
  correctAnswer: string;
  explanation: string;
  subject?: string;
  sourceExam?: string;
  year?: number | null;
};

export type QuestionSetPdfDocument = {
  title: string;
  subtitle?: string;
  ecosystem?: string; // "BCS" | "BANGLADESH_BANK" | etc
  questions: QuestionSetPdfQuestion[];
  layoutMode: PdfLayoutMode;
  contentMode: PdfContentMode;
  /** Optional metadata line */
  meta?: {
    year?: number | null;
    totalQuestions?: number;
    durationMin?: number | null;
  };
};

export type QuestionSetPdfResult = {
  buffer: Buffer;
  byteSize: number;
  questionCount: number;
  filename: string;
};
