export type TutorStatus = 
  | 'ready'
  | 'listening'
  | 'thinking'
  | 'drawing'
  | 'explaining'
  | 'error';

export interface ActionCommand {
  type: 'circle' | 'line' | 'rectangle' | 'triangle' | 'text' | 'arrow' | 'highlight' | 'cursor_move' | 'clear';
  x?: number;
  y?: number;
  x2?: number;
  y2?: number;
  x3?: number;
  y3?: number;
  radius?: number;
  width?: number;
  height?: number;
  content?: string;
  color?: string;
  duration?: number;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'tutor';
  text: string;
  timestamp: Date;
  reasoningTrace?: string;
  actions?: ActionCommand[];
}

export interface OpenClawCommandRequest {
  command: string;
  imageBase64?: string;
  context?: {
    screenBounds?: { width: number; height: number };
    activeApp?: string;
  };
}

export interface OpenClawCommandResponse {
  response: string;
  actions?: ActionCommand[];
  reasoning?: string;
  status: 'success' | 'error';
  errorMessage?: string;
}

declare global {
  interface Window {
    electronAPI?: {
      togglePin: () => Promise<boolean>;
      toggleExpand: () => Promise<boolean>;
      minimizeWindow: () => Promise<void>;
      closeWindow: () => Promise<void>;
      getWindowState: () => Promise<{ isPinned: boolean; isExpanded: boolean }>;
      setWindowHeight: (height: number) => Promise<void>;
      sendOverlayAction: (action: ActionCommand) => void;
      clearOverlay: () => void;
      moveSystemMouse: (coords: { x: number; y: number; duration?: number }) => Promise<{ success: boolean }>;
      clickSystemMouse: (coords: { x: number; y: number; button?: string }) => Promise<{ success: boolean }>;
      captureScreen: () => Promise<string | null>;
    };
    overlayAPI?: {
      onDrawAction: (callback: (action: ActionCommand) => void) => () => void;
      onClearCanvas: (callback: () => void) => () => void;
      onMoveTeachingCursor: (callback: (data: { x: number; y: number; pulse?: boolean }) => void) => () => void;
      setClickThrough: (ignore: boolean) => void;
    };
  }
}
