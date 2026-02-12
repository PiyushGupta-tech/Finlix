/**
 * Encryption utility for login credentials
 * Uses AES-256-GCM encryption with a server-side encryption key
 */

/**
 * Get the encryption key from environment variables
 * Returns null if not configured (for backward compatibility)
 */
function getEncryptionKey(): string | null {
  const key = process.env.NEXT_PUBLIC_LOGIN_ENCRYPTION_KEY;
  return key || null;
}

/**
 * Check if encryption is enabled
 */
export function isEncryptionEnabled(): boolean {
  return getEncryptionKey() !== null;
}

/**
 * Encrypt login credentials before sending to backend
 * @param plaintext - The credential to encrypt (email or password)
 * @returns Base64-encoded encrypted data with IV prepended
 */
export async function encryptLoginCredential(plaintext: string): Promise<string> {
  try {
    if (!plaintext) {
      console.warn("⚠️ Empty plaintext provided for encryption, returning as-is");
      return plaintext;
    }

    const encryptionKey = getEncryptionKey();
    
    if (!encryptionKey) {
      console.log("ℹ️ LOGIN_ENCRYPTION_KEY not configured. Using plain text.");
      return plaintext; // Return plain text if encryption is not configured
    }

    console.log("🔐 Starting encryption process...");

    // Check if Web Crypto API is available
    if (typeof crypto === 'undefined' || typeof crypto.subtle === 'undefined') {
      console.warn("⚠️ Web Crypto API not available. Using plain text.");
      return plaintext;
    }

    // Derive encryption key from the shared secret
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(encryptionKey),
      { name: "PBKDF2" },
      false,
      ["deriveKey"]
    );

    const key = await crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: new TextEncoder().encode("finlix-login-salt"),
        iterations: 100000,
        hash: "SHA-256",
      },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt"]
    );

    // Generate a random IV (Initialization Vector)
    const iv = crypto.getRandomValues(new Uint8Array(12));

    // Encrypt the data
    const encodedText = new TextEncoder().encode(plaintext);
    const encryptedData = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      encodedText
    );

    // Combine IV + encrypted data
    const combined = new Uint8Array(iv.length + encryptedData.byteLength);
    combined.set(iv, 0);
    combined.set(new Uint8Array(encryptedData), iv.length);

    // Convert to Base64
    const encrypted = btoa(String.fromCharCode(...combined));
    console.log("✅ Encryption successful");
    return encrypted;
  } catch (error) {
    console.error("❌ Login credential encryption error:", error);
    console.warn("⚠️ Falling back to plain text due to encryption error");
    return plaintext; // Fallback to plain text on error
  }
}

/**
 * Encrypt login payload (email and password)
 * @param email - User's email
 * @param password - User's password
 * @returns Object with email and password (encrypted or plain based on config)
 */
export async function encryptLoginPayload(
  email: string,
  password: string
): Promise<{ email: string; password: string }> {
  console.log("🔐 encryptLoginPayload called with:", {
    emailLength: email?.length,
    passwordLength: password?.length,
    encryptionEnabled: isEncryptionEnabled(),
  });

  if (!isEncryptionEnabled()) {
    // Return plain text if encryption is not configured
    console.warn("⚠️ Sending login credentials in plain text. Configure NEXT_PUBLIC_LOGIN_ENCRYPTION_KEY for secure login.");
    return {
      email,
      password,
    };
  }

  const [encryptedEmail, encryptedPassword] = await Promise.all([
    encryptLoginCredential(email),
    encryptLoginCredential(password),
  ]);

  console.log("✅ Login credentials encrypted successfully", {
    encryptedEmailLength: encryptedEmail.length,
    encryptedPasswordLength: encryptedPassword.length,
  });
  
  return {
    email: encryptedEmail,
    password: encryptedPassword,
  };
}

