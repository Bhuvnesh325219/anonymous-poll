export type SurveyStatus = 'DRAFT' | 'LIVE' | 'CLOSED';
export type AuthMode = 'ANON' | 'AUTH';
export type QuestionType = 'OPEN' | 'SINGLE' | 'MULTI' | 'RATING';

export interface OptionDto {
  id: number;
  text: string;
  position: number;
}

export interface QuestionDto {
  id: number;
  type: QuestionType;
  text: string;
  position: number;
  showResults: boolean;
  minRating: number | null;
  maxRating: number | null;
  options: OptionDto[];
}

export interface Survey {
  id: number;
  ownerId: number;
  title: string;
  description: string | null;
  status: SurveyStatus;
  authMode: AuthMode;
  shareSlug: string | null;
  activeQuestionId: number | null;
  resultsVisibleDefault: boolean;
  createdAt: string;
  updatedAt: string;
  questions: QuestionDto[];
}

export interface SurveySummary {
  id: number;
  title: string;
  status: SurveyStatus;
  authMode: AuthMode;
  shareSlug: string | null;
  questionCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSurveyRequest {
  title: string;
  description?: string;
  authMode?: AuthMode;
  resultsVisibleDefault?: boolean;
}

export type UpdateSurveyRequest = CreateSurveyRequest;

export interface CreateQuestionRequest {
  type: QuestionType;
  text: string;
  showResults?: boolean;
  minRating?: number;
  maxRating?: number;
  options?: string[];
}

export type UpdateQuestionRequest = CreateQuestionRequest;
