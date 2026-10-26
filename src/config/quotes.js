/**
 * Speech Bubble Quotes Configuration
 * 
 * Easily add, edit, or remove quotes for each screen:
 * - 'lobby': Shown in the main lobby next to the 3D character
 * - 'lose': Shown on the game over screen (defeat)
 * - 'win': Shown on the victory screen
 * 
 * Note: If an array is empty or undefined, the speech bubble will automatically hide.
 */

export const GAME_QUOTES = {
  lose: [
    'שתלך לאלף עזאזל החיה הזאת, טפייי חיה מסריח!',
    'אני מצטער שאני ככה עם דמעות...',
    'אולי זרקתי חלש...',
    'יום נאחס',
    'ריבונו של עולם',
  ],

  lobby: [
    'אני אומר לך היה לי פול קינג בפלופ, אתה מדבר איתי על קוף?',
    'חברים, זו מחלה ממהרת ואנחנו צריכים להיות יותר זריזים ממנה!',
    'אני יכול לקחת כמה קופים שאני רוצה על ימין ועל שמאל',
    'זה השם שלי בשולחן',
    'נביא אותו ונציל את החיים שלו',
    'איך אני שונא את הזוג אס תמיד אני מפסיד איתם! ושיחקתי אגרסיבי',
    'איך אני שונא את הזוג קינג תמיד אני מפסיד איתם! ושיחקתי אגרסיבי',
    'איך אני שונא את הזוג נסיך תמיד אני מפסיד איתם! ושיחקתי אגרסיבי',
    'איך אני שונא את הזוג מלכה תמיד אני מפסיד איתם! ושיחקתי אגרסיבי',
    'איזה משחק זה... אתה נגרר ונגרר...',
  ],

  win: [
    'יש! יש. תפס!',
    'יופי, עשינו עבודה של קודש',
    "הקוף בבידוד, בוואקום אצלי בבגאז' ",
    'אני אביא לך את הקוף בזמן',
  ],
};

/**
 * Returns a random quote for the requested screen ('lobby' | 'lose' | 'win').
 * Returns null if the category does not exist, has no quotes, or is empty,
 * ensuring the speech bubble gracefully hides.
 * 
 * @param {'lobby' | 'lose' | 'win'} category
 * @returns {string | null}
 */
export function getRandomQuote(category) {
  if (!category || !GAME_QUOTES[category]) {
    return null;
  }

  const list = GAME_QUOTES[category];
  if (!Array.isArray(list) || list.length === 0) {
    return null;
  }

  // Filter out any blank strings
  const validQuotes = list.filter(q => typeof q === 'string' && q.trim().length > 0);
  if (validQuotes.length === 0) {
    return null;
  }

  const randomIndex = Math.floor(Math.random() * validQuotes.length);
  return validQuotes[randomIndex];
}
