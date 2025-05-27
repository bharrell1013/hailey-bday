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
  maxWordLengthSuggest: number = 10 
): Promise<string[]> => {
  if (!genAIInstance) {
    console.error("Gemini AI client not initialized.");
    return [];
  }
  const modelName = "gemini-1.5-flash-latest";
  const prompt = `
    Generate a list of approximately ${targetWordCount} unique English words strongly related to the theme "${theme}".
    These words are for a snaking word puzzle grid. Words should be AT LEAST 3 letters long.
    A mix of lengths is good, up to ${maxWordLengthSuggest} letters for longer snaking words.
    For a theme like "pokemon", prioritize actual Pokemon names or very specific, iconic game terms (minimum 3 letters).
    Provide the list as a single comma-separated string of words. For example: PIKACHU,EEVEE,CHARM,BLASTOISE,RUNNING
    Only output the comma-separated list of words. Do not include any other text, numbering, or explanations.
  `;

  const generationRequest = {
    model: modelName,
    contents: [{ role: "user" as const, parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 800,
    },
    safetySettings: [
      { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
      { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
      { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
      { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
    ],
  };

  try {
    console.log(`Querying Gemini model "${modelName}" for a word list with theme "${theme}", target count ${targetWordCount}, max length suggestion ${maxWordLengthSuggest}`);
    const result: GenerateContentResponse = await genAIInstance.models.generateContent(generationRequest);

    if (result.promptFeedback?.blockReason) {
      console.error("Prompt blocked by Gemini. Reason:", result.promptFeedback.blockReason, result.promptFeedback.blockReasonMessage);
      return [];
    }
    const rawResponseText = result.text;
    if (typeof rawResponseText !== 'string' || rawResponseText.trim() === '') {
      console.error("Gemini API returned no valid text for word list. Full response object:", result);
      return [];
    }
    const words = rawResponseText
      .split(',')
      .map(word => word.trim().toUpperCase())
      .filter(word => word.length >= 3 && word.length <= maxWordLengthSuggest && /^[A-Z]+$/.test(word)); 
    console.log("Parsed words from Gemini:", words);
    return Array.from(new Set(words));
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
  count: number = 15, 
  gridConfig: { rows: number, cols: number } = { rows: 7, cols: 7 }
): Promise<string[]> => {
  const upperTheme = theme.toUpperCase();
  const suggestedMaxWordLengthForGemini = Math.max(7, Math.floor((gridConfig.rows * gridConfig.cols) / 2.5)); 
  const absoluteMaxWordLengthForFilter = gridConfig.rows * gridConfig.cols;
  const MIN_REQUIRED_USABLE_WORDS = Math.max(Math.floor(gridConfig.rows * gridConfig.cols / 5), Math.floor(count * 0.65));

  if (GEMINI_API_KEY && genAIInstance) {
    console.log(`Attempting to fetch word list from Gemini API. Suggesting words (min 3 letters) with max length up to: ${suggestedMaxWordLengthForGemini}`);
    const geminiTargetCount = count * 7;
    
    const wordsFromGeminiRaw = await fetchThemedWordsFromGemini(theme, geminiTargetCount, suggestedMaxWordLengthForGemini);
    
    const usableGeminiWords = wordsFromGeminiRaw.filter(
      word => word.length >= 3 && word.length <= absoluteMaxWordLengthForFilter
    );

    if (usableGeminiWords.length >= MIN_REQUIRED_USABLE_WORDS) {
      console.log(`Successfully fetched and filtered ${usableGeminiWords.length} words from Gemini (min length 3, max length ${absoluteMaxWordLengthForFilter}).`);
      return usableGeminiWords.slice(0, count * 2); 
    } else {
      console.warn(`Gemini API returned ${usableGeminiWords.length} usable words (min length 3, max length ${absoluteMaxWordLengthForFilter}), less than required ${MIN_REQUIRED_USABLE_WORDS}. Falling back.`);
    }
  }

  if (customStrandsWordLists[upperTheme]) {
    console.log(`Using custom word list for theme: ${theme}`);
    let words = customStrandsWordLists[upperTheme]
      .map(w => w.toUpperCase())
      .filter(w => w.length >= 3 && w.length <= absoluteMaxWordLengthForFilter); 
    
    if (words.length >= MIN_REQUIRED_USABLE_WORDS) {
        console.log(`Found ${words.length} usable words in custom list (min length 3, max length ${absoluteMaxWordLengthForFilter}).`);
        return Array.from(new Set(words)).slice(0, count * 2); 
    } else {
        console.warn(`Custom list for theme '${theme}' has ${words.length} usable words (min length 3, max length ${absoluteMaxWordLengthForFilter}), less than required ${MIN_REQUIRED_USABLE_WORDS}. Checking Datamuse.`);
    }
  }

  console.log(`Falling back to Datamuse API for theme: ${theme} (min length 3, max length ${absoluteMaxWordLengthForFilter})`);
  try {
    const response = await fetch(`${DATAMUSE_API_URL}/words?ml=${encodeURIComponent(theme)}&max=200`);
    if (!response.ok) throw new Error(`Datamuse API request failed with status: ${response.status}`);
    const data: Array<{ word: string; score: number; tags?: string[] }> = await response.json();
    
    let filteredWords = data
      .filter(item =>
        !item.word.includes(' ') &&
        item.word.length >= 3 && item.word.length <= absoluteMaxWordLengthForFilter && 
        !item.tags?.includes('prop') && 
        (item.score > 350 || data.length < count * 3) 
      )
      .map(item => item.word.toUpperCase());
    
    let uniqueWords = Array.from(new Set(filteredWords));

    if (uniqueWords.length < MIN_REQUIRED_USABLE_WORDS) {
      const responseTrg = await fetch(`${DATAMUSE_API_URL}/words?rel_trg=${encodeURIComponent(theme)}&max=200`);
      if (responseTrg.ok) {
        const dataTrg: Array<{ word: string; score: number; tags?: string[] }> = await responseTrg.json();
        const additionalWords = dataTrg
          .filter(item =>
            !item.word.includes(' ') &&
            item.word.length >= 3 && item.word.length <= absoluteMaxWordLengthForFilter && 
            !item.tags?.includes('prop') &&
            (item.score > 350 || dataTrg.length < count * 3) && 
            !uniqueWords.includes(item.word.toUpperCase())
          )
          .map(item => item.word.toUpperCase());
        uniqueWords.push(...additionalWords);
        uniqueWords = Array.from(new Set(uniqueWords));
      }
    }
    
    if (uniqueWords.length >= MIN_REQUIRED_USABLE_WORDS) {
        console.log(`Datamuse returned ${uniqueWords.length} usable words for theme \"${theme}\" (min length 3, max length ${absoluteMaxWordLengthForFilter}).`);
        return uniqueWords.slice(0, count * 2); 
    } else {
        console.warn(`Datamuse also returned insufficient words (${uniqueWords.length} usable, need ${MIN_REQUIRED_USABLE_WORDS}).`);
    }

  } catch (error) {
    console.error("Error fetching themed words from Datamuse:", error);
  }

  console.warn("No words found for theme after all fallbacks:", theme);
  return [];
};

export const fetchExactLengthWordFromGemini = async (
  theme: string,
  exactLength: number,
): Promise<string | null> => {
  if (!genAIInstance) {
    console.error("Gemini AI client not initialized for exact length word fetch.");
    return null;
  }
  if (exactLength <= 0) {
    console.error("Cannot fetch word of length 0 or less.");
    return null;
  }

  const modelName = "gemini-1.5-flash-latest";
  const prompt = `
    Generate one high-quality, common English word that is strongly related to the theme "${theme}" and is exactly ${exactLength} letters long.
    The word is for a snaking word puzzle, so it must be a single, continuous word (no spaces or hyphens).
    For a theme like "pokemon", an actual Pokemon name or iconic game term of exactly ${exactLength} letters is ideal.
    Only output the single word. Do not include any other text, explanations, or lists.
    If you cannot find a common, high-quality themed word of that exact length, output nothing or a common short filler word like "EMPTY" or "NONE" as a last resort.
  `;

  const generationRequest = {
    model: modelName,
    contents: [{ role: "user" as const, parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 20,
      topK: 10,
      topP: 0.9,
    },
    safetySettings: [
      { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
      { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
      { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
      { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
    ],
  };

  try {
    console.log(`Querying Gemini for one word of length ${exactLength} with theme "${theme}"`);
    const result: GenerateContentResponse = await genAIInstance.models.generateContent(generationRequest);

    if (result.promptFeedback?.blockReason) {
      console.error("Exact length prompt blocked by Gemini. Reason:", result.promptFeedback.blockReason);
      return null;
    }

    const rawResponseText = result.text?.trim().toUpperCase();

    if (!rawResponseText || rawResponseText.length !== exactLength || !/^[A-Z]+$/.test(rawResponseText)) {
      console.warn(`Gemini did not return a valid word of length ${exactLength} for theme "${theme}". Response: '${rawResponseText}'`);
      if (rawResponseText === "EMPTY" || rawResponseText === "NONE") return null;
      const words = rawResponseText?.split(',').map(w => w.trim().toUpperCase()).filter(w => w.length === exactLength && /^[A-Z]+$/.test(w));
      if (words && words.length > 0) {
        console.log(`Salvaged word from list: ${words[0]}`);
        return words[0];
      }
      return null;
    }
    console.log(`Gemini returned exact length word: ${rawResponseText}`);
    return rawResponseText;

  } catch (error) {
    console.error(`Error during Gemini API call for exact length word (length ${exactLength}, theme "${theme}"):`, error);
    return null;
  }
}; 