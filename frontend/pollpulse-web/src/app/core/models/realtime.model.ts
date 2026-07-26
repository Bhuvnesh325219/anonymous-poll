export type RealtimeType =
  | 'QUESTION_CHANGED'
  | 'RESULTS_UPDATE'
  | 'SURVEY_CLOSED'
  | 'PRESENCE';

/** Envelope pushed on /topic/surveys/{slug}. payload shape depends on type. */
export interface RealtimeMessage {
  type: RealtimeType;
  slug: string;
  payload: unknown;
}
