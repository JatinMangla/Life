import { useState } from 'react';
import type { FormEvent } from 'react';
import { Card, DemoButton, EmptyState, Field, PageHeader } from '~/components/demo';
import { people } from './data';
import { ranges, resolveRange, runTool, shotsFor, tools } from './engine';
import type { Args, CallResult, ParamName, ToolName } from './engine';
import { Thumbnails, ToolStep } from './shared';
import type { Store } from './shared';
import styles from './analytics.module.css';

export interface ToolRun {
  tool: ToolName;
  result?: CallResult;
}

const defaults = (today: string): Record<ParamName, string> => ({
  names: 'Priya, Kwame',
  person: 'priya',
  date: 'yesterday',
  range: 'last_week',
  status: 'pending',
  claim: 'CL-101',
  hours: '1.5',
  reason: 'Offline workshop',
  confirm: '',
  paths: shotsFor('priya', resolveRange(today, 'yesterday')!.from)
    .slice(0, 3)
    .map(shot => shot.path)
    .join('\n'),
  size: 'thumbnail',
});

const labels: Record<ParamName, string> = {
  names: 'Names, separated by commas',
  person: 'Person',
  date: 'Date',
  range: 'Range',
  status: 'Status',
  claim: 'Claim id',
  hours: 'Hours',
  reason: 'Reason',
  confirm: 'confirm=true',
  paths: 'Paths, one per line',
  size: 'Size',
};

const choices: Partial<Record<ParamName, readonly string[]>> = {
  date: ['yesterday', 'today'],
  range: ranges,
  status: ['pending', 'approved', 'rejected', 'all'],
  size: ['thumbnail', 'full'],
};

export const Tools = ({
  store,
  run,
  setRun,
}: {
  store: Store;
  run: ToolRun;
  setRun: (run: ToolRun) => void;
}) => {
  const [values, setValues] = useState(() => defaults(store.world.today));
  const tool = tools.find(item => item.name === run.tool)!;
  const params: readonly ParamName[] = tool.params;
  const areas = [...new Set(tools.map(item => item.area))];
  const set = (param: ParamName, value: string) => setValues({ ...values, [param]: value });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const args: Args = {};

    for (const param of params) {
      if (param === 'confirm') args.confirm = values.confirm === 'true';
      else if (param === 'hours') args.hours = Number(values.hours);
      else if (param === 'names' || param === 'paths') {
        args[param] = values[param]
          .split(param === 'paths' ? '\n' : ',')
          .map(item => item.trim())
          .filter(Boolean);
      } else args[param] = values[param];
    }

    const { result } = store.apply((world, now) => runTool(world, tool.name, args, now));
    setRun({ tool: tool.name, result });
  };

  return (
    <>
      <PageHeader
        title="Twelve tools"
        description="Four areas. Pick one, change the arguments and run it. There is no tool that approves, rejects or deletes."
      />

      <div className={styles.toolLayout}>
        <Card data-tour="tools" aria-label="Tool list">
          {areas.map(area => (
            <div key={area}>
              <h2 className={styles.area}>{area}</h2>
              <ul className={styles.toolList}>
                {tools
                  .filter(item => item.area === area)
                  .map(item => (
                    <li key={item.name}>
                      <button
                        type="button"
                        aria-pressed={item.name === run.tool}
                        onClick={() => setRun({ tool: item.name })}
                      >
                        <code>{item.name}</code>
                        <span>{item.summary}</span>
                      </button>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </Card>

        <div className={styles.column}>
          <Card title={tool.name} description={tool.summary} icon="terminal">
            <form className={styles.form} onSubmit={submit}>
              {params.map(param => {
                if (param === 'confirm') {
                  return (
                    <label key={param} className={styles.check}>
                      <input
                        type="checkbox"
                        checked={values.confirm === 'true'}
                        onChange={event => set('confirm', event.target.checked ? 'true' : '')}
                      />
                      {labels.confirm} (without it, nothing is written)
                    </label>
                  );
                }

                const options =
                  param === 'person'
                    ? people.map(item => ({ value: item.id, label: item.name }))
                    : choices[param]?.map(value => ({ value, label: value }));

                return (
                  <Field key={`${tool.name}-${param}`} label={labels[param]}>
                    {options ? (
                      <select
                        value={values[param]}
                        onChange={event => set(param, event.target.value)}
                      >
                        {options.map(option => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    ) : param === 'paths' ? (
                      <textarea
                        className={styles.mono}
                        value={values.paths}
                        onChange={event => set(param, event.target.value)}
                      />
                    ) : (
                      <input
                        value={values[param]}
                        inputMode={param === 'hours' ? 'decimal' : undefined}
                        onChange={event => set(param, event.target.value)}
                      />
                    )}
                  </Field>
                );
              })}
              {!params.length && <p className={styles.small}>This tool takes no arguments.</p>}
              <div>
                <DemoButton type="submit" variant="primary" icon="send">
                  Run tool
                </DemoButton>
              </div>
            </form>
          </Card>

          <Card title="Response" icon="file">
            {run.result ? (
              <div className={styles.column} role="status">
                <ToolStep
                  key={`${run.result.tool}-${store.world.audit.length}`}
                  call={run.result}
                  open
                />
                {!!run.result.images?.length && <Thumbnails images={run.result.images} />}
              </div>
            ) : (
              <EmptyState title="Run the tool to see its JSON result." icon="terminal" />
            )}
          </Card>
        </div>
      </div>
    </>
  );
};
