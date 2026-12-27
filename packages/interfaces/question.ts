import type { StudySetAnswerMode } from "@quenti/prisma/client";

import type { FacingTerm, StudiableTerm } from "./studiable-term";

export type QuestionType = "choice" | "write" | "flashcard";

export interface Question {
  answerMode: StudySetAnswerMode;
  term: StudiableTerm;
  type: QuestionType;
  choices: FacingTerm[];
}
