import React, { useState, KeyboardEvent } from 'react';
import { Send, Mic } from 'lucide-react';

interface PromptInputProps {
  onSendMessage: (text: string) => void;
  disabled?: boolean;
}

export const PromptInput: React.FC<PromptInputProps> = ({ onSendMessage, disabled }) => {
  const [text, setText] = useState('');
  const [isMicActive, setIsMicActive] = useState(false);

  const handleSend = () => {
    if (text.trim() && !disabled) {
      onSendMessage(text.trim());
      setText('');
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const toggleMicPlaceholder = () => {
    setIsMicActive(!isMicActive);
  };

  return (
    <div className="input-area">
      <div className="input-wrapper">
        <textarea
          className="prompt-textarea"
          placeholder="Ask AI Tutor a question..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          rows={1}
        />

        <div className="input-actions">
          <button 
            className={`icon-btn mic-btn ${isMicActive ? 'active' : ''}`}
            onClick={toggleMicPlaceholder}
            title="Microphone (Voice Input Placeholder)"
          >
            <Mic size={15} />
          </button>

          <button 
            className="send-btn"
            onClick={handleSend}
            disabled={!text.trim() || disabled}
            title="Send to OpenClaw AI Tutor"
          >
            <Send size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};
