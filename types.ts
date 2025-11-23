
export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  connectedServices: {
    gmail: boolean;
    calendar: boolean;
    drive: boolean;
    zoom: boolean;
  };
}

export interface Task {
  id: string;
  title: string;
  status: 'Not Started' | 'In Progress' | 'Done';
  dueDate: string; // ISO Date string
  priority: 'Low' | 'Medium' | 'High';
}

export interface Meeting {
  id: string;
  title: string;
  startTime: string; // ISO Date string
  endTime: string;
  attendees: string[];
  summary?: string;
  status: 'upcoming' | 'completed';
  platform?: 'google_meet' | 'zoom';
}

export interface Goal {
  id: string;
  title: string;
  progress: number; // 0-100
  targetDate: string;
  risks: string[];
  suggestions: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  isThinking?: boolean;
  attachment?: string; // Base64 string
}

export interface ChatSession {
  id: string;
  title: string;
  timestamp: number;
  messages: ChatMessage[];
}

export enum Page {
  HOME = 'home',
  HEALTH = 'health',
  PROGRESS = 'progress',
  MEETINGS = 'meetings',
  AGENTS = 'agents',
  SETTINGS = 'settings',
  ONBOARDING = 'onboarding',
  LOGIN = 'login'
}
