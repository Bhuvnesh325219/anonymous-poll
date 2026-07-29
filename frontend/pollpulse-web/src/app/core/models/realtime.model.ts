export type RealtimeType =
  | 'QUESTION_CHANGED'
  | 'RESULTS_UPDATE'
  | 'SURVEY_CLOSED'
  | 'PRESENCE'
  | 'CHAT_MESSAGE';

/** Envelope pushed on a topic (survey or room). payload shape depends on type. */
export interface RealtimeMessage {
  type: RealtimeType;
  topic: string;
  payload: unknown;
}
