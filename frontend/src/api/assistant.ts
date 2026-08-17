import apiClient from './client';
import type { AIConversation, AIChatMessage } from '@/types';

export const assistantApi = {
  createConversation: async (title: string): Promise<AIConversation> => {
    const res = await apiClient.post('/assistant/conversations', { title });
    return res.data;
  },

  listConversations: async (): Promise<AIConversation[]> => {
    const res = await apiClient.get('/assistant/conversations');
    return res.data;
  },

  sendMessage: async (conversationId: string, message: string, language: string = 'en'): Promise<AIChatMessage> => {
    const res = await apiClient.post(`/assistant/conversations/${conversationId}/messages`, { message, language });
    return res.data;
  },

  getMessages: async (conversationId: string): Promise<AIChatMessage[]> => {
    const res = await apiClient.get(`/assistant/conversations/${conversationId}/messages`);
    return res.data;
  },
};
