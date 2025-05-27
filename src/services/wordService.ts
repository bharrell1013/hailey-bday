const DATAMUSE_API_URL = 'https://api.datamuse.com';

/**
 * Fetches words related to a given theme using the Datamuse API.
 * @param theme The theme to search words for.
 * @param count The desired number of words (approximately).
 * @returns A promise that resolves to an array of words.
 */
export const fetchThemedWords = async (theme: string, count: number = 7): Promise<string[]> => {
  try {
    // 'ml' means "means like" - good for thematic relations
    // 'rel_trg' means "related trigger word" often gives good results for topics
    // We fetch more than needed to allow for filtering.
    const response = await fetch(`${DATAMUSE_API_URL}/words?ml=${encodeURIComponent(theme)}&max=50`);
    if (!response.ok) {
      throw new Error(`Datamuse API request failed with status: ${response.status}`);
    }
    const data: Array<{ word: string; score: number; tags?: string[] }> = await response.json();

    // Filter words: prefer words without spaces, reasonably common, and of appropriate length.
    const filteredWords = data
      .filter(item => 
        !item.word.includes(' ') && // No spaces
        item.word.length >= 3 && item.word.length <= 10 && // Sensible length for a grid
        !item.tags?.includes('prop') && // Avoid proper nouns if possible (can be too specific)
        (item.score > 1000 || data.length < count * 2) // Prioritize higher score, but be more lenient if few results
      )
      .map(item => item.word.toUpperCase()); // Convert to uppercase for consistency

    // Further processing: ensure variety, try to get close to the requested count.
    // This is a simple selection, could be improved (e.g., by looking at distinctiveness).
    const uniqueWords = Array.from(new Set(filteredWords));
    
    // If we have too few, try another related query, e.g. `rel_trg`
    if (uniqueWords.length < count) {
        console.warn(`Initial query for "${theme}" (ml) yielded only ${uniqueWords.length} words. Trying rel_trg...`);
        const responseTrg = await fetch(`${DATAMUSE_API_URL}/words?rel_trg=${encodeURIComponent(theme)}&max=50`);
        if (responseTrg.ok) {
            const dataTrg: Array<{ word: string; score: number; tags?: string[] }> = await responseTrg.json();
            const additionalWords = dataTrg
                .filter(item => 
                    !item.word.includes(' ') && 
                    item.word.length >= 3 && item.word.length <= 10 && 
                    !item.tags?.includes('prop') &&
                    !uniqueWords.includes(item.word.toUpperCase()) // Avoid duplicates from previous fetch
                )
                .map(item => item.word.toUpperCase());
            uniqueWords.push(...additionalWords);
        }
    }

    return Array.from(new Set(uniqueWords)).slice(0, count); // Ensure unique again and take up to count

  } catch (error) {
    console.error("Error fetching themed words:", error);
    // Depending on how you want to handle errors, you could return an empty array or re-throw.
    return []; 
  }
}; 