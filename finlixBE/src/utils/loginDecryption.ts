/**
 * Login credentials decryption utility
 * Decrypts email and password sent from frontend
 */

import crypto from 'crypto';

/**
 * Get the encryption key from environment variables
 * Returns null if not configured (for backward compatibility)
 */
function getEncryptionKey(): string | null {
  const key = process.env.LOGIN_ENCRYPTION_KEY;
  return key || null;
}

/**
 * Check if a string looks like encrypted data (base64)
 */
function looksEncrypted(value: string): boolean {
  // Base64 pattern: only contains A-Z, a-z, 0-9, +, /, and = padding
  const base64Pattern = /^[A-Za-z0-9+/]+=*$/;
  return base64Pattern.test(value) && value.length > 20 && !value.includes('@');
}

/**
 * Derive encryption key from the shared secret
 */
async function deriveKey(encryptionKey: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.pbkdf2(
      encryptionKey,
      "finlix-login-salt",
      100000,
      32, // 256 bits
      "sha256",
      (err, derivedKey) => {
        if (err) reject(err);
        else resolve(derivedKey);
      }
    );
  });
}

/**
 * Decrypt login credential
 * @param encryptedData - Base64-encoded encrypted data with IV prepended
 * @returns Decrypted plaintext
 */
export async function decryptLoginCredential(encryptedData: string): Promise<string> {
  try {
    if (!encryptedData) {
      throw new Error("Missing encrypted data");
    }

    const encryptionKey = getEncryptionKey();
    
    if (!encryptionKey) {
      // If no encryption key is configured, assume plain text
      return encryptedData;
    }

    // Check if data looks encrypted
    if (!looksEncrypted(encryptedData)) {
      // Data doesn't look encrypted, return as-is
      return encryptedData;
    }

    const key = await deriveKey(encryptionKey);

    // Decode from Base64
    const combined = Buffer.from(encryptedData, 'base64');

    // Extract IV and encrypted data
    const iv = combined.subarray(0, 12);
    const encrypted = combined.subarray(12);

    // Decrypt using AES-256-GCM
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    
    // Extract auth tag (last 16 bytes of encrypted data)
    const authTag = encrypted.subarray(-16);
    const ciphertext = encrypted.subarray(0, -16);
    
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(ciphertext);
    decrypted = Buffer.concat([decrypted, decipher.final()]);

    return decrypted.toString('utf8');
  } catch (error) {
    // If decryption fails, assume it's plain text
    console.log("📝 Decryption failed, treating as plain text:", error instanceof Error ? error.message : error);
    return encryptedData;
  }
}

/**
 * Decrypt login payload (email and password)
 * @param email - Email (encrypted or plain)
 * @param password - Password (encrypted or plain)
 * @returns Object with decrypted email and password
 */
export async function decryptLoginPayload(
  email: string,
  password: string
): Promise<{ email: string; password: string }> {
  const [decryptedEmail, decryptedPassword] = await Promise.all([
    decryptLoginCredential(email),
    decryptLoginCredential(password),
  ]);

  return {
    email: decryptedEmail,
    password: decryptedPassword,
  };
}
