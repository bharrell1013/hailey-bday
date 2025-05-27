import { customStrandsWordLists } from '../data/gameData';
import { GoogleGenAI, HarmCategory, HarmBlockThreshold, GenerateContentResponse } from "@google/genai";
// generateStrandsGrid is no longer called from here, StrandsGame.tsx will call it.

// Cell interface is removed as it's not used by wordService anymore.
// It should be defined in a shared types file or where gridGenerator/StrandsGame consume it.

const DATAMUSE_API_URL = 'https://api.datamuse.com';
const GEMINI_API_KEY = process.env.REACT_APP_GEMINI_API_KEY;

let genAIInstance: GoogleGenAI | null = null;

if (GEMINI_API_KEY) {
  try {
    genAIInstance = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
    console.log("Gemini AI client initialized successfully for word list generation.");
  } catch (e) {
    console.error("Error initializing Gemini AI client:", e);
    genAIInstance = null;
  }
} else {
  console.warn("Gemini API key not found. Word generation will fall back to Datamuse/custom lists.");
}

const fetchThemedWordsFromGemini = async (
  theme: string,
  targetWordCount: number,
  maxWordLength: number = 7 // This is the absolute max length for words for the current grid size
): Promise<string[]> => {
  if (!genAIInstance) {
    console.error("Gemini AI client not initialized. API key missing or client initialization failed?");
    return [];
  }

  const modelName = "gemini-1.5-flash-latest"; // Or your preferred model
  const prompt = `
    Generate a list of approximately ${targetWordCount} unique English words that are strongly related to the theme "${theme}".
    For a theme like "pokemon", prioritize actual Pokemon names or very specific, iconic game terms.
    These words are for a Strands-like word puzzle.
    Words should ideally be ${maxWordLength} letters long, but can be between 3 and ${maxWordLength} letters.
    Prioritize words that are exactly ${maxWordLength} letters if possible, then ${maxWordLength - 1}, and so on.
    Provide the list as a single comma-separated string of words. For example: PIKACHU,EEVEE,CHARMANDER
    Only output the comma-separated list of words. Do not include any other text, numbering, or explanations.
  `;

  const generationRequest = {
    model: modelName,
    contents: [{ role: "user" as const, parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.7, // Temperature for creative word list generation
      maxOutputTokens: 200, // Should be enough for a list of words
    },
    safetySettings: [
      { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
      { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
      { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
      { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
    ],
  };

  try {
    console.log(`Querying Gemini model "${modelName}" for a word list with theme "${theme}"`);
    const result: GenerateContentResponse = await genAIInstance.models.generateContent(generationRequest);

    if (result.promptFeedback?.blockReason) {
      console.error("Prompt blocked by Gemini. Reason:", result.promptFeedback.blockReason);
      console.error("Block reason details:", result.promptFeedback.blockReasonMessage);
      return [];
    }

    const rawResponseText = result.text;

    if (typeof rawResponseText !== 'string' || rawResponseText.trim() === '') {
      console.error("Gemini API returned no valid text for word list. Full response object:", result);
      return [];
    }

    console.log("Gemini raw response for word list generation:\n" + rawResponseText);

    // Parse the comma-separated list
    const words = rawResponseText
      .split(',')
      .map(word => word.trim().toUpperCase())
      .filter(word => word.length > 0 && word.length >=3 && word.length <= maxWordLength && /^[A-Z]+$/.test(word));
    
    console.log("Parsed words from Gemini:", words);
    return Array.from(new Set(words)); // Return unique words

  } catch (error) {
    console.error("Error during Gemini API call or processing for word list:", error);
    return [];
  }
};

/**
 * Fetches words related to a given theme.
 * Will try Gemini API first if available, then custom lists, then Datamuse as a fallback.
 * @param theme The theme to search words for.
 * @param count The desired number of words (approximately).
 * @param gridConfig Optional: { rows: number, cols: number } to guide maxWordLength for Gemini.
 * @returns A promise that resolves to an array of themed words.
 */
export const fetchThemedWords = async (
  theme: string,
  count: number = 15, // Target for how many words StrandsGame ideally wants to work with
  gridConfig: { rows: number, cols: number } = { rows: 5, cols: 5 }
): Promise<string[]> => {
  const upperTheme = theme.toUpperCase();
  const actualMaxWordLengthForGrid = Math.min(gridConfig.rows, gridConfig.cols);
  
  const MIN_REQUIRED_USABLE_WORDS = Math.max(10, Math.floor(count * 0.75)); // e.g. if count=15, need at least 11. More strict.

  // 1. Try Gemini API for the word list
  if (GEMINI_API_KEY && genAIInstance) {
    console.log(`Attempting to fetch word list from Gemini API. Requesting words with max length: ${actualMaxWordLengthForGrid}`);
    // Request even more words from Gemini to allow for filtering by length and theme.
    const geminiTargetCount = count * 4; // If StrandsGame wants 15, ask Gemini for 60.
    
    const wordsFromGeminiRaw = await fetchThemedWordsFromGemini(theme, geminiTargetCount, actualMaxWordLengthForGrid);
    
    // Filter words by actual grid constraints. fetchThemedWordsFromGemini already filters by its received maxWordLength.
    // This filter is more of a sanity check or if fetchThemedWordsFromGemini's own filter was looser.
    const usableGeminiWords = wordsFromGeminiRaw.filter(
      word => word.length >= 3 && word.length <= actualMaxWordLengthForGrid
    );

    if (usableGeminiWords.length >= MIN_REQUIRED_USABLE_WORDS) {
      console.log(`Successfully fetched and filtered ${usableGeminiWords.length} words from Gemini (max length ${actualMaxWordLengthForGrid}).`);
      return usableGeminiWords.slice(0, count * 2); // Return a generous amount, up to double what StrandsGame asked for.
    } else {
      console.warn(`Gemini API returned ${usableGeminiWords.length} usable words (max length ${actualMaxWordLengthForGrid}), less than required ${MIN_REQUIRED_USABLE_WORDS}. Falling back.`);
    }
  }

  // 2. Check custom lists (already returns string[])
  // Ensure filtering by actualMaxWordLengthForGrid
  if (customStrandsWordLists[upperTheme]) {
    console.log(`Using custom word list for theme: ${theme}`);
    let words = customStrandsWordLists[upperTheme]
      .map(w => w.toUpperCase())
      .filter(w => w.length >= 3 && w.length <= actualMaxWordLengthForGrid); // Use actualMaxWordLengthForGrid
    
    if (words.length >= MIN_REQUIRED_USABLE_WORDS) {
        console.log(`Found ${words.length} usable words in custom list (max length ${actualMaxWordLengthForGrid}).`);
        return Array.from(new Set(words)).slice(0, count * 2); // Provide a decent amount
    } else {
        console.warn(`Custom list for theme '${theme}' has ${words.length} usable words (max length ${actualMaxWordLengthForGrid}), less than required ${MIN_REQUIRED_USABLE_WORDS}. Checking Datamuse.`);
    }
  }

  // 3. Fallback to Datamuse API
  console.log(`Falling back to Datamuse API for theme: ${theme} (max length ${actualMaxWordLengthForGrid})`);
  try {
    // Fetch more from Datamuse to have a good selection pool
    const datamuseQueryCount = 200;
    const response = await fetch(`${DATAMUSE_API_URL}/words?ml=${encodeURIComponent(theme)}&max=${datamuseQueryCount}`);
    if (!response.ok) throw new Error(`Datamuse API request failed with status: ${response.status}`);
    const data: Array<{ word: string; score: number; tags?: string[] }> = await response.json();
    
    let filteredWords = data
      .filter(item =>
        !item.word.includes(' ') &&
        item.word.length >= 3 &&
        item.word.length <= actualMaxWordLengthForGrid && // Use actualMaxWordLengthForGrid
        !item.tags?.includes('prop') && 
        (item.score > 350 || data.length < count * 3) // Slightly increased score threshold for Datamuse
      )
      .map(item => item.word.toUpperCase());
    
    let uniqueWords = Array.from(new Set(filteredWords));

    // Try another Datamuse query if not enough words
    if (uniqueWords.length < MIN_REQUIRED_USABLE_WORDS) {
      const responseTrg = await fetch(`${DATAMUSE_API_URL}/words?rel_trg=${encodeURIComponent(theme)}&max=${datamuseQueryCount}`);
      if (responseTrg.ok) {
        const dataTrg: Array<{ word: string; score: number; tags?: string[] }> = await responseTrg.json();
        const additionalWords = dataTrg
          .filter(item =>
            !item.word.includes(' ') &&
            item.word.length >= 3 &&
            item.word.length <= actualMaxWordLengthForGrid && // Use actualMaxWordLengthForGrid
            !item.tags?.includes('prop') &&
            (item.score > 350 || dataTrg.length < count * 3) && // Slightly increased score threshold
            !uniqueWords.includes(item.word.toUpperCase())
          )
          .map(item => item.word.toUpperCase());
        uniqueWords.push(...additionalWords);
        uniqueWords = Array.from(new Set(uniqueWords));
      }
    }
    
    if (uniqueWords.length >= MIN_REQUIRED_USABLE_WORDS) {
        console.log(`Datamuse returned ${uniqueWords.length} usable words for theme \"${theme}\" (max length ${actualMaxWordLengthForGrid}).`);
        return uniqueWords.slice(0, count * 2); // Return a larger list for local generator
    } else {
        console.warn(`Datamuse also returned insufficient words (${uniqueWords.length} usable, need ${MIN_REQUIRED_USABLE_WORDS}).`);
    }

  } catch (error) {
    console.error("Error fetching themed words from Datamuse:", error);
  }

  // Ultimate fallback: return an empty array
  console.warn("No words found for theme after all fallbacks:", theme);
  return [];
}; 