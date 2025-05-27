import React, { useState } from 'react';

interface ThemeInputProps {
  onSubmit: (theme: string) => void;
  isLoading: boolean;
}

const ThemeInput: React.FC<ThemeInputProps> = ({ onSubmit, isLoading }) => {
  const [inputValue, setInputValue] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(inputValue);
  };

  return (
    <form onSubmit={handleSubmit} className="theme-input-form">
      <label htmlFor="theme-input">Enter a theme for the word puzzle:</label>
      <input
        id="theme-input"
        type="text"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        placeholder="e.g., Fruits, Animals, Space"
        disabled={isLoading}
      />
      <button type="submit" disabled={isLoading || !inputValue.trim()}>
        {isLoading ? 'Generating...' : 'Start Game'}
      </button>
    </form>
  );
};

export default ThemeInput; 