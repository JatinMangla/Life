import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  Badge,
  Card,
  DemoButton,
  Field,
  PageHeader,
  Row,
  Stack,
  useDemo,
} from '~/components/demo';
import { DEMO_RECOVERY_CODE, SUGGESTED_PASSPHRASE, DEMO_PASSPHRASE } from './data';
import { errorText } from './unlock';
import type { VaultApi } from './use-vault';
import { PBKDF2_ITERATIONS } from './vault-crypto';
import styles from './personal-vault.module.css';

const THREATS: [string, boolean, string][] = [
  [
    'Someone reads the storage or database',
    true,
    'They see ciphertext, sizes and dates. No names and no contents.',
  ],
  [
    'A stored file is altered',
    true,
    'Decryption fails loudly. Nothing partial or wrong is shown.',
  ],
  [
    'A phone is left unlocked on a table',
    true,
    'The vault locks after 30 minutes without a touch or key press.',
  ],
  [
    'Your device or browser is compromised',
    false,
    'Malware on the device can read what you read.',
  ],
  [
    'The site serves altered code',
    false,
    'A web app trusts the code it loads. A content security policy narrows this but cannot remove it.',
  ],
  [
    'Passphrase and recovery code are both lost',
    false,
    'The documents are gone for good. Nobody can reset them.',
  ],
];

const ChangeForm = ({ vault }: { vault: VaultApi }) => {
  const { toast } = useDemo();
  const [current, setCurrent] = useState<string>();
  const [next, setNext] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [wraps, setWraps] = useState<{ before: string; after: string }>();
  const currentValue = current ?? vault.passphrase;
  const nextValue =
    next ??
    (vault.passphrase === DEMO_PASSPHRASE ? SUGGESTED_PASSPHRASE : DEMO_PASSPHRASE);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setWraps(undefined);
    try {
      setWraps(await vault.change(currentValue, nextValue));
      setCurrent(undefined);
      setNext(undefined);
      toast('Passphrase changed. Your recovery code still works.');
    } catch (problem) {
      setError(errorText(problem));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      title="Change passphrase"
      description="Only the wrapped data key changes. No file is re-encrypted."
      icon="key"
    >
      <form onSubmit={submit}>
        <Stack>
          <Field label="Current passphrase">
            <input
              value={currentValue}
              onChange={event => setCurrent(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              required
            />
          </Field>
          <Field
            label="New passphrase"
            hint="At least 12 characters. It will be shown on the lock screen, so do not use a real one."
          >
            <input
              value={nextValue}
              onChange={event => setNext(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              required
            />
          </Field>
          <Row>
            <DemoButton type="submit" variant="primary" busy={busy}>
              Change passphrase
            </DemoButton>
          </Row>
          {!!error && (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          )}
        </Stack>
      </form>
      {wraps && (
        <dl className={styles.facts}>
          <dt>Wrapped key before</dt>
          <dd className={styles.mono}>{wraps.before}</dd>
          <dt>Wrapped key after</dt>
          <dd className={styles.mono}>{wraps.after}</dd>
        </dl>
      )}
    </Card>
  );
};

export const Security = ({ vault }: { vault: VaultApi }) => {
  const [shown, setShown] = useState(false);

  return (
    <Stack>
      <PageHeader
        title="Security"
        description="What the encryption protects against, what it does not, and how to get back in."
      />
      <Card title="Threat model in plain words" icon="shield" data-tour="threat">
        <ul className={styles.list}>
          {THREATS.map(([threat, covered, detail]) => (
            <li key={threat} className={styles.item}>
              <div className={styles.itemText}>
                <p className={styles.itemName}>{threat}</p>
                <p className={styles.sub}>{detail}</p>
              </div>
              <Badge tone={covered ? 'good' : 'warn'} icon={covered ? 'check' : 'alert'}>
                {covered ? 'Protected' : 'Not protected'}
              </Badge>
            </li>
          ))}
        </ul>
      </Card>
      <div className={styles.halves}>
        <ChangeForm vault={vault} />
        <Stack>
          <Card
            title="Recovery code"
            description="The real vault shows it once, at setup, and cannot show it again. This is the demo's code."
            icon="lock"
          >
            {shown ? (
              <code className={styles.recovery}>{DEMO_RECOVERY_CODE}</code>
            ) : (
              <code className={styles.recovery}>•••••-•••••-•••••-•••••</code>
            )}
            <Row>
              <DemoButton aria-pressed={shown} onClick={() => setShown(value => !value)}>
                {shown ? 'Hide code' : 'Show demo code'}
              </DemoButton>
              {vault.unlocked && (
                <DemoButton icon="lock" onClick={vault.lock}>
                  Lock the vault
                </DemoButton>
              )}
            </Row>
            <p className={styles.sub}>
              To try it, lock the vault and choose &ldquo;Forgot passphrase?&rdquo;.
            </p>
          </Card>
          <Card title="How the keys work" icon="info">
            <dl className={styles.facts}>
              <dt>Key derivation</dt>
              <dd>
                PBKDF2-SHA256, {PBKDF2_ITERATIONS.toLocaleString('en-GB')} iterations,
                random salt
              </dd>
              <dt>Encryption</dt>
              <dd>AES-256-GCM, 4 MB chunks, fresh IV per chunk</dd>
              <dt>Data key</dt>
              <dd>
                Random, stored only wrapped: once by the passphrase, once by the recovery
                code. Held in memory, not extractable.
              </dd>
              {vault.keys && (
                <>
                  <dt>Wrapped by passphrase (as stored)</dt>
                  <dd className={styles.mono}>{vault.keys.passphraseWrappedKey}</dd>
                </>
              )}
            </dl>
          </Card>
        </Stack>
      </div>
    </Stack>
  );
};
