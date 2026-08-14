import React from 'react';
import { Lightbulb, Compass, Circle, FunctionSquare } from 'lucide-react';

interface QuickPromptsProps {
  onSelectPrompt: (promptText: string) => void;
}

export const QuickPrompts: React.FC<QuickPromptsProps> = ({ onSelectPrompt }) => {
  const prompts = [
    { text: 'Explain the derivative', icon: <FunctionSquare size={12} /> },
    { text: 'Teach me limits', icon: <Compass size={12} /> },
    { text: 'Explain area of a circle', icon: <Circle size={12} /> },
    { text: 'Show how this formula works', icon: <Lightbulb size={12} /> },
  ];

  return (
    <div className="quick-prompts-bar">
      {prompts.map((p, idx) => (
        <button
          key={idx}
          className="prompt-chip"
          onClick={() => onSelectPrompt(p.text)}
        >
          {p.icon}
          <span>{p.text}</span>
        </button>
      ))}
    </div>
  );
};
