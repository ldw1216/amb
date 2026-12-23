import { randomBytes, scryptSync, timingSafeEqual } from 'crypto';

const KEY_LEN = 64;
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1 };
const HASH_PREFIX = 'scrypt$';

export function isPasswordHashed(value: string): boolean {
    return value.startsWith(HASH_PREFIX);
}

export function hashPassword(plain: string): string {
    const salt = randomBytes(16).toString('hex');
    const derived = scryptSync(plain, salt, KEY_LEN, SCRYPT_OPTIONS).toString('hex');
    return `${HASH_PREFIX}${salt}$${derived}`;
}

export async function verifyPassword(plain: string, stored: string): Promise<boolean> {
    if (!isPasswordHashed(stored)) {
        return plain === stored;
    }
    const parts = stored.split('$');
    const salt = parts[1];
    const expectedHex = parts[2];
    if (!salt || !expectedHex) {
        return false;
    }
    const derived = scryptSync(plain, salt, KEY_LEN, SCRYPT_OPTIONS);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) {
        return false;
    }
    return timingSafeEqual(derived, expected);
}

export function hashPasswordIfNeeded(plain: string): string {
    if (isPasswordHashed(plain)) {
        return plain;
    }
    return hashPassword(plain);
}