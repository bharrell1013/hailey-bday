import React, { useState } from 'react';
import './App.css';
import { Character } from './data/gameData';
import Fairground from './components/Fairground';
import { GameProvider, useGame } from './contexts/GameContext';
import { DialogueProvider } from './contexts/DialogueContext';
import { SettingsProvider } from './contexts/SettingsContext';
import * as Tone from 'tone';

const AppContent: React.FC = () => {
  const [activeMiniGame, setActiveMiniGame] = useState<{ boothId: string; type: string } | null>(null);
  const [interactingCharacter, setInteractingCharacter] = useState<Character | null>(null);

  return (
    <div className="App">
      <header className="App-header">
        <h1>Hailey's Stardew Valley Fair</h1>
      </header>
      <main>
        <Fairground setActiveMiniGame={setActiveMiniGame} setInteractingCharacter={setInteractingCharacter} />
      </main>
      <footer>
        <p>Made with ❤️ for you!</p>
      </footer>
    </div>
  );
};

const StartButton: React.FC<{ onStart: () => void }> = ({ onStart }) => {
  const { playBackgroundMusic } = useGame();

  const handleClick = async () => {
    try {
      await Tone.start();
      playBackgroundMusic();
    } catch (error) {
      console.error("Error starting audio on user interaction:", error);
    }
    onStart();
  };

  return (
    <button onClick={handleClick} className="start-button">
      Click to Start
    </button>
  );
};

const App: React.FC = () => {
  const [appStarted, setAppStarted] = useState(false);

  const handleStartApp = () => {
    setAppStarted(true);
  };
  return (
    <SettingsProvider>
      <GameProvider>
        <DialogueProvider>
          {!appStarted ? (
            <div className="start-screen-container">
              <h1>Welcome to Hailey's Stardew Valley Fair!</h1>
              <StartButton onStart={handleStartApp} /> 
            </div>
          ) : (
            <AppContent />
          )}
        </DialogueProvider>
      </GameProvider>
    </SettingsProvider>
  );
};

export default App; 