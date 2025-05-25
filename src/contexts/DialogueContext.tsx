import React, { createContext, useContext, useState, ReactNode } from 'react';

export type Dialogue = {
  speaker: string;
  textLines: string[];
  currentLine: number;
  isVisible: boolean;
  onDialogueEnd?: () => void;
};

type DialogueContextType = {
  dialogue: Dialogue;
  showDialogue: (speaker: string, textLines: string[], onDialogueEnd?: () => void) => void;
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
    onDialogueEnd: undefined,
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
    onDialogueEnd: undefined,
  });

  const showDialogue = (speaker: string, textLines: string[], onDialogueEnd?: () => void) => {
    setDialogue({
      speaker,
      textLines,
      currentLine: 0,
      isVisible: true,
      onDialogueEnd,
    });
  };

  const hideDialogue = () => {
    setDialogue((prev) => {
      if (prev.isVisible && prev.onDialogueEnd) {
        prev.onDialogueEnd();
      }
      return {
        ...prev,
        isVisible: false,
        onDialogueEnd: undefined,
      };
    });
  };

  const advanceDialogue = () => {
    setDialogue((prev) => {
      // If we're at the last line, hide the dialogue
      if (prev.currentLine >= prev.textLines.length - 1) {
        if (prev.onDialogueEnd) {
          prev.onDialogueEnd();
        }
        return {
          ...prev,
          isVisible: false,
          onDialogueEnd: undefined,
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