import React from 'react';
import './App.css';
import Fairground from './components/Fairground';
import { GameProvider } from './contexts/GameContext';
import { DialogueProvider } from './contexts/DialogueContext';
import { SettingsProvider } from './contexts/SettingsContext';

const App: React.FC = () => {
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