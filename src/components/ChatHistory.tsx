import React, { useEffect, useRef } from 'react';
import { ChatMessage } from '../types/tutor';
import { Layers, Brain } from 'lucide-react';

interface ChatHistoryProps {
  messages: ChatMessage[];
}

export const ChatHistory: React.FC<ChatHistoryProps> = ({ messages }) => {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="chat-container">
      {messages.map((msg) => (
        <div key={msg.id} className={`message-row ${msg.sender}`}>
          <div className="message-bubble">
            {msg.text}

            {msg.reasoningTrace && (
              <div className="reasoning-box">
                <Brain size={11} style={{ display: 'inline', marginRight: 4 }} />
                <strong>Nemotron Reasoning:</strong> {msg.reasoningTrace}
              </div>
            )}

            {msg.actions && msg.actions.length > 0 && (
              <div className="action-preview-badge">
                <Layers size={11} />
                <span>Overlay Action: {msg.actions.length} Drawing Element(s)</span>
              </div>
            )}
          </div>
        </div>
      ))}
      <div ref={endRef} />
    </div>
  );
};
