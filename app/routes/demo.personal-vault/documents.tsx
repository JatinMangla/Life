import { useEffect, useState } from 'react';
import type { DragEvent, FormEvent } from 'react';
import {
  Badge,
  Card,
  DemoButton,
  DemoIcon,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Row,
  Segmented,
  Stack,
  useDemo,
} from '~/components/demo';
import { formatDate } from '~/utils/demo';
import { MAX_UPLOAD_BYTES, SAMPLE_NOTE, TAGS } from './data';
import { formatBytes } from './health';
import { UnlockCard, errorText } from './unlock';
import type { Doc, VaultApi } from './use-vault';
import { toHex } from './vault-crypto';
import type { StoredRow } from './vault-crypto';
import styles from './personal-vault.module.css';

export const isText = (type: string) =>
  type.startsWith('text/') || type === 'application/json';

function saveToDisk(bytes: Uint8Array, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Some browsers read the blob after click() returns, so revoke later.
  setTimeout(() => URL.revokeObjectURL(url), 40_000);
}

/** Decrypted contents, held only while this is mounted. */
export const Preview = ({ bytes, type }: { bytes: Uint8Array; type: string }) => {
  const [url, setUrl] = useState('');
  const image = type.startsWith('image/');

  useEffect(() => {
    if (!image) return;
    const next = URL.createObjectURL(new Blob([bytes as BlobPart], { type }));
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [bytes, type, image]);

  if (image) {
    return url ? (
      <img className={styles.previewImage} src={url} alt="Decrypted file preview" />
    ) : null;
  }

  if (isText(type)) {
    return (
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrollable region
      <pre className={styles.plain} tabIndex={0}>
        {new TextDecoder().decode(bytes.subarray(0, 4000))}
      </pre>
    );
  }

  return <p>Decrypted {formatBytes(bytes.length)}. Download it to view this file type.</p>;
};

const Uploader = ({
  vault,
  onStored,
}: {
  vault: VaultApi;
  onStored: (row: StoredRow) => void;
}) => {
  const { toast } = useDemo();
  const [mode, setMode] = useState<'file' | 'note'>('file');
  const [tag, setTag] = useState<string>('home');
  const [name, setName] = useState('Household note.txt');
  const [note, setNote] = useState(SAMPLE_NOTE);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);

  const store = async (bytes: Uint8Array, filename: string, type: string) => {
    const row = await vault.upload(bytes, {
      filename,
      contentType: type,
      tags: [tag],
      notes: '',
    });
    onStored(row);
    toast(`Encrypted and stored ${filename}.`);
  };

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await task();
    } catch (problem) {
      setError(errorText(problem));
    } finally {
      setBusy(false);
    }
  };

  const takeFile = (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      setError(
        `${file.name} is ${formatBytes(file.size)}. This demo stops at 5 MB (the real vault accepts 100 MB per file).`
      );
      return;
    }
    void run(async () =>
      store(
        new Uint8Array(await file.arrayBuffer()),
        file.name,
        file.type || 'application/octet-stream'
      )
    );
  };

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    takeFile(event.dataTransfer.files[0]);
  };

  const submitNote = (event: FormEvent) => {
    event.preventDefault();
    const filename = name.trim() || 'Note.txt';
    void run(() => store(new TextEncoder().encode(note), filename, 'text/plain'));
  };

  return (
    <Card
      title="Add a document"
      description="Encrypted in this browser. Nothing is uploaded or saved: it is gone when you close the page."
      icon="upload"
      data-tour="documents"
    >
      <Segmented
        label="Source"
        value={mode}
        onChange={setMode}
        items={[
          { id: 'file', label: 'Choose a file' },
          { id: 'note', label: 'Write a note' },
        ]}
      />
      <Field label="Tag">
        <select value={tag} onChange={event => setTag(event.target.value)}>
          {TAGS.map(item => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </Field>
      {mode === 'file' ? (
        <label
          className={styles.drop}
          data-over={over}
          onDragOver={event => {
            event.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={drop}
        >
          <DemoIcon name="upload" size={22} />
          <span>{busy ? 'Encrypting' : 'Choose a file or drop it here (up to 5 MB)'}</span>
          <input
            type="file"
            disabled={busy}
            onChange={event => {
              takeFile(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
        </label>
      ) : (
        <form onSubmit={submitNote}>
          <Stack>
            <Field label="File name">
              <input value={name} onChange={event => setName(event.target.value)} />
            </Field>
            <Field label="Note">
              <textarea
                rows={4}
                value={note}
                onChange={event => setNote(event.target.value)}
              />
            </Field>
            <Row>
              <DemoButton type="submit" variant="primary" icon="lock" busy={busy}>
                Encrypt and store
              </DemoButton>
            </Row>
          </Stack>
        </form>
      )}
      {!!error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </Card>
  );
};

export const Documents = ({ vault }: { vault: VaultApi }) => {
  const { go, toast } = useDemo();
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState<string>('all');
  const [stored, setStored] = useState<StoredRow>();
  const [opened, setOpened] = useState<{ doc: Doc; bytes: Uint8Array }>();
  const [deleting, setDeleting] = useState<Doc>();
  const [busyId, setBusyId] = useState('');
  const docs = vault.docs;

  const header = (
    <PageHeader
      title="Documents"
      description={
        docs
          ? `${docs.length} documents, ${formatBytes(vault.storedBytes)} stored as ciphertext.`
          : `${vault.count} documents. Their names are encrypted until you unlock.`
      }
      actions={
        docs && (
          <DemoButton icon="lock" onClick={vault.lock}>
            Lock
          </DemoButton>
        )
      }
    />
  );

  if (!docs) {
    return (
      <Stack>
        {header}
        <UnlockCard vault={vault} tour="documents" />
      </Stack>
    );
  }

  const needle = query.trim().toLowerCase();
  const visible = docs.filter(
    doc =>
      (tag === 'all' || doc.tags.includes(tag)) &&
      [doc.filename, doc.notes, ...doc.tags].join(' ').toLowerCase().includes(needle)
  );
  const fresh = stored && docs.find(doc => doc.row.id === stored.id);

  const decrypt = async (doc: Doc, action: 'open' | 'download') => {
    setBusyId(doc.row.id);
    try {
      const { bytes } = await vault.open(doc.row);
      if (action === 'open') setOpened({ doc, bytes });
      else {
        saveToDisk(bytes, doc.filename, doc.contentType);
        toast(`Decrypted ${doc.filename} and saved it to your device.`);
      }
    } catch (problem) {
      toast(errorText(problem));
    } finally {
      setBusyId('');
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    await vault.remove(deleting.row.id);
    toast(`Deleted ${deleting.filename}.`);
    setDeleting(undefined);
  };

  return (
    <Stack>
      {header}
      <div className={styles.split}>
        <Card title="Your files" icon="folder">
          <Field label="Search file names, tags and notes">
            <input
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
            />
          </Field>
          <Segmented
            label="Filter by tag"
            value={tag}
            onChange={setTag}
            items={[
              { id: 'all', label: 'All', count: docs.length },
              ...TAGS.map(item => ({
                id: item as string,
                label: item[0]!.toUpperCase() + item.slice(1),
                count: docs.filter(doc => doc.tags.includes(item)).length,
              })),
            ]}
          />
          {visible.length ? (
            <ul className={styles.list}>
              {visible.map(doc => (
                <li key={doc.row.id} className={styles.item}>
                  <div className={styles.itemText}>
                    <p className={styles.itemName}>{doc.filename}</p>
                    <p className={styles.sub}>
                      {formatBytes(doc.plaintextSize)}, added{' '}
                      {formatDate(doc.row.createdAt)}
                      {doc.notes ? `. ${doc.notes}` : ''}
                    </p>
                    <Row>
                      {doc.tags.map(item => (
                        <Badge key={item}>{item}</Badge>
                      ))}
                    </Row>
                  </div>
                  <Row>
                    <DemoButton
                      busy={busyId === doc.row.id}
                      aria-label={`Open ${doc.filename}`}
                      onClick={() => decrypt(doc, 'open')}
                    >
                      Open
                    </DemoButton>
                    <DemoButton
                      variant="ghost"
                      icon="download"
                      aria-label={`Download ${doc.filename}`}
                      onClick={() => decrypt(doc, 'download')}
                    />
                    <DemoButton
                      variant="ghost"
                      icon="trash"
                      aria-label={`Delete ${doc.filename}`}
                      onClick={() => setDeleting(doc)}
                    />
                  </Row>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No documents match that search." icon="search">
              <DemoButton
                onClick={() => {
                  setQuery('');
                  setTag('all');
                }}
              >
                Clear filters
              </DemoButton>
            </EmptyState>
          )}
        </Card>
        <Stack>
          <Uploader vault={vault} onStored={setStored} />
          {stored && fresh && (
            <Card title="What was just stored" description={fresh.filename} icon="server">
              <p className={styles.sub}>
                {formatBytes(fresh.plaintextSize)} became {formatBytes(stored.sizeBytes)}{' '}
                of ciphertext, including a 16-byte authentication tag per 4 MB chunk.
              </p>
              <code className={styles.cipher}>
                {toHex(stored.ciphertext.subarray(0, 96))}
              </code>
              <Row>
                <DemoButton icon="arrow" onClick={() => go('server')}>
                  Compare with the server view
                </DemoButton>
              </Row>
            </Card>
          )}
        </Stack>
      </div>
      <Modal
        open={!!opened}
        title={opened?.doc.filename ?? ''}
        onClose={() => setOpened(undefined)}
      >
        {opened && (
          <>
            <p className={styles.sub}>Decrypted in this browser just now.</p>
            <Preview bytes={opened.bytes} type={opened.doc.contentType} />
          </>
        )}
      </Modal>
      <Modal
        open={!!deleting}
        title="Delete document?"
        onClose={() => setDeleting(undefined)}
        footer={
          <>
            <DemoButton onClick={() => setDeleting(undefined)}>Cancel</DemoButton>
            <DemoButton variant="danger" icon="trash" onClick={confirmDelete}>
              Delete
            </DemoButton>
          </>
        }
      >
        <p>Delete {deleting?.filename}? This cannot be undone.</p>
      </Modal>
    </Stack>
  );
};
