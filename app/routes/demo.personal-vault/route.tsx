import { useLoaderData } from '@remix-run/react';
import { demoLoader, demoMeta } from '~/utils/demo-route';
import { PersonalVaultDemo } from './demo';

export const loader = () => demoLoader();
export const meta = () => demoMeta('personal-vault');

export default function DemoRoute() {
  const { today } = useLoaderData<typeof loader>();

  return <PersonalVaultDemo today={today} />;
}
