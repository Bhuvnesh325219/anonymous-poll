import { QuestionType, SurveyStatus } from './survey.model';

export interface OptionView {
  id: number;
  text: string;
  position: number;
}

export interface ActiveQuestionView {
  id: number;
  type: QuestionType;
  text: string;
  showResults: boolean;
  minRating: number | null;
  maxRating: number | null;
  options: OptionView[];
}

export interface SurveyPublicView {
  slug: string;
  title: string;
  description: string | null;
  status: SurveyStatus;
  resultsVisibleDefault: boolean;
  activeQuestion: ActiveQuestionView | null;
}

export interface VoteRequest {
  participantToken: string;
  optionIds?: number[];
  text?: string;
  rating?: number;
}

export interface OptionCount {
  optionId: number;
  text: string;
  count: number;
  percentage: number;
}

export interface WordCount {
  word: string;
  count: number;
}

export interface QuestionResultsView {
  questionId: number;
  type: QuestionType;
  totalResponders: number;
  options: OptionCount[] | null;
  average: number | null;
  ratingCount: number | null;
  words: WordCount[] | null;
}

export interface VoteAck {
  status: string;
  results: QuestionResultsView | null;
}
