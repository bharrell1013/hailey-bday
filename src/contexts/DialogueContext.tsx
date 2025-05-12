import React, { createContext, useContext, useState, ReactNode } from 'react';

export type Dialogue = {
  speaker: string;
  textLines: string[];
  currentLine: number;
  isVisible: boolean;
};

type DialogueContextType = {
  dialogue: Dialogue;
  showDialogue: (speaker: string, textLines: string[]) => void;
  hideDialogue: () => void;
  advanceDialogue: () => void;
};

// Create the context with default values
const DialogueContext = createContext<DialogueContextType>({
  dialogue: {
    speaker: '',
    textLines: [],
    currentLine: 0,
    isVisible: false,
  },
  showDialogue: () => {},
  hideDialogue: () => {},
  advanceDialogue: () => {},
});

// Provider component
export const DialogueProvider = ({ children }: { children: ReactNode }) => {
  const [dialogue, setDialogue] = useState<Dialogue>({
    speaker: '',
    textLines: [],
    currentLine: 0,
    isVisible: false,
  });

  const showDialogue = (speaker: string, textLines: string[]) => {
    setDialogue({
      speaker,
      textLines,
      currentLine: 0,
      isVisible: true,
    });
  };

  const hideDialogue = () => {
    setDialogue((prev) => ({
      ...prev,
      isVisible: false,
    }));
  };

  const advanceDialogue = () => {
    setDialogue((prev) => {
      // If we're at the last line, hide the dialogue
      if (prev.currentLine >= prev.textLines.length - 1) {
        return {
          ...prev,
          isVisible: false,
        };
      }
      
      // Otherwise, advance to the next line
      return {
        ...prev,
        currentLine: prev.currentLine + 1,
      };
    });
  };

  return (
    <DialogueContext.Provider
      value={{
        dialogue,
        showDialogue,
        hideDialogue,
        advanceDialogue,
      }}
    >
      {children}
    </DialogueContext.Provider>
  );
};

// Custom hook for easier context use
export const useDialogue = () => useContext(DialogueContext); 