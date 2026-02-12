/**
 * Encryption Utility for Sensitive User Data
 * 
 * Uses AES-256-GCM encryption with user-specific keys derived from credentials.
 * Encrypted data is stored in the database and can only be decrypted by the owner.
 */

/**
 * Generate a user-specific encryption key from their credentials
 * This creates a deterministic key based on userId + password hash
 */
async function deriveUserKey(userId: string, passwordHash: string): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(`${userId}:${passwordHash}`),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: new TextEncoder().encode(userId), // Use userId as salt
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

/**
 * Encrypt sensitive data
 * @param plaintext - The data to encrypt
 * @param userId - The user's ID
 * @param passwordHash - Hash of user's password (from login/session)
 * @returns Base64-encoded encrypted data with IV prepended
 */
export async function encryptSensitiveData(
  plaintext: string,
  userId: string,
  passwordHash: string
): Promise<string> {
  try {
    if (!plaintext || !userId || !passwordHash) {
      throw new Error("Missing required parameters for encryption");
    }

    // Derive user-specific encryption key
    const key = await deriveUserKey(userId, passwordHash);

    // Generate a random IV (Initialization Vector)
    const iv = crypto.getRandomValues(new Uint8Array(12));

    // Encrypt the data
    const encodedText = new TextEncoder().encode(plaintext);
    const encryptedData = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      encodedText
    );

    // Combine IV + encrypted data for storage
    const combined = new Uint8Array(iv.length + encryptedData.byteLength);
    combined.set(iv, 0);
    combined.set(new Uint8Array(encryptedData), iv.length);

    // Convert to Base64 for storage
    return btoa(String.fromCharCode(...combined));
  } catch (error) {
    console.error("❌ Encryption error:", error);
    throw new Error("Failed to encrypt data");
  }
}

/**
 * Decrypt sensitive data
 * @param encryptedData - Base64-encoded encrypted data with IV prepended
 * @param userId - The user's ID
 * @param passwordHash - Hash of user's password (from login/session)
 * @returns Decrypted plaintext data
 */
export async function decryptSensitiveData(
  encryptedData: string,
  userId: string,
  passwordHash: string
): Promise<string> {
  try {
    if (!encryptedData || !userId || !passwordHash) {
      throw new Error("Missing required parameters for decryption");
    }

    // Some older records may have been stored in plaintext or a different format.
    // In those cases, attempting to Base64‑decode or decrypt will fail.
    // To be backward‑compatible and avoid noisy runtime errors, we:
    //  - try to Base64‑decode
    //  - if that fails, treat the value as plaintext and return it directly.
    let combined: Uint8Array;
    try {
      combined = Uint8Array.from(
        atob(encryptedData),
        (c) => c.charCodeAt(0),
      );
    } catch (decodeError) {
      console.warn(
        "⚠️ decryptSensitiveData: value is not Base64 – returning as plaintext",
        decodeError,
      );
      return encryptedData;
    }

    // If the decoded payload is too short to contain IV + ciphertext,
    // it's almost certainly not from our AES‑GCM flow – treat as plaintext.
    if (combined.length <= 12) {
      console.warn(
        "⚠️ decryptSensitiveData: decoded data too short for IV + ciphertext – returning as plaintext",
      );
      return encryptedData;
    }

    // Derive the same user-specific key
    const key = await deriveUserKey(userId, passwordHash);

    // Extract IV and encrypted data
    const iv = combined.slice(0, 12);
    const encrypted = combined.slice(12);

    // Decrypt the data
    const decryptedData = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      encrypted
    );

    // Convert back to string
    return new TextDecoder().decode(decryptedData);
  } catch (error) {
    // If decryption fails even after successful Base64 decoding,
    // the most likely causes are:
    //  - key mismatch (different password / userId)
    //  - data from an incompatible encryption scheme.
    // Rather than hard‑failing the UI, log a warning and fall back to the
    // original value so callers can still render something graceful.
    console.warn("⚠️ Decryption error, falling back to original value:", error);
    return encryptedData;
  }
}

/**
 * Encrypt multiple fields in an object
 */
export async function encryptFields<T extends Record<string, unknown>>(
  data: T,
  fieldsToEncrypt: (keyof T)[],
  userId: string,
  passwordHash: string
): Promise<T> {
  const encrypted = { ...data };

  for (const field of fieldsToEncrypt) {
    if (data[field]) {
      encrypted[field] = (await encryptSensitiveData(
        String(data[field]),
        userId,
        passwordHash
      )) as T[keyof T];
    }
  }

  return encrypted;
}

/**
 * Decrypt multiple fields in an object
 */
export async function decryptFields<T extends Record<string, unknown>>(
  data: T,
  fieldsToDecrypt: (keyof T)[],
  userId: string,
  passwordHash: string
): Promise<T> {
  const decrypted = { ...data };

  for (const field of fieldsToDecrypt) {
    if (data[field]) {
      try {
        decrypted[field] = (await decryptSensitiveData(
          String(data[field]),
          userId,
          passwordHash
        )) as T[keyof T];
      } catch (error) {
        console.warn(`⚠️ Could not decrypt field ${String(field)}:`, error);
        decrypted[field] = "" as T[keyof T]; // Set to empty if decryption fails
      }
    }
  }

  return decrypted;
}

/**
 * Store password hash in session storage (for encryption/decryption operations)
 * This is derived from the user's password during login
 */
export function storePasswordHash(passwordHash: string): void {
  if (typeof window !== "undefined") {
    sessionStorage.setItem("__pwd_hash__", passwordHash);
  }
}

/**
 * Retrieve password hash from session storage
 */
export function getPasswordHash(): string | null {
  if (typeof window !== "undefined") {
    return sessionStorage.getItem("__pwd_hash__");
  }
  return null;
}

/**
 * Clear password hash from session storage (on logout)
 */
export function clearPasswordHash(): void {
  if (typeof window !== "undefined") {
    sessionStorage.removeItem("__pwd_hash__");
  }
}

/**
 * Hash a password for storage/comparison (SHA-256)
 * Note: This is for creating the encryption key, not for authentication
 */
export async function hashPassword(password: string): Promise<string> {
  // Check if we're in a browser context and crypto.subtle is available
  if (typeof window === "undefined") {
    throw new Error("hashPassword can only be called in browser context");
  }

  // Check if crypto.subtle is available (required for Web Crypto API)
  if (typeof crypto === "undefined" || typeof crypto.subtle === "undefined") {
    console.warn("⚠️ Web Crypto API not available, using fallback hash method");
    // Fallback: Simple hash using a basic algorithm
    // This is less secure but works when crypto.subtle is unavailable
    return await fallbackHashPassword(password);
  }

  try {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch (error) {
    console.error("❌ Error hashing password with crypto.subtle:", error);
    // Fallback to alternative method
    return await fallbackHashPassword(password);
  }
}

/**
 * Fallback password hashing method when Web Crypto API is unavailable
 * Uses a simple hash function (less secure but functional)
 */
async function fallbackHashPassword(password: string): Promise<string> {
  // Simple hash function as fallback
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  // Convert to positive hex string
  const hashString = Math.abs(hash).toString(16);
  // Pad to ensure consistent length (64 chars like SHA-256)
  return hashString.padStart(64, "0").substring(0, 64);
}

