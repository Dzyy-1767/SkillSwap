import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AESEncryptionKey,
  AESSealedData,
  aesDecryptAsync,
  aesEncryptAsync,
} from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

const ENCRYPTION_KEY_SUFFIX = '.encryption-key.v1';
const ENCRYPTED_VALUE_SUFFIX = '.encrypted.v1';
const SECURE_STORE_OPTIONS = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

let operationQueue: Promise<void> = Promise.resolve();

function serialize<T>(operation: () => Promise<T>): Promise<T> {
  const result = operationQueue.then(operation, operation);
  operationQueue = result.then(() => undefined, () => undefined);
  return result;
}

async function getOrCreateEncryptionKey(storageKey: string): Promise<AESEncryptionKey> {
  const secureKeyName = `${storageKey}${ENCRYPTION_KEY_SUFFIX}`;
  const savedKey = await SecureStore.getItemAsync(secureKeyName, SECURE_STORE_OPTIONS);
  if (savedKey) return AESEncryptionKey.import(savedKey, 'hex');

  const generatedKey = await AESEncryptionKey.generate(256);
  const encodedKey = await generatedKey.encoded('hex');
  await SecureStore.setItemAsync(secureKeyName, encodedKey, SECURE_STORE_OPTIONS);
  return generatedKey;
}

export const secureStorageAdapter = {
  getItem(storageKey: string): Promise<string | null> {
    return serialize(async () => {
      const encryptedValueKey = `${storageKey}${ENCRYPTED_VALUE_SUFFIX}`;
      const encryptedValue = await AsyncStorage.getItem(encryptedValueKey);
      if (!encryptedValue) return null;

      const secureKeyName = `${storageKey}${ENCRYPTION_KEY_SUFFIX}`;
      const savedKey = await SecureStore.getItemAsync(secureKeyName, SECURE_STORE_OPTIONS);
      if (!savedKey) {
        await AsyncStorage.removeItem(encryptedValueKey);
        return null;
      }

      try {
        const encryptionKey = await AESEncryptionKey.import(savedKey, 'hex');
        const sealedData = AESSealedData.fromCombined(encryptedValue, {
          ivLength: 12,
          tagLength: 16,
        });
        const plaintext = await aesDecryptAsync(sealedData, encryptionKey, { output: 'bytes' });
        return new TextDecoder().decode(plaintext);
      } catch {
        await AsyncStorage.removeItem(encryptedValueKey);
        await SecureStore.deleteItemAsync(secureKeyName, SECURE_STORE_OPTIONS);
        return null;
      }
    });
  },

  setItem(storageKey: string, value: string): Promise<void> {
    return serialize(async () => {
      const encryptionKey = await getOrCreateEncryptionKey(storageKey);
      const plaintext = new TextEncoder().encode(value);
      const encryptedValue = await aesEncryptAsync(plaintext, encryptionKey);
      const encodedValue = await encryptedValue.combined('base64');
      await AsyncStorage.setItem(`${storageKey}${ENCRYPTED_VALUE_SUFFIX}`, encodedValue);
    });
  },

  removeItem(storageKey: string): Promise<void> {
    return serialize(async () => {
      await Promise.all([
        AsyncStorage.removeItem(`${storageKey}${ENCRYPTED_VALUE_SUFFIX}`),
        SecureStore.deleteItemAsync(
          `${storageKey}${ENCRYPTION_KEY_SUFFIX}`,
          SECURE_STORE_OPTIONS
        ),
      ]);
    });
  },
};

export async function clearEncryptedSession(storageKey: string): Promise<void> {
  await secureStorageAdapter.removeItem(storageKey);
}
