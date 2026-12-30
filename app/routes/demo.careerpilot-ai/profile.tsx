import { useState } from 'react';
import type { FormEvent } from 'react';
import { Card, DemoButton, Field, Grid, PageHeader, Row, useDemo } from '~/components/demo';
import { useApp } from './context';
import type { Profile } from './data';
import styles from './careerpilot.module.css';

const fields: { key: keyof Profile; label: string; hint?: string; type?: string }[] = [
  { key: 'name', label: 'Full name' },
  { key: 'email', label: 'Email', type: 'email' },
  { key: 'role', label: 'Current title' },
  { key: 'years', label: 'Years of experience', type: 'number', hint: 'Sets which job levels count as a fit.' },
  { key: 'desiredRoles', label: 'Roles you want' },
  { key: 'locations', label: 'Locations' },
  { key: 'noticePeriod', label: 'Notice period' },
  { key: 'expectedSalary', label: 'Expected salary' },
];

export const ProfileScreen = () => {
  const { state, dispatch } = useApp();
  const { toast } = useDemo();
  const [form, setForm] = useState(state.profile);
  const changed = JSON.stringify(form) !== JSON.stringify(state.profile);

  const save = (event: FormEvent) => {
    event.preventDefault();
    dispatch({ type: 'profile', profile: { ...form, name: form.name.trim() || state.profile.name } });
    setForm(current => ({ ...current, name: current.name.trim() || state.profile.name }));
    toast('Profile saved. New drafts and replies use it.');
  };

  return (
    <>
      <PageHeader title="Profile" description="Used when tailoring, writing answers and drafting replies." />
      <form onSubmit={save}>
        <Card title="About you">
          <Grid min={260} className={styles.formGrid}>
            {fields.map(field => (
              <Field key={field.key} label={field.label} hint={field.hint}>
                <input
                  type={field.type ?? 'text'}
                  min={field.type === 'number' ? 0 : undefined}
                  value={form[field.key]}
                  onChange={event =>
                    setForm({
                      ...form,
                      [field.key]: field.type === 'number' ? Number(event.target.value) : event.target.value,
                    })
                  }
                />
              </Field>
            ))}
          </Grid>
          <Field label="Skills" hint="Separate with commas.">
            <textarea rows={3} value={form.skills} onChange={event => setForm({ ...form, skills: event.target.value })} />
          </Field>
          <Row>
            <DemoButton variant="primary" type="submit" disabled={!changed}>
              Save profile
            </DemoButton>
            <p className={styles.muted} role="status">
              {changed ? 'You have unsaved changes.' : 'All changes saved.'}
            </p>
          </Row>
        </Card>
      </form>
    </>
  );
};
