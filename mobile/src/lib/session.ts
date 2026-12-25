import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'authToken';
const USER_KEY = 'user';

export type SessionUser = {
  id: string;
  email: string;
  name?: string;
};

async function read(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return globalThis.localStorage?.getItem(key) ?? null;
  }
  return SecureStore.getItemAsync(key);
}

async function write(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function remove(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function readSession(): Promise<{ token: string | null; user: SessionUser | null }> {
  const token = await read(TOKEN_KEY);
  const rawUser = await read(USER_KEY);
  let user: SessionUser | null = null;
  if (rawUser) {
    try {
      user = JSON.parse(rawUser) as SessionUser;
    } catch {
      user = null;
    }
  }
  return { token, user };
}

export async function saveSession(token: string, user: SessionUser | null): Promise<void> {
  await write(TOKEN_KEY, token);
  if (user) {
    await write(USER_KEY, JSON.stringify(user));
  }
}

export async function clearSession(): Promise<void> {
  await remove(TOKEN_KEY);
  await remove(USER_KEY);
}
