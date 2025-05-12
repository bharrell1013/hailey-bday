import React from 'react';

/**
 * This is a helper component that explains how to set up sprite/image assets 
 * for the Stardew Valley Fair game. You don't need to include this in your app.
 */
const AssetSetupGuide: React.FC = () => {
  return (
    <div style={{ 
      maxWidth: '800px', 
      margin: '0 auto', 
      padding: '20px',
      fontFamily: 'Arial, sans-serif',
      lineHeight: 1.5
    }}>
      <h1>Sprite and Portrait Setup Guide</h1>
      
      <h2>Directory Structure</h2>
      <p>The app expects images to be placed in these folders:</p>
      <ul>
        <li><code>src/assets/sprites/</code> - For character sprite sheets and individual NPC sprites</li>
        <li><code>src/assets/portraits/</code> - For NPC dialogue portraits</li>
      </ul>
      
      <h2>Avatar Sprite Sheet</h2>
      <p>To use the Stardew Valley-style character sprite sheet:</p>
      <ol>
        <li>Save your character sprite sheet as: <code>src/assets/sprites/character-sprite.png</code></li>
        <li>Open <code>src/components/Avatar.tsx</code></li>
        <li>Uncomment the sprite sheet import at the top of the file</li>
        <li>Uncomment the Spritesheet component at the bottom of the render method</li>
        <li>Remove the placeholder avatar code</li>
      </ol>
      
      <h2>NPC Sprites and Portraits</h2>
      <p>For each NPC defined in <code>src/data/gameData.ts</code>:</p>
      
      <h3>For Bakugo Katsuki:</h3>
      <ol>
        <li>
          Save his character sprite as: <code>src/assets/sprites/char1.png</code>
          <br />
          <small>(This should match the <code>spriteFile</code> value in his character definition)</small>
        </li>
        <li>
          Save his dialogue portrait as: <code>src/assets/portraits/char1.png</code>
          <br />
          <small>(This should match the <code>portraitFile</code> value in his character definition)</small>
        </li>
      </ol>
      
      <h3>Adding New Characters</h3>
      <p>To add a new character:</p>
      <ol>
        <li>Add a new character definition in <code>src/data/gameData.ts</code> following the structure of the Bakugo example</li>
        <li>Save the character's sprite as: <code>src/assets/sprites/[spriteFile]</code></li>
        <li>Save the character's portrait as: <code>src/assets/portraits/[portraitFile]</code></li>
        <li>Update booth characterId references in gameData.ts to use your new character where appropriate</li>
      </ol>
      
      <h3>Enabling Real Images</h3>
      <p>Once you have added the image files:</p>
      <ol>
        <li>Open <code>src/components/NPC.tsx</code></li>
        <li>Modify it to display the actual sprites once they're available</li>
        <li>Open <code>src/components/DialogueBox.tsx</code></li>
        <li>Uncomment the code that loads the portrait image</li>
      </ol>
      
      <p>With these changes, your NPCs and avatar will display the proper character images!</p>
    </div>
  );
};

export default AssetSetupGuide; 