/**
 * The vault's client-side encryption, using the same scheme as the real app:
 * PBKDF2-SHA256 at 600,000 iterations, AES-256-GCM in 4 MB chunks with a fresh
 * IV per chunk, and a random data key wrapped once under the passphrase and
 * once under the recovery code. Web Crypto only, nothing is sent anywhere.
 */

export const PBKDF2_ITERATIONS = 600_000;
export const CHUNK_SIZE = 4 * 1024 * 1024;
export const IV_LENGTH = 12;
export const SALT_LENGTH = 16;
export const TAG_BYTES = 16;
export const MIN_PASSPHRASE_LENGTH = 12;

const VERIFIER = 'personal-vault-verifier-v1';
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export interface KeyMaterial {
  kdfSalt: string;
  iterations: number;
  verifier: string;
  recoveryWrappedKey: string;
  passphraseSalt: string;
  passphraseWrappedKey: string;
}

export interface Manifest {
  algorithm: 'AES-GCM';
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  chunkSize: number;
  plaintextSize: number;
  chunks: { index: number; iv: string; ciphertextLength: number }[];
}

export interface FileMetadata {
  filename: string;
  contentType: string;
  tags: string[];
  notes: string;
  plaintextSize: number;
}

/** One row as the server holds it: nothing here is readable without the key. */
export interface StoredRow {
  id: string;
  objectKey: string;
  encryptedMetadata: string;
  encryptedManifest: string;
  ciphertext: Uint8Array;
  sizeBytes: number;
  createdAt: string;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

export function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

const random = (length: number) => crypto.getRandomValues(new Uint8Array(length));

export const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');

const gcm = (iv: Uint8Array) => ({
  name: 'AES-GCM',
  iv: iv as BufferSource,
  tagLength: TAG_BYTES * 8,
});

async function deriveKey(secret: string, salt: Uint8Array, iterations: number) {
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

const importDataKey = (raw: BufferSource, extractable: boolean) =>
  crypto.subtle.importKey('raw', raw, { name: 'AES-GCM', length: 256 }, extractable, [
    'encrypt',
    'decrypt',
  ]);

/** IV followed by ciphertext, as base64. */
async function seal(bytes: BufferSource, key: CryptoKey): Promise<string> {
  const iv = random(IV_LENGTH);
  const body = new Uint8Array(await crypto.subtle.encrypt(gcm(iv), key, bytes));
  const out = new Uint8Array(iv.length + body.length);
  out.set(iv);
  out.set(body, iv.length);
  return bytesToBase64(out);
}

function unseal(payload: string, key: CryptoKey): Promise<ArrayBuffer> {
  const bytes = base64ToBytes(payload);
  return crypto.subtle.decrypt(
    gcm(bytes.subarray(0, IV_LENGTH)),
    key,
    bytes.subarray(IV_LENGTH) as BufferSource
  );
}

export const encryptMetadata = (value: unknown, key: CryptoKey) =>
  seal(new TextEncoder().encode(JSON.stringify(value)), key);

export async function decryptMetadata<T>(payload: string, key: CryptoKey): Promise<T> {
  return JSON.parse(new TextDecoder().decode(await unseal(payload, key))) as T;
}

async function wrapKey(dataKey: CryptoKey, secret: string, iterations: number) {
  const salt = random(SALT_LENGTH);
  const wrappingKey = await deriveKey(secret, salt, iterations);
  const raw = await crypto.subtle.exportKey('raw', dataKey);
  return { salt: bytesToBase64(salt), wrapped: await seal(raw, wrappingKey) };
}

async function unwrapKey(
  wrapped: string,
  secret: string,
  salt: string,
  iterations: number,
  extractable: boolean
) {
  const wrappingKey = await deriveKey(secret, base64ToBytes(salt), iterations);
  return importDataKey(await unseal(wrapped, wrappingKey), extractable);
}

export function generateRecoveryCode(): string {
  const chars = Array.from(random(20), byte => ALPHABET[byte % ALPHABET.length]);
  return [0, 5, 10, 15].map(start => chars.slice(start, start + 5).join('')).join('-');
}

/** Case, spaces and dashes do not matter; O, I and L read as 0, 1 and 1. */
export function normaliseRecoveryCode(input: string): string {
  const code = input
    .toUpperCase()
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1')
    .replace(/[^0-9A-Z]/g, '');
  if (code.length !== 20) throw new Error('A recovery code has 20 characters.');
  return code;
}

function requireLength(passphrase: string) {
  if (passphrase.length < MIN_PASSPHRASE_LENGTH) {
    throw new Error(`Passphrase must be at least ${MIN_PASSPHRASE_LENGTH} characters.`);
  }
}

export async function createVaultKeys(
  passphrase: string,
  recoveryCode: string = generateRecoveryCode()
): Promise<{ keys: KeyMaterial; dataKey: CryptoKey; recoveryCode: string }> {
  requireLength(passphrase);
  const dataKey = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, [
    'encrypt',
    'decrypt',
  ]);
  const [recovery, pass, verifier] = await Promise.all([
    wrapKey(dataKey, normaliseRecoveryCode(recoveryCode), PBKDF2_ITERATIONS),
    wrapKey(dataKey, passphrase, PBKDF2_ITERATIONS),
    encryptMetadata(VERIFIER, dataKey),
  ]);

  return {
    keys: {
      kdfSalt: recovery.salt,
      iterations: PBKDF2_ITERATIONS,
      verifier,
      recoveryWrappedKey: recovery.wrapped,
      passphraseSalt: pass.salt,
      passphraseWrappedKey: pass.wrapped,
    },
    dataKey,
    recoveryCode,
  };
}

/** Throws on a wrong passphrase: GCM authenticates the wrapped key. */
export async function openVault(
  passphrase: string,
  keys: KeyMaterial,
  extractable = false
): Promise<CryptoKey> {
  try {
    const key = await unwrapKey(
      keys.passphraseWrappedKey,
      passphrase,
      keys.passphraseSalt,
      keys.iterations,
      extractable
    );
    if ((await decryptMetadata<string>(keys.verifier, key)) !== VERIFIER) throw new Error();
    return key;
  } catch {
    throw new Error('Incorrect passphrase');
  }
}

async function rewrap(dataKey: CryptoKey, next: string, keys: KeyMaterial) {
  const wrap = await wrapKey(dataKey, next, keys.iterations);
  return { ...keys, passphraseSalt: wrap.salt, passphraseWrappedKey: wrap.wrapped };
}

/** Rewraps the data key only. No file is re-encrypted. */
export async function changePassphrase(
  current: string,
  next: string,
  keys: KeyMaterial
): Promise<KeyMaterial> {
  requireLength(next);
  return rewrap(await openVault(current, keys, true), next, keys);
}

export async function recoverVault(
  recoveryCode: string,
  next: string,
  keys: KeyMaterial
): Promise<KeyMaterial> {
  requireLength(next);
  const code = normaliseRecoveryCode(recoveryCode);
  let dataKey: CryptoKey;
  try {
    dataKey = await unwrapKey(
      keys.recoveryWrappedKey,
      code,
      keys.kdfSalt,
      keys.iterations,
      true
    );
  } catch {
    throw new Error('That recovery code does not open this vault.');
  }
  return rewrap(dataKey, next, keys);
}

export async function encryptBytes(
  plaintext: Uint8Array,
  key: CryptoKey,
  chunkSize = CHUNK_SIZE
): Promise<{ ciphertext: Uint8Array; manifest: Manifest }> {
  const count = Math.max(1, Math.ceil(plaintext.length / chunkSize));
  const ciphertext = new Uint8Array(plaintext.length + count * TAG_BYTES);
  const chunks: Manifest['chunks'] = [];
  let offset = 0;

  for (let index = 0; index < count; index++) {
    const slice = plaintext.subarray(index * chunkSize, (index + 1) * chunkSize);
    const iv = random(IV_LENGTH);
    const body = new Uint8Array(
      await crypto.subtle.encrypt(gcm(iv), key, slice as BufferSource)
    );
    ciphertext.set(body, offset);
    offset += body.length;
    chunks.push({ index, iv: bytesToBase64(iv), ciphertextLength: body.length });
  }

  return {
    ciphertext,
    manifest: {
      algorithm: 'AES-GCM',
      kdf: 'PBKDF2-SHA256',
      iterations: PBKDF2_ITERATIONS,
      chunkSize,
      plaintextSize: plaintext.length,
      chunks,
    },
  };
}

/** Throws on a wrong key, an altered byte or a truncated file. */
export async function decryptBytes(
  ciphertext: Uint8Array,
  manifest: Manifest,
  key: CryptoKey
): Promise<Uint8Array> {
  const out = new Uint8Array(manifest.plaintextSize);
  let read = 0;
  let written = 0;

  for (const chunk of [...manifest.chunks].sort((a, b) => a.index - b.index)) {
    const slice = ciphertext.subarray(read, read + chunk.ciphertextLength);
    if (slice.length !== chunk.ciphertextLength) throw new Error('Ciphertext truncated');
    const body = new Uint8Array(
      await crypto.subtle.decrypt(
        gcm(base64ToBytes(chunk.iv)),
        key,
        slice as BufferSource
      )
    );
    out.set(body, written);
    written += body.length;
    read += chunk.ciphertextLength;
  }

  if (written !== manifest.plaintextSize) throw new Error('Decrypted size mismatch');
  return out;
}

/** Encrypt a file and its metadata into the row the server would store. */
export async function sealFile(
  bytes: Uint8Array,
  metadata: Omit<FileMetadata, 'plaintextSize'>,
  key: CryptoKey,
  createdAt: string
): Promise<StoredRow> {
  const { ciphertext, manifest } = await encryptBytes(bytes, key);
  const [encryptedMetadata, encryptedManifest] = await Promise.all([
    encryptMetadata({ ...metadata, plaintextSize: bytes.length }, key),
    encryptMetadata(manifest, key),
  ]);
  const id = toHex(random(16));

  // The object key is random so the file name is not visible to storage.
  return {
    id,
    objectKey: `demo-user/${id}`,
    encryptedMetadata,
    encryptedManifest,
    ciphertext,
    sizeBytes: ciphertext.length,
    createdAt,
  };
}

export async function openFile(row: StoredRow, key: CryptoKey) {
  const [metadata, manifest] = await Promise.all([
    decryptMetadata<FileMetadata>(row.encryptedMetadata, key),
    decryptMetadata<Manifest>(row.encryptedManifest, key),
  ]);

  return { metadata, manifest, bytes: await decryptBytes(row.ciphertext, manifest, key) };
}
