import React from 'react';

// This is a temporary component just to document how to set up sprites
// You don't need to actually use this component anywhere

// Character sprite sheet image setup:
// 1. Save the character spritesheet you provided as:
//    src/assets/sprites/character-sprite.png

// NPC sprites setup:
// 1. For each NPC, extract a single standing sprite and save as:
//    src/assets/sprites/char1.png
//    src/assets/sprites/char2.png
//    etc.

// NPC portrait setup:
// 1. For each NPC dialog portrait, save the images as:
//    src/assets/portraits/char1.png
//    src/assets/portraits/char2.png
//    etc.

const SpritePrep: React.FC = () => {
  return (
    <div>
      <h2>Sprite Preparation Instructions</h2>
      <p>
        1. Save the character spritesheet to: <code>/src/assets/sprites/character-sprite.png</code>
      </p>
      <p>
        2. Save NPC sprites to: <code>/src/assets/sprites/char1.png</code>, <code>char2.png</code>, etc.
      </p>
      <p>
        3. Save NPC dialog portraits to: <code>/src/assets/portraits/char1.png</code>, <code>char2.png</code>, etc.
      </p>
    </div>
  );
};

export default SpritePrep; 