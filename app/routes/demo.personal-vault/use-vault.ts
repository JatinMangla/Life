import { useCallback, useEffect, useRef, useState } from 'react';
import { addDays } from '~/utils/demo';
import { DEMO_PASSPHRASE, DEMO_RECOVERY_CODE, SAMPLE_DOCS } from './data';
import {
  TAG_BYTES,
  changePassphrase,
  createVaultKeys,
  decryptMetadata,
  openFile,
  openVault,
  recoverVault,
  sealFile,
} from './vault-crypto';
import type { FileMetadata, KeyMaterial, StoredRow } from './vault-crypto';

/** The real app locks after 30 minutes without a touch or key press. */
const IDLE_LOCK_MS = 30 * 60 * 1000;

interface Vault {
  keys: KeyMaterial;
  rows: StoredRow[];
}

interface Session {
  key: CryptoKey;
  /** Decrypted index, by row id. Dropped on lock. */
  index: Record<string, FileMetadata>;
}

export interface Doc extends FileMetadata {
  row: StoredRow;
}

const SAMPLE_BYTES = SAMPLE_DOCS.reduce(
  (sum, doc) => sum + new TextEncoder().encode(doc.content).length + TAG_BYTES,
  0
);

async function createSampleVault(today: string): Promise<Vault> {
  const { keys, dataKey } = await createVaultKeys(DEMO_PASSPHRASE, DEMO_RECOVERY_CODE);
  const rows = await Promise.all(
    SAMPLE_DOCS.map(({ age, content, ...metadata }) =>
      sealFile(
        new TextEncoder().encode(content),
        metadata,
        dataKey,
        addDays(today, -age)
      )
    )
  );

  return { keys, rows };
}

/**
 * The vault lives here, above the shell's screens. It is built on first use so
 * that no crypto runs during rendering, and nothing is ever persisted.
 */
export function useVault(today: string) {
  const [vault, setVault] = useState<Vault>();
  const [session, setSession] = useState<Session>();
  const [passphrase, setPassphrase] = useState(DEMO_PASSPHRASE);
  const vaultRef = useRef<Promise<Vault> | undefined>(undefined);

  const load = useCallback(() => {
    if (!vaultRef.current) {
      const created = createSampleVault(today);
      vaultRef.current = created;
      void created.then(value => {
        if (vaultRef.current === created) setVault(value);
      });
    }

    return vaultRef.current;
  }, [today]);

  const save = useCallback((next: Vault) => {
    vaultRef.current = Promise.resolve(next);
    setVault(next);
  }, []);

  const lock = useCallback(() => setSession(undefined), []);

  const unlock = async (secret: string) => {
    const pending = load();
    const { keys, rows } = await pending;
    const key = await openVault(secret, keys);
    const entries = await Promise.all(
      rows.map(async row => [
        row.id,
        await decryptMetadata<FileMetadata>(row.encryptedMetadata, key),
      ])
    );

    // A reset while deriving must not reopen the old vault.
    if (vaultRef.current === pending) {
      setSession({ key, index: Object.fromEntries(entries) });
    }
  };

  const upload = async (
    bytes: Uint8Array,
    metadata: Omit<FileMetadata, 'plaintextSize'>
  ) => {
    if (!session || !vaultRef.current) throw new Error('Unlock the vault first.');
    const row = await sealFile(bytes, metadata, session.key, today);
    const current = await vaultRef.current;
    save({ ...current, rows: [row, ...current.rows] });
    setSession(
      open =>
        open && {
          ...open,
          index: {
            ...open.index,
            [row.id]: { ...metadata, plaintextSize: bytes.length },
          },
        }
    );

    return row;
  };

  const open = (row: StoredRow) => {
    if (!session) throw new Error('Unlock the vault first.');
    return openFile(row, session.key);
  };

  const remove = async (id: string) => {
    if (!vaultRef.current) return;
    const current = await vaultRef.current;
    save({ ...current, rows: current.rows.filter(row => row.id !== id) });
  };

  const change = async (currentSecret: string, next: string) => {
    const current = await load();
    const keys = await changePassphrase(currentSecret, next, current.keys);
    const latest = await vaultRef.current!;
    save({ ...latest, keys });
    setPassphrase(next);

    return { before: current.keys.passphraseWrappedKey, after: keys.passphraseWrappedKey };
  };

  const recover = async (code: string, next: string) => {
    const current = await load();
    const keys = await recoverVault(code, next, current.keys);
    save({ ...(await vaultRef.current!), keys });
    setPassphrase(next);
    await unlock(next);
  };

  const reset = () => {
    vaultRef.current = undefined;
    setVault(undefined);
    setSession(undefined);
    setPassphrase(DEMO_PASSPHRASE);
  };

  useEffect(() => {
    if (!session) return;
    let last = Date.now();
    let timer = setTimeout(lock, IDLE_LOCK_MS);
    const touch = () => {
      last = Date.now();
      clearTimeout(timer);
      timer = setTimeout(lock, IDLE_LOCK_MS);
    };
    // Phones freeze timers in the background, so the clock decides on return.
    const check = () => {
      if (Date.now() - last >= IDLE_LOCK_MS) lock();
    };

    window.addEventListener('pointerdown', touch);
    window.addEventListener('keydown', touch);
    document.addEventListener('visibilitychange', check);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointerdown', touch);
      window.removeEventListener('keydown', touch);
      document.removeEventListener('visibilitychange', check);
    };
  }, [session, lock]);

  const rows = vault?.rows;
  const docs: Doc[] | undefined =
    session &&
    rows
      ?.filter(row => session.index[row.id])
      .map(row => ({ ...session.index[row.id]!, row }));

  return {
    keys: vault?.keys,
    docs,
    unlocked: !!session,
    passphrase,
    count: rows?.length ?? SAMPLE_DOCS.length,
    storedBytes: rows?.reduce((sum, row) => sum + row.sizeBytes, 0) ?? SAMPLE_BYTES,
    unlock,
    lock,
    upload,
    open,
    remove,
    change,
    recover,
    reset,
  };
}

export type VaultApi = ReturnType<typeof useVault>;
