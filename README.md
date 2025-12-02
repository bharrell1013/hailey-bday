# Hailey's Stardew Valley Fair

A personalized, interactive Stardew Valley Fair-themed game built with React and TypeScript. Explore a custom fairground, interact with characters, play mini-games, collect items, and discover hidden Junimos!

## 🎮 Features

- **Interactive Fairground**: Navigate through a custom-designed fairground with multiple booths and characters
- **Multiple Mini-Games**:
  - **Memory Lane**: Match pairs of photos in a memory card game
  - **Rhythm Challenge**: Test your timing with a rhythm-based game
  - **Whack a BF**: A fun whack-a-mole style game
  - **Mimikyu's Word Wonders**: Solve themed word puzzles (Strands-style)
  - **Sofie's Cat Defense**: Tower defense game with cats
- **Character Interactions**: Talk with NPCs and unlock dialogue
- **Inventory System**: Collect items and rewards from completing mini-games
- **Junimo Collectibles**: Find hidden Junimos scattered throughout the fairground
- **Objective Tracking**: Complete objectives to unlock special areas
- **Audio**: Background music and sound effects using Tone.js

## 🛠️ Tech Stack

- **React** 18.2.0
- **TypeScript** 4.9.5
- **Tone.js** - Audio synthesis and playback
- **@google/genai** - Optional Gemini AI integration for word generation
- **react-responsive-spritesheet** - Sprite animations
- **@tonejs/midi** - MIDI file support

## 📋 Prerequisites

- Node.js (v16 or higher recommended)
- npm or yarn

## 🚀 Getting Started

### Installation

1. Clone the repository:
```bash
git clone https://github.com/bharrell1013/hailey-bday.git
cd hailey-bday
```

2. Install dependencies:
```bash
npm install
```

### Environment Variables (Optional)

The app uses Google Gemini API for enhanced word generation in the Strands game. This is optional - the app will gracefully fall back to Datamuse API and custom word lists if the API key is not provided.

To enable Gemini AI features:

1. Create a `.env` file in the root directory:
```bash
REACT_APP_GEMINI_API_KEY=your_api_key_here
```

2. Get your API key from [Google AI Studio](https://makersuite.google.com/app/apikey)

**Note**: Never commit your `.env` file to version control. It's already included in `.gitignore`.

### Running Locally

Start the development server:
```bash
npm start
```

The app will open at [http://localhost:3000](http://localhost:3000)

### Building for Production

Build the project:
```bash
npm run build
```

This creates an optimized production build in the `build` folder.

## 🌐 Deployment to GitHub Pages

This project is configured for GitHub Pages deployment using `gh-pages`.

### First-Time Setup

1. Ensure your repository is public (required for GitHub Pages)
2. Update the `homepage` field in `package.json` if your repository name differs:
```json
"homepage": "https://yourusername.github.io/hailey-bday"
```

### Deploying

Deploy to GitHub Pages:
```bash
npm run deploy
```

This command will:
1. Build the project (`npm run build`)
2. Deploy the `build` folder to the `gh-pages` branch
3. Make your site available at `https://yourusername.github.io/hailey-bday`

### Setting Up GitHub Pages

1. Go to your repository on GitHub
2. Navigate to **Settings** → **Pages**
3. Under **Source**, select the `gh-pages` branch
4. Click **Save**

Your site will be live at the URL shown in the Pages settings.

### Environment Variables for GitHub Pages

If you're using the Gemini API, you'll need to set environment variables for the build process:

**Option 1: GitHub Actions Secrets (Recommended)**
1. Go to your repository → **Settings** → **Secrets and variables** → **Actions**
2. Add a new secret named `REACT_APP_GEMINI_API_KEY` with your API key
3. Create a GitHub Actions workflow to build and deploy with the secret

**Option 2: Build-time Variables**
Since React apps bundle environment variables at build time, you can:
- Set the variable locally before running `npm run deploy`
- Or use GitHub Actions to inject secrets during the build process

**Note**: The app works without the Gemini API key - it will use fallback word generation methods.

## 📁 Project Structure

```
hailey-bday/
├── public/              # Static assets
│   └── assets/         # Images, sprites, audio files
├── src/
│   ├── components/     # React components
│   │   ├── MiniGames/  # Mini-game components
│   │   └── ...
│   ├── contexts/       # React Context providers
│   ├── data/           # Game data and configuration
│   ├── services/       # API services (word generation)
│   └── utils/          # Utility functions
├── .gitignore          # Git ignore rules
├── package.json        # Dependencies and scripts
└── tsconfig.json       # TypeScript configuration
```

## 🔒 Security Notes

- ✅ API keys are stored in environment variables (`.env` file)
- ✅ `.env*` files are excluded from version control via `.gitignore`
- ✅ No hardcoded secrets or API keys in the codebase
- ✅ The app gracefully handles missing API keys with fallback methods

## 🎯 Gameplay

1. **Start**: Click "Click to Start" to begin your adventure
2. **Navigate**: Use arrow keys or WASD to move your character around the fairground
3. **Interact**: Approach booths and press the interaction key to talk with characters and play games
4. **Complete Objectives**: 
   - Play mini-games at each booth
   - Find hidden Junimos
   - Collect items in your inventory
5. **Unlock Secrets**: Complete all objectives to unlock the Town Square and discover the final surprise!

## 🐛 Troubleshooting

### Audio Issues
- Modern browsers require user interaction before playing audio. Make sure to click the "Click to Start" button first.
- If audio doesn't play, check browser console for errors.

### Build Issues
- Ensure Node.js version is 16 or higher
- Delete `node_modules` and `package-lock.json`, then run `npm install` again

### GitHub Pages Deployment Issues
- Verify the `homepage` field in `package.json` matches your repository URL
- Check that the `gh-pages` branch was created successfully
- Ensure GitHub Pages is enabled in repository settings

## 📝 License

This project is a personal project created as a gift. Feel free to use it as inspiration for your own projects!

## 🙏 Acknowledgments

- Stardew Valley for the inspiration and aesthetic
- All the characters and personal touches that make this special

---

Made with ❤️
