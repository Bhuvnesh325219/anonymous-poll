const KEY = 'pollpulse_participant_token';

/** Stable anonymous identity for one browser, used for one-vote-per-question dedup. */
export function getParticipantToken(): string {
  let token = localStorage.getItem(KEY);
  if (!token) {
    token = crypto.randomUUID();
    localStorage.setItem(KEY, token);
  }
  return token;
}
