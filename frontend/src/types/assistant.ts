export type AssistantSection = 'resume_career' | 'company_interview';

export interface ChatMessage {
  id?: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string;
}

export interface AssistantChatRequest {
  section: AssistantSection | string;
  message: string;
  history: {
    role: string;
    content: string;
  }[];
}

export interface AssistantChatResponse {
  section: string;
  reply: string;
  is_configured: boolean;
}
