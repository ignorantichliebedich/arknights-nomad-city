export const CHAT_LIMIT = 120;
export const CHAT_HISTORY = 40;
export type ChatLine = {
  id: string;
  playerId: string;
  name: string;
  text: string;
  at: number;
};
