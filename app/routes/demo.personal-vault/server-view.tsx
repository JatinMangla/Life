import { useEffect, useState } from 'react';
import {
  Badge,
  Card,
  DemoButton,
  EmptyState,
  Field,
  PageHeader,
  Row,
  Stack,
  useDemo,
} from '~/components/demo';
import { formatDate } from '~/utils/demo';
import { Preview } from './documents';
import { formatBytes } from './health';
import { UnlockCard } from './unlock';
import type { Doc, VaultApi } from './use-vault';
import { toHex } from './vault-crypto';
import type { Manifest } from './vault-crypto';
import styles from './personal-vault.module.css';

const short = (value: string) => `${value.slice(0, 120)}…`;

const Comparison = ({ vault, doc }: { vault: VaultApi; doc: Doc }) => {
  const [opened, setOpened] = useState<{ bytes: Uint8Array; manifest: Manifest }>();
  const [rejected, setRejected] = useState(false);
  const { toast } = useDemo();
  const { row } = doc;
  const { open } = vault;

  useEffect(() => {
    let live = true;
    void open(row).then(result => {
      if (live) setOpened(result);
    });
    return () => {
      live = false;
    };
    // The row identifies the file; `open` is rebuilt on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [row]);

  const tamper = async () => {
    if (!opened) return;
    const copy = row.ciphertext.slice();
    copy[0]! ^= 1;
    try {
      // The altered copy goes through the same path as a real open.
      await vault.open({ ...row, ciphertext: copy });
    } catch {
      setRejected(true);
      toast('Altered file rejected. Nothing was released.');
    }
  };

  return (
    <div className={styles.halves}>
      <Card title="In your browser" description="After unlocking" icon="unlock">
        <dl className={styles.facts}>
          <dt>File name</dt>
          <dd>{doc.filename}</dd>
          <dt>Tags</dt>
          <dd>{doc.tags.join(', ') || 'none'}</dd>
          <dt>Size</dt>
          <dd>{formatBytes(doc.plaintextSize)}</dd>
        </dl>
        {opened ? (
          <Preview bytes={opened.bytes} type={doc.contentType} />
        ) : (
          <p className={styles.sub}>Decrypting</p>
        )}
      </Card>
      <Card title="On the server" description="Everything it holds" icon="server">
        <dl className={styles.facts}>
          <dt>Object key (random)</dt>
          <dd className={styles.mono}>{row.objectKey}</dd>
          <dt>Stored size and date</dt>
          <dd>
            {row.sizeBytes} bytes, {formatDate(row.createdAt)}
          </dd>
          <dt>Encrypted metadata</dt>
          <dd className={styles.mono}>{short(row.encryptedMetadata)}</dd>
          <dt>Encrypted manifest</dt>
          <dd className={styles.mono}>{short(row.encryptedManifest)}</dd>
          <dt>File bytes (first 192, hex)</dt>
          <dd>
            <code className={styles.cipher} data-testid="ciphertext">
              {toHex(row.ciphertext.subarray(0, 192))}
            </code>
          </dd>
        </dl>
        <Row>
          <DemoButton icon="alert" onClick={tamper} disabled={!opened}>
            Flip one bit and decrypt
          </DemoButton>
        </Row>
        {rejected && (
          <p role="alert">
            <Badge tone="good" icon="shield">
              Rejected: the authentication tag did not match
            </Badge>
          </p>
        )}
      </Card>
    </div>
  );
};

export const ServerView = ({ vault }: { vault: VaultApi }) => {
  const [id, setId] = useState('');
  const docs = vault.docs;
  const doc = docs?.find(item => item.row.id === id) ?? docs?.[0];

  return (
    <Stack>
      <PageHeader
        title="What the server sees"
        description="The same file, readable on your side and as it is stored."
      />
      {!docs ? (
        <UnlockCard vault={vault} tour="server" />
      ) : !doc ? (
        <EmptyState title="No documents to compare. Add one on the Documents screen." />
      ) : (
        <>
          <Card data-tour="server">
            <Field label="Document">
              <select value={doc.row.id} onChange={event => setId(event.target.value)}>
                {docs.map(item => (
                  <option key={item.row.id} value={item.row.id}>
                    {item.filename}
                  </option>
                ))}
              </select>
            </Field>
            <p className={styles.sub}>
              The server can still tell how many files there are, roughly how big each one
              is and when it arrived. It cannot read names, tags, notes or contents.
            </p>
          </Card>
          <Comparison key={doc.row.id} vault={vault} doc={doc} />
        </>
      )}
    </Stack>
  );
};
