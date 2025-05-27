import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import GameMap from './components/GameMap';
import Player from './components/Player';
import Booth from './components/Booth';
import DialogueBox from './components/DialogueBox';
import Inventory from './components/Inventory';
// import FortuneCookie from './components/FortuneCookie'; 
import MemoryGame from './components/MemoryGame';
import RythmGame from './components/RythmGame';
import WhackABfGame from './components/WhackABfGame';
import StrandsGame from './components/MiniGames/StrandsGame/StrandsGame';
import { PlayerProvider, usePlayer } from './contexts/PlayerContext';
import { GameStateProvider, useGameState } from './contexts/GameStateContext';
import { booths as boothData, characters as characterData, items as itemData, fortunes as fortuneData, Character } from './data/gameData';
import Fairground from './components/Fairground';
import { GameProvider, useGame } from './contexts/GameContext';
import { DialogueProvider } from './contexts/DialogueContext';
import { SettingsProvider } from './contexts/SettingsContext';
import * as Tone from 'tone'; // Ensure Tone is imported for StartButton

const AppContent: React.FC = () => {
  const [activeMiniGame, setActiveMiniGame] = useState<{ boothId: string; type: string } | null>(null); // boothId is string in RythmGame
  const [interactingCharacter, setInteractingCharacter] = useState<Character | null>(null);

  const handleCloseMiniGame = () => {
    setActiveMiniGame(null);
    setInteractingCharacter(null);
  };

  // const renderMiniGame = () => { // Entire function commented out
  //   if (!activeMiniGame) return null;
  //   const gameProps = { 
  //     boothId: activeMiniGame.boothId, 
  //     onClose: handleCloseMiniGame 
  //   };
  //   switch (activeMiniGame.type) {
  //     case 'slingshot':
  //       return <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', background: 'white', padding: '20px', borderRadius: '10px' }}>Slingshot game coming soon! <button onClick={handleCloseMiniGame}>Close</button></div>;
  //     case 'fishing':
  //       return <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', background: 'white', padding: '20px', borderRadius: '10px' }}>Fishing game coming soon! <button onClick={handleCloseMiniGame}>Close</button></div>;
  //     case 'MemoryGame':
  //       return <MemoryGame {...gameProps} boothId={String(activeMiniGame.boothId)} />;
  //     case 'RythmGame':
  //       return <RythmGame {...gameProps} />;
  //     case 'whackABF':
  //       return <WhackABfGame {...gameProps} boothId={String(activeMiniGame.boothId)} />;
  //     case 'fortune':
  //       return <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', background: 'white', padding: '20px', borderRadius: '10px' }}>Fortune game coming soon! <button onClick={handleCloseMiniGame}>Close</button></div>;
  //     case 'strands':
  //       return <StrandsGame {...gameProps} />;
  //     default:
  //       return null;
  //   }
  // };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Hailey's Stardew Valley Fair</h1>
      </header>
      <main>
        <Fairground setActiveMiniGame={setActiveMiniGame} setInteractingCharacter={setInteractingCharacter} />
        {/* {renderMiniGame()} */} {/* Call to renderMiniGame commented out */}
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
      console.log("Tone.js audio context started by StartButton click.");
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

  const handleStartApp = async () => {
    setAppStarted(true);
  };

  // App component now wraps the logic with providers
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