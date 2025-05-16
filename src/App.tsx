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
import { PlayerProvider, usePlayer } from './contexts/PlayerContext';
import { GameStateProvider, useGameState } from './contexts/GameStateContext';
import { booths as boothData, characters as characterData, items as itemData, fortunes as fortuneData, Character } from './data/gameData';
import Fairground from './components/Fairground';
import { GameProvider } from './contexts/GameContext';
import { DialogueProvider } from './contexts/DialogueContext';
import { SettingsProvider } from './contexts/SettingsContext';

const App: React.FC = () => {
  const [activeMiniGame, setActiveMiniGame] = useState<{ boothId: number; type: string } | null>(null);
  const [interactingCharacter, setInteractingCharacter] = useState<Character | null>(null);

  const handleCloseMiniGame = () => {
    setActiveMiniGame(null);
    setInteractingCharacter(null);
  };

  const renderMiniGame = () => {
    if (!activeMiniGame) return null;

    const gameProps = { 
      boothId: activeMiniGame.boothId, 
      onClose: handleCloseMiniGame 
    };

    switch (activeMiniGame.type) {
      case 'slingshot':
        // return <SlingshotGame {...gameProps} />;
        // return <FortuneCookie {...gameProps} character={interactingCharacter} fortunes={fortuneData} />; // Placeholder
        return <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', background: 'white', padding: '20px', borderRadius: '10px' }}>Slingshot game coming soon! <button onClick={handleCloseMiniGame}>Close</button></div>;
      case 'fishing':
        // return <FishingGame {...gameProps} />;
        // return <FortuneCookie {...gameProps} character={interactingCharacter} fortunes={fortuneData} />; // Placeholder
        return <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', background: 'white', padding: '20px', borderRadius: '10px' }}>Fishing game coming soon! <button onClick={handleCloseMiniGame}>Close</button></div>;
      case 'MemoryGame':
        return <MemoryGame {...gameProps} />;
      case 'RythmGame':
        return <RythmGame {...gameProps} />;
      case 'whackABF':
        return <WhackABfGame {...gameProps} />;
      case 'fortune':
        // const fortuneCharacter = interactingCharacter || characterData.mimikyu; // Default to mimikyu if no specific char
        // return <FortuneCookie {...gameProps} character={fortuneCharacter} fortunes={fortuneData} />;
        return <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', background: 'white', padding: '20px', borderRadius: '10px' }}>Fortune game coming soon! <button onClick={handleCloseMiniGame}>Close</button></div>;
      default:
        return null;
    }
  };

  return (
    <SettingsProvider>
      <GameProvider>
        <DialogueProvider>
          <div className="App">
            <header className="App-header">
              <h1>Hailey's Stardew Valley Fair</h1>
            </header>
            <main>
              <Fairground />
            </main>
            <footer>
              <p>Made with ❤️ for you!</p>
            </footer>
          </div>
        </DialogueProvider>
      </GameProvider>
    </SettingsProvider>
  );
};

export default App; 