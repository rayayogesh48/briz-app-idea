import { useReducer, type Dispatch } from 'react';

import type { ChatMessage } from '../types/messages';
import { chatReducer, type ChatEvent } from '../utils/chatReducer';

export interface ChatMessagesState {
  messages: ChatMessage[];
  dispatch: Dispatch<ChatEvent>;
}

/** Local conversation state backed by `chatReducer`. Handy for demos, drafts and optimistic UI. */
export function useChatMessages(initialMessages: readonly ChatMessage[]): ChatMessagesState {
  const [messages, dispatch] = useReducer(chatReducer, initialMessages, (initial) => [...initial]);
  return { messages, dispatch };
}
