/**
 * NATO Phonetic Alphabet challenge names
 * Maps challenge order (index) to readable names
 */

export const CHALLENGE_NAMES = [
  "Alpha",
  "Bravo",
  "Charlie",
  "Delta",
  "Echo",
  "Foxtrot",
  "Golf",
  "Hotel",
  "India",
  "Juliet",
  "Kilo",
  "Lima",
  "Mike",
  "November",
  "Oscar",
  "Papa",
  "Quebec",
  "Romeo",
  "Sierra",
  "Tango",
  "Uniform",
  "Victor",
  "Whiskey",
  "X-ray",
  "Yankee",
  "Zulu",
] as const;

export type ChallengeName = (typeof CHALLENGE_NAMES)[number];

/**
 * Gets a challenge name based on its index in the user's challenge list
 * The first challenge (index 0) is "Alpha", second is "Bravo", etc.
 * 
 * @param index - The challenge index (0-based)
 * @returns Challenge name (e.g., "Alpha", "Bravo")
 */
export function getChallengeNameByIndex(index: number): string {
  // Ensure index is within bounds, wrap around if exceeds array length
  const safeIndex = index % CHALLENGE_NAMES.length;
  return CHALLENGE_NAMES[safeIndex];
}

/**
 * Gets a challenge name from a UUID by finding it in the challenges array
 * Falls back to hash-based naming if UUID is not found (backward compatibility)
 * 
 * @param uuid - Challenge UUID
 * @param challenges - Array of all user challenges (sorted by creation date)
 * @returns Challenge name (e.g., "Alpha", "Bravo")
 */
export function getChallengeNameFromUuid(
  uuid: string,
  challenges?: Array<{ uuid: string; createdAt?: string | Date }>
): string {
  if (challenges && challenges.length > 0) {
    // Find the index of this challenge in the array
    const index = challenges.findIndex((c) => c.uuid === uuid);
    
    if (index !== -1) {
      return getChallengeNameByIndex(index);
    }
  }

  // Fallback: Hash-based naming for backward compatibility
  // This ensures existing code that doesn't pass challenges still works
  let hash = 0;
  for (let i = 0; i < uuid.length; i++) {
    const char = uuid.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }

  const index = Math.abs(hash) % CHALLENGE_NAMES.length;
  return CHALLENGE_NAMES[index];
}

/**
 * Legacy function - kept for backward compatibility
 * Prefer using getChallengeNameFromUuid with challenges array
 * 
 * @deprecated Use getChallengeNameFromUuid instead
 */
export function getChallengeNameFromSlug(slugOrUuid: string): string {
  // Check if the slug is already a challenge name
  const upperSlug = slugOrUuid.toUpperCase();
  const matchedName = CHALLENGE_NAMES.find(
    (name) => name.toUpperCase() === upperSlug
  );
  
  if (matchedName) {
    return matchedName;
  }

  // Use the new function without challenges array (hash-based fallback)
  return getChallengeNameFromUuid(slugOrUuid);
}

/**
 * Formats a challenge display name with phase
 * 
 * @param uuid - Challenge UUID
 * @param phase - Challenge phase ("One", "Two", or "Three")
 * @param challenges - Optional array of all user challenges for proper ordering
 * @returns Formatted display name (e.g., "Alpha (Phase One)")
 */
export function getFormattedChallengeName(
  uuid: string,
  phase?: "One" | "Two" | "Three",
  challenges?: Array<{ uuid: string; createdAt?: string | Date }>
): string {
  const name = challenges 
    ? getChallengeNameFromUuid(uuid, challenges)
    : getChallengeNameFromSlug(uuid);
  return phase ? `${name} (Phase ${phase})` : name;
}
