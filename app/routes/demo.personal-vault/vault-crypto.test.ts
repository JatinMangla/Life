// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest';
import { daysUntilFull, formatBytes, percentState, worstState } from './health';
import {
  TAG_BYTES,
  changePassphrase,
  createVaultKeys,
  decryptBytes,
  encryptBytes,
  generateRecoveryCode,
  normaliseRecoveryCode,
  openFile,
  openVault,
  recoverVault,
  sealFile,
} from './vault-crypto';

const PASSPHRASE = 'copper lantern quiet meadow';
const text = (value: string) => new TextEncoder().encode(value);

describe('vault encryption', () => {
  let vault: Awaited<ReturnType<typeof createVaultKeys>>;

  beforeAll(async () => {
    vault = await createVaultKeys(PASSPHRASE);
  });

  it('round trips a file through the passphrase', async () => {
    const row = await sealFile(
      text('a private note'),
      { filename: 'note.txt', contentType: 'text/plain', tags: ['home'], notes: '' },
      vault.dataKey,
      '2026-01-01'
    );
    const key = await openVault(PASSPHRASE, vault.keys);
    const opened = await openFile(row, key);

    expect(key.extractable).toBe(false);
    expect(new TextDecoder().decode(opened.bytes)).toBe('a private note');
    expect(opened.metadata.filename).toBe('note.txt');
    expect(row.sizeBytes).toBe(14 + TAG_BYTES);
    expect(row.objectKey).not.toContain('note');
    expect(atob(row.encryptedMetadata)).not.toContain('note.txt');
  });

  it('splits into chunks with a fresh IV each, including an empty file', async () => {
    const plain = text('abcdefghij');
    const { ciphertext, manifest } = await encryptBytes(plain, vault.dataKey, 4);

    expect(manifest.chunks).toHaveLength(3);
    expect(new Set(manifest.chunks.map(chunk => chunk.iv)).size).toBe(3);
    expect(await decryptBytes(ciphertext, manifest, vault.dataKey)).toEqual(plain);

    const empty = await encryptBytes(new Uint8Array(0), vault.dataKey);
    expect(empty.ciphertext).toHaveLength(TAG_BYTES);
    expect(
      await decryptBytes(empty.ciphertext, empty.manifest, vault.dataKey)
    ).toHaveLength(0);
  });

  it('rejects a wrong passphrase', async () => {
    await expect(openVault('not the passphrase', vault.keys)).rejects.toThrow(
      'Incorrect passphrase'
    );
  });

  it('rejects tampered and truncated ciphertext', async () => {
    const { ciphertext, manifest } = await encryptBytes(text('balance'), vault.dataKey);
    const tampered = ciphertext.slice();
    tampered[0]! ^= 1;

    await expect(decryptBytes(tampered, manifest, vault.dataKey)).rejects.toThrow();
    await expect(
      decryptBytes(ciphertext.subarray(1), manifest, vault.dataKey)
    ).rejects.toThrow('truncated');
  });

  it('changes the passphrase without touching files', async () => {
    const { ciphertext, manifest } = await encryptBytes(text('kept'), vault.dataKey);
    const next = await changePassphrase(PASSPHRASE, 'amber harbour slow kettle', vault.keys);

    await expect(openVault(PASSPHRASE, next)).rejects.toThrow();
    const key = await openVault('amber harbour slow kettle', next);
    expect(await decryptBytes(ciphertext, manifest, key)).toEqual(text('kept'));
    await expect(changePassphrase(PASSPHRASE, 'short', next)).rejects.toThrow(
      'at least 12'
    );
  });

  it('recovers with the recovery code, typed loosely', async () => {
    const loose = vault.recoveryCode.toLowerCase().replace(/-/g, ' ');
    const next = await recoverVault(loose, 'amber harbour slow kettle', vault.keys);

    await expect(openVault('amber harbour slow kettle', next)).resolves.toBeDefined();
    await expect(
      recoverVault(generateRecoveryCode(), 'amber harbour slow kettle', vault.keys)
    ).rejects.toThrow('does not open');
    expect(() => normaliseRecoveryCode('ABC')).toThrow('20 characters');
  });
});

describe('health rules', () => {
  it('applies thresholds and takes the worst state', () => {
    expect(percentState('database', 49, 100)).toBe('green');
    expect(percentState('database', 80, 100)).toBe('red');
    expect(percentState('media', 1, 0)).toBe('amber');
    expect(worstState(['green', 'red', 'amber'])).toBe('red');
  });

  it('projects growth and formats sizes', () => {
    expect(daysUntilFull([10, 11, 12], 22)).toBe(10);
    expect(daysUntilFull([12, 12], 22)).toBeNull();
    expect(formatBytes(1536)).toBe('1.5 KB');
  });
});
