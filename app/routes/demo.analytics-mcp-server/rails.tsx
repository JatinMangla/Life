import { useState } from 'react';
import { Badge, Card, DemoButton, Grid, Meter, PageHeader, Row } from '~/components/demo';
import { formatDate } from '~/utils/demo';
import { signedIn, teamLead } from './data';
import {
  BATCH_CAP,
  BUDGET_BYTES,
  megabytes,
  resolveRange,
  runTool,
  startupCheck,
} from './engine';
import type { Args, CallResult, Config, ToolName } from './engine';
import { samplePaths } from './script';
import { Thumbnails, ToolStep } from './shared';
import type { Store } from './shared';
import styles from './analytics.module.css';

export interface RailResults {
  write?: CallResult;
  fetch?: CallResult;
  cache?: CallResult;
  cacheCaller?: string;
}

const claim = { date: 'yesterday', hours: 1, reason: 'Phone call with a client' };

const configLabels: Record<keyof Config, string> = {
  serverless: 'Running on serverless',
  durableStore: 'Durable state store configured',
  production: 'Production',
  fixedUrl: 'Fixed public URL set',
};

export const Rails = ({
  store,
  results,
  setResults,
  config,
  setConfig,
}: {
  store: Store;
  results: RailResults;
  setResults: (results: RailResults) => void;
  config: Config;
  setConfig: (config: Config) => void;
}) => {
  const [chosen, setChosen] = useState<'all' | 'none'>('all');
  const call = (tool: ToolName, args: Args, caller?: string) =>
    store.apply((world, now) => runTool(world, tool, args, now, caller)).result;
  const fetchShots = (paths: string[], size: string) =>
    setResults({ ...results, fetch: call('shots_fetch', { paths, size }) });
  const problems = startupCheck(config);
  const paths = samplePaths(store.world.today);
  const fetched = results.fetch;
  const skipped = (fetched?.data.skipped ?? []) as { path: string; reason: string }[];
  const sent = fetched?.images?.reduce((sum, image) => sum + image.bytes, 0) ?? 0;
  const writeDate = resolveRange(store.world.today, claim.date)!.from;

  return (
    <>
      <PageHeader
        title="Safety rails"
        description="The limits live in the tools, not in a prompt. Try to get past them."
      />

      <Grid min={340} className={styles.top}>
        <Card
          data-tour="dryrun"
          icon="shield"
          title="Writes are dry runs"
          description={`Submit ${claim.hours} hour for ${formatDate(writeDate)}. Nothing is written without confirm=true.`}
        >
          <Row>
            <DemoButton
              variant="primary"
              onClick={() => setResults({ ...results, write: call('claims_submit', claim) })}
            >
              Call without confirm
            </DemoButton>
            <DemoButton
              disabled={results.write?.outcome !== 'dry run'}
              onClick={() =>
                setResults({
                  ...results,
                  write: call('claims_submit', { ...claim, confirm: true }),
                })
              }
            >
              Confirm the write
            </DemoButton>
          </Row>
          <p className={styles.small}>Claims on record: {store.world.claims.length}</p>
          {!!results.write && <ToolStep call={results.write} />}
        </Card>

        <Card
          icon="lock"
          title="A cache that cannot leak"
          description="The member list is cached for 90 seconds per caller, never per organisation."
        >
          <Row>
            <DemoButton
              onClick={() =>
                setResults({
                  ...results,
                  cache: call('people_list', {}, signedIn),
                  cacheCaller: 'Maren Holt, studio manager',
                })
              }
            >
              List as manager
            </DemoButton>
            <DemoButton
              onClick={() =>
                setResults({
                  ...results,
                  cache: call('people_list', {}, teamLead),
                  cacheCaller: 'Ines Duarte, web team lead',
                })
              }
            >
              List as team lead
            </DemoButton>
          </Row>
          {results.cache ? (
            <div className={styles.column} role="status">
              <p>
                {results.cacheCaller} sees <strong>{String(results.cache.data.total)}</strong>{' '}
                people. <Badge>cache {results.cache.cache}</Badge>
              </p>
              <ToolStep call={results.cache} />
            </div>
          ) : (
            <p className={styles.small}>
              Call twice as one person to see a cache hit, then switch.
            </p>
          )}
        </Card>
      </Grid>

      <Card
        icon="image"
        title="No fetch-all for screenshots"
        description={`Explicit paths only, at most ${BATCH_CAP} at a time, thumbnails by default, and responses stop at 3.5 MB.`}
      >
        <Row>
          <label className={styles.check}>
            <input
              type="radio"
              name="paths"
              checked={chosen === 'all'}
              onChange={() => setChosen('all')}
            />
            Ask for all {paths.length} paths from one afternoon
          </label>
          <label className={styles.check}>
            <input
              type="radio"
              name="paths"
              checked={chosen === 'none'}
              onChange={() => setChosen('none')}
            />
            Give no paths
          </label>
        </Row>
        <Row>
          <DemoButton
            variant="primary"
            onClick={() => fetchShots(chosen === 'all' ? paths : [], 'thumbnail')}
          >
            Fetch thumbnails
          </DemoButton>
          <DemoButton onClick={() => fetchShots(chosen === 'all' ? paths : [], 'full')}>
            Fetch full size
          </DemoButton>
        </Row>

        {!!fetched && (
          <div className={styles.column} role="status">
            {fetched.outcome === 'refused' ? (
              <p className={styles.notice}>{String(fetched.data.error)}</p>
            ) : (
              <>
                <Meter
                  label="Response budget used"
                  value={sent}
                  max={BUDGET_BYTES}
                  text={`${megabytes(sent)} of 3.5 MB`}
                  tone={skipped.length ? 'warn' : 'good'}
                />
                <p>
                  Returned {fetched.images?.length ?? 0}, skipped {skipped.length}.
                </p>
                {!!skipped.length && (
                  <ul className={styles.skipped} aria-label="Skipped paths">
                    {skipped.map(item => (
                      <li key={item.path}>
                        <code>{item.path}</code>
                        <Badge tone="warn">{item.reason}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
                {!!fetched.images && <Thumbnails images={fetched.images} />}
              </>
            )}
            <ToolStep call={fetched} />
          </div>
        )}
      </Card>

      <Card
        icon="server"
        title="Refuses unsafe configuration"
        description="Change the settings and watch whether the server would start."
      >
        <Row>
          {(Object.keys(configLabels) as (keyof Config)[]).map(key => (
            <label key={key} className={styles.check}>
              <input
                type="checkbox"
                checked={config[key]}
                onChange={event => setConfig({ ...config, [key]: event.target.checked })}
              />
              {configLabels[key]}
            </label>
          ))}
        </Row>
        <div role="status" className={styles.column}>
          <Row>
            <Badge tone={problems.length ? 'bad' : 'good'} icon={problems.length ? 'x' : 'check'}>
              {problems.length ? 'Start-up aborted' : 'Server starts'}
            </Badge>
          </Row>
          {problems.map(problem => (
            <p key={problem} className={styles.small}>
              {problem}
            </p>
          ))}
        </div>
      </Card>
    </>
  );
};
