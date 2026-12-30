import { useEffect, useState } from 'react';
import { DemoButton, DemoShell } from '~/components/demo';
import type { DemoNavItem, TourStep } from '~/components/demo';
import { Backups, stepsFor } from './backups';
import type { BackupState, RunKind } from './backups';
import { SNAPSHOTS } from './data';
import { Documents } from './documents';
import { gauges, overallHealth } from './metrics';
import type { Collector } from './metrics';
import { Overview } from './overview';
import { Photos } from './photos';
import { Security } from './security';
import { ServerView } from './server-view';
import { Status } from './status';
import { useVault } from './use-vault';
import styles from './personal-vault.module.css';

const TOUR: readonly TourStep[] = [
  {
    title: 'A personal archive',
    body: 'Documents, photos, backups and system health in one place, built to run at no cost.',
    target: 'nav',
    view: 'overview',
  },
  {
    title: 'Free limits, watched',
    body: 'Some free tiers delete data when you go over, so every allowance has a gauge and a guard.',
    target: 'storage',
    view: 'overview',
  },
  {
    title: 'Encrypted before storage',
    body: 'Unlock with the passphrase on screen, then add a file or note. It is really encrypted in your browser.',
    target: 'documents',
    view: 'documents',
  },
  {
    title: 'What the server sees',
    body: 'Compare the readable file with the stored ciphertext, and try altering one bit.',
    target: 'server',
    view: 'server',
  },
  {
    title: 'Photos',
    body: 'Albums and a viewer. The real setup uses Immich for this; here the pictures are generated artwork.',
    target: 'albums',
    view: 'photos',
  },
  {
    title: 'Backups that are tested',
    body: 'Walk through a restore drill. It reports only what it actually proved.',
    target: 'drill',
    view: 'backups',
  },
  {
    title: 'Honest status',
    body: 'Stop the collector and watch the page refuse to look healthy.',
    target: 'health',
    view: 'status',
  },
  {
    title: 'Plain-words security',
    body: 'What is protected, what is not, and how the passphrase and recovery code work.',
    target: 'threat',
    view: 'security',
  },
];

const initialBackup = (): BackupState => ({ snapshots: SNAPSHOTS, drillAge: 34 });

export const PersonalVaultDemo = ({ today }: { today: string }) => {
  const vault = useVault(today);
  const [backup, setBackup] = useState(initialBackup);
  const [collector, setCollector] = useState<Collector>('reporting');
  const [favourites, setFavourites] = useState<number[]>([0, 9]);
  // Screens keep their own form state; remounting them is how reset clears it.
  const [generation, setGeneration] = useState(0);

  useEffect(() => {
    if (!backup.run) return;
    const timer = setTimeout(
      () =>
        setBackup(current => {
          if (!current.run) return current;
          const { kind, step } = current.run;
          if (step + 1 < stepsFor(kind).length) {
            return { ...current, run: { kind, step: step + 1 } };
          }

          return {
            ...current,
            run: undefined,
            done: kind,
            drillAge: kind === 'drill' ? 0 : current.drillAge,
            snapshots:
              kind === 'check'
                ? current.snapshots.map((item, index) =>
                    index ? item : { ...item, checked: true }
                  )
                : current.snapshots,
          };
        }),
      600
    );

    return () => clearTimeout(timer);
  }, [backup.run]);

  const health = overallHealth({
    gaugeStates: gauges(vault.storedBytes, backup.snapshots[0]!.sizeMib).map(
      gauge => gauge.state
    ),
    collector,
    backupAgeDays: backup.snapshots[0]!.age,
    drillAge: backup.drillAge,
  });

  const nav: DemoNavItem[] = [
    { id: 'overview', label: 'Overview', icon: 'home' },
    {
      id: 'documents',
      label: 'Documents',
      icon: 'folder',
      group: 'Vault',
      badge: vault.count,
    },
    { id: 'server', label: 'What the server sees', icon: 'server', group: 'Vault' },
    { id: 'photos', label: 'Photos', icon: 'image', group: 'Archive' },
    { id: 'backups', label: 'Backups', icon: 'database', group: 'Archive' },
    { id: 'status', label: 'Status', icon: 'activity', group: 'Archive' },
    { id: 'security', label: 'Security', icon: 'shield', group: 'Account' },
  ];

  return (
    <DemoShell
      slug="personal-vault"
      product="Personal Vault"
      logo="lock"
      nav={nav}
      tour={TOUR}
      welcome="You are the owner of a sample vault. Unlock it with the passphrase shown on screen. The encryption is real and runs in your browser; photos, backups and health figures are simulated sample data."
      onReset={() => {
        vault.reset();
        setBackup(initialBackup());
        setCollector('reporting');
        setFavourites([0, 9]);
        setGeneration(value => value + 1);
      }}
      sidebarFooter={
        <div className={styles.footer}>
          <p>Vault {vault.unlocked ? 'unlocked' : 'locked'}</p>
          {vault.unlocked && (
            <DemoButton icon="lock" onClick={vault.lock}>
              Lock now
            </DemoButton>
          )}
        </div>
      }
    >
      {view => (
        <div key={generation}>
          {view === 'overview' && (
            <Overview
              today={today}
              vault={vault}
              backup={backup}
              collector={collector}
              health={health}
            />
          )}
          {view === 'documents' && <Documents vault={vault} />}
          {view === 'server' && <ServerView vault={vault} />}
          {view === 'photos' && (
            <Photos
              today={today}
              favourites={favourites}
              onFavourite={id =>
                setFavourites(list =>
                  list.includes(id) ? list.filter(item => item !== id) : [...list, id]
                )
              }
            />
          )}
          {view === 'backups' && (
            <Backups
              today={today}
              backup={backup}
              onRun={(kind: RunKind) =>
                setBackup(current => ({
                  ...current,
                  done: undefined,
                  run: { kind, step: 0 },
                }))
              }
            />
          )}
          {view === 'status' && (
            <Status
              today={today}
              collector={collector}
              onCollector={setCollector}
              health={health}
              documentBytes={vault.storedBytes}
              backupMib={backup.snapshots[0]!.sizeMib}
            />
          )}
          {view === 'security' && <Security vault={vault} />}
        </div>
      )}
    </DemoShell>
  );
};
