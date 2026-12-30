import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  Badge,
  Card,
  DemoButton,
  Field,
  Modal,
  Row,
  Stack,
  useDemo,
} from '~/components/demo';
import { DEMO_RECOVERY_CODE, SUGGESTED_PASSPHRASE } from './data';
import type { VaultApi } from './use-vault';
import styles from './personal-vault.module.css';

export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong.';

/** The locked state: the key is never stored, so the passphrase opens it. */
export const UnlockCard = ({ vault, tour }: { vault: VaultApi; tour?: string }) => {
  const { toast } = useDemo();
  // `undefined` follows the current demo passphrase until the visitor types.
  const [typed, setTyped] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [recovering, setRecovering] = useState(false);
  const [code, setCode] = useState(DEMO_RECOVERY_CODE);
  const [next, setNext] = useState(SUGGESTED_PASSPHRASE);
  const [recoverError, setRecoverError] = useState('');
  const value = typed ?? vault.passphrase;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await vault.unlock(value);
      toast('Vault unlocked. File names were decrypted in this browser.');
    } catch (problem) {
      setError(errorText(problem));
    } finally {
      setBusy(false);
    }
  };

  const recover = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setRecoverError('');
    try {
      await vault.recover(code, next);
      setRecovering(false);
      toast('Recovered. New passphrase set, no file re-encrypted.');
    } catch (problem) {
      setRecoverError(errorText(problem));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      title="Vault locked"
      description="Your passphrase decrypts your files in this browser. It is never sent to the server."
      icon="lock"
      className={styles.narrow}
      data-tour={tour}
    >
      <div className={styles.secret}>
        <span>Demo passphrase</span>
        <code>{vault.passphrase}</code>
        <span>Do not type a real password anywhere in this demo.</span>
      </div>
      <form onSubmit={submit}>
        <Stack>
          <Field label="Passphrase">
            <input
              type="text"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={value}
              onChange={event => setTyped(event.target.value)}
              required
            />
          </Field>
          {!!error && (
            <p role="alert">
              <Badge tone="bad" icon="alert">
                {error}
              </Badge>
            </p>
          )}
          <Row>
            <DemoButton type="submit" variant="primary" icon="unlock" busy={busy}>
              {busy ? 'Deriving key' : 'Unlock'}
            </DemoButton>
            <DemoButton variant="ghost" onClick={() => setRecovering(true)}>
              Forgot passphrase?
            </DemoButton>
          </Row>
        </Stack>
      </form>
      <Modal
        open={recovering}
        title="Recover with the recovery code"
        onClose={() => setRecovering(false)}
      >
        <form onSubmit={recover}>
          <Stack>
            <p>
              The code opens the same data key, then you choose a new passphrase. Files
              are not re-encrypted. The demo code is filled in for you.
            </p>
            <Field label="Recovery code">
              <input
                value={code}
                onChange={event => setCode(event.target.value)}
                autoComplete="off"
                spellCheck={false}
                required
              />
            </Field>
            <Field
              label="New demo passphrase"
              hint="At least 12 characters. Not a real one."
            >
              <input
                value={next}
                onChange={event => setNext(event.target.value)}
                autoComplete="off"
                spellCheck={false}
                required
              />
            </Field>
            {!!recoverError && (
              <p role="alert">
                <Badge tone="bad" icon="alert">
                  {recoverError}
                </Badge>
              </p>
            )}
            <Row>
              <DemoButton type="submit" variant="primary" busy={busy}>
                Recover and set passphrase
              </DemoButton>
            </Row>
          </Stack>
        </form>
      </Modal>
    </Card>
  );
};
