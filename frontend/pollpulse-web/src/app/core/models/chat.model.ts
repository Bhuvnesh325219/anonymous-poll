export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  sentAt: number; // epoch millis
}

export interface SendChatRequest {
  participantToken: string;
  sender: string;
  text: string;
}
