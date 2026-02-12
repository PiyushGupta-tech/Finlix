/**
 * Custom React hook for handling encrypted data
 */

import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import type { RootState } from "@/app/store/store";
import {
  encryptSensitiveData,
  decryptSensitiveData,
  getPasswordHash,
  encryptFields,
  decryptFields,
} from "@/utils/encryption";

export function useEncryptedData() {
  const { user } = useSelector((state: RootState) => state.auth);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const userId = user?.id || user?._id || user?.userId;
  const passwordHash = getPasswordHash();

  useEffect(() => {
    if (userId && passwordHash) {
      setIsReady(true);
      setError(null);
    } else {
      setIsReady(false);
      if (!passwordHash) {
        setError("Encryption key not available. Please log in again.");
      }
    }
  }, [userId, passwordHash]);

  /**
   * Encrypt a single value
   */
  const encrypt = async (plaintext: string): Promise<string | null> => {
    if (!userId || !passwordHash) {
      console.error("❌ Cannot encrypt: User ID or password hash not available");
      setError("Encryption unavailable. Please log in again.");
      return null;
    }

    try {
      return await encryptSensitiveData(plaintext, userId, passwordHash);
    } catch (err) {
      console.error("❌ Encryption failed:", err);
      setError("Failed to encrypt data");
      return null;
    }
  };

  /**
   * Decrypt a single value
   */
  const decrypt = async (encryptedData: string): Promise<string | null> => {
    if (!userId || !passwordHash) {
      console.error("❌ Cannot decrypt: User ID or password hash not available");
      setError("Decryption unavailable. Please log in again.");
      return null;
    }

    try {
      return await decryptSensitiveData(encryptedData, userId, passwordHash);
    } catch (err) {
      console.error("❌ Decryption failed:", err);
      setError("Failed to decrypt data. Invalid credentials or corrupted data.");
      return null;
    }
  };

  /**
   * Encrypt multiple fields in an object
   */
  const encryptObject = async <T extends Record<string, unknown>>(
    data: T,
    fieldsToEncrypt: (keyof T)[]
  ): Promise<T | null> => {
    if (!userId || !passwordHash) {
      setError("Encryption unavailable. Please log in again.");
      return null;
    }

    try {
      return await encryptFields(data, fieldsToEncrypt, userId, passwordHash);
    } catch (err) {
      console.error("❌ Object encryption failed:", err);
      setError("Failed to encrypt data");
      return null;
    }
  };

  /**
   * Decrypt multiple fields in an object
   */
  const decryptObject = async <T extends Record<string, unknown>>(
    data: T,
    fieldsToDecrypt: (keyof T)[]
  ): Promise<T | null> => {
    if (!userId || !passwordHash) {
      setError("Decryption unavailable. Please log in again.");
      return null;
    }

    try {
      return await decryptFields(data, fieldsToDecrypt, userId, passwordHash);
    } catch (err) {
      console.error("❌ Object decryption failed:", err);
      setError("Failed to decrypt data");
      return null;
    }
  };

  return {
    encrypt,
    decrypt,
    encryptObject,
    decryptObject,
    isReady,
    error,
  };
}

