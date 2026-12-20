export interface AgentMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  links?: Array<{ label: string; href: string }>;
  suggestions?: string[];
  timestamp: number;
  contextBuildId?: string;
}
