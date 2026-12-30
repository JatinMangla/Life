import { useState } from 'react';
import { Badge, Card, DemoButton, PageHeader, Row, useDemo } from '~/components/demo';
import {
  exchangeCode,
  grantConsent,
  randomId,
  registerClient,
  s256,
  startAuthorisation,
} from './oauth';
import { Json } from './shared';
import type { Store } from './shared';
import styles from './analytics.module.css';

export interface Flow {
  clientId?: string;
  txn?: string;
  verifier?: string;
  challenge?: string;
  code?: string;
  token?: string;
  refresh?: string;
  replay?: string;
  notice?: string;
}

const steps = ['Register the client', 'Start authorisation', 'Consent', 'Exchange the code'];

export const Connect = ({
  store,
  flow,
  setFlow,
}: {
  store: Store;
  flow: Flow;
  setFlow: (flow: Flow) => void;
}) => {
  const { toast, go } = useDemo();
  const [busy, setBusy] = useState(false);
  const done = flow.token ? 4 : flow.code ? 3 : flow.txn ? 2 : flow.clientId ? 1 : 0;

  const register = () => {
    const clientId = `cl_${randomId(8)}`;
    store.apply(world => ({ world: registerClient(world, clientId) }));
    setFlow({ clientId });
    toast('Client registered.');
  };

  const start = async () => {
    setBusy(true);
    const verifier = randomId(32);
    const challenge = await s256(verifier);
    const txn = randomId(9);
    store.apply((world, now) => ({ world: startAuthorisation(world, txn, challenge, now) }));
    setFlow({ clientId: flow.clientId, txn, verifier, challenge });
    setBusy(false);
  };

  const consent = () => {
    const code = `ac_${randomId(12)}`;
    const { ok } = store.apply((world, now) => grantConsent(world, flow.txn!, code, now));

    if (!ok) {
      setFlow({ clientId: flow.clientId, notice: 'That request expired. Start again.' });
      return;
    }
    setFlow({ ...flow, code });
    toast('Access allowed. An authorisation code was issued.');
  };

  const deny = () => {
    store.apply(world => {
      const keys = { ...world.keys };
      delete keys[`pending:${flow.txn}`];
      return { world: { ...world, keys } };
    });
    setFlow({ clientId: flow.clientId, notice: 'Access denied. No code or token was issued.' });
  };

  const redeem = async (replay: boolean) => {
    setBusy(true);
    const challenge = await s256(flow.verifier!);
    const token = `at_${randomId(12)}`;
    const refresh = `rt_${randomId(12)}`;
    const result = store.apply((world, now) =>
      exchangeCode(world, { code: flow.code!, challenge, token, refresh }, now)
    );
    setBusy(false);

    if (replay) {
      setFlow({ ...flow, replay: result.error });
      toast('Second redemption refused.');
    } else if (result.ok) {
      setFlow({ ...flow, token, refresh });
      toast('Connected. Access token issued.');
    } else {
      setFlow({ clientId: flow.clientId, notice: result.error });
    }
  };

  return (
    <>
      <PageHeader
        title="Connect Claude"
        description="The sign-in a connector goes through: OAuth 2.1 with dynamic registration and PKCE. The values are generated in your browser."
        actions={
          <DemoButton icon="refresh" onClick={() => setFlow({})} disabled={!done && !flow.notice}>
            Start again
          </DemoButton>
        }
      />

      <ol className={styles.progress} aria-label="Sign-in progress">
        {steps.map((label, index) => (
          <li key={label} data-state={index < done ? 'done' : index === done ? 'now' : 'next'}>
            <span>{index + 1}</span>
            {label}
            <em>{index < done ? 'Done' : index === done ? 'Next' : 'Waiting'}</em>
          </li>
        ))}
      </ol>

      {!!flow.notice && (
        <p className={styles.notice} role="alert">
          {flow.notice}
        </p>
      )}

      <Card
        data-tour="connect"
        icon="key"
        title={done === 4 ? 'Connected' : steps[done]!}
        description={
          [
            'The connector registers itself and receives a client id. No one types a secret.',
            'The connector makes a random code verifier and sends only its SHA-256 hash.',
            'The server checks your sign-in with the product. In this demo you are already signed in as Maren Holt.',
            'The connector swaps the one-time code for a token by proving it holds the verifier.',
            'Every tool call now runs with your permissions in the product, and no more.',
          ][done]
        }
      >
        <Row>
          {done === 0 && (
            <DemoButton variant="primary" onClick={register}>
              Register client
            </DemoButton>
          )}
          {done === 1 && (
            <DemoButton variant="primary" busy={busy} onClick={start}>
              Start authorisation
            </DemoButton>
          )}
          {done === 2 && (
            <>
              <DemoButton variant="primary" icon="check" onClick={consent}>
                Sign in and allow access
              </DemoButton>
              <DemoButton onClick={deny}>Deny</DemoButton>
            </>
          )}
          {done === 3 && (
            <DemoButton variant="primary" busy={busy} onClick={() => redeem(false)}>
              Exchange code for token
            </DemoButton>
          )}
          {done === 4 && (
            <>
              <DemoButton variant="primary" busy={busy} onClick={() => redeem(true)}>
                Redeem the same code again
              </DemoButton>
              <DemoButton icon="database" onClick={() => go('state')}>
                See the stored keys
              </DemoButton>
            </>
          )}
        </Row>

        {!!flow.replay && (
          <div className={styles.notice} role="alert">
            <Badge tone="bad">Refused</Badge>
            <p>{flow.replay}</p>
            <p className={styles.small}>
              The code is read and deleted in one operation (GETDEL), so it works once.
            </p>
          </div>
        )}

        {done > 0 && (
          <Json
            label="Values so far"
            value={{
              client_id: flow.clientId,
              code_verifier: flow.verifier,
              code_challenge: flow.challenge,
              code_challenge_method: flow.challenge ? 'S256' : undefined,
              code: flow.code,
              access_token: flow.token,
              refresh_token: flow.refresh,
            }}
          />
        )}
      </Card>
    </>
  );
};
