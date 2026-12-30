import { useLoaderData } from '@remix-run/react';
import { demoLoader, demoMeta } from '~/utils/demo-route';
import { KundliDemo } from './demo';

export const loader = () => demoLoader();
export const meta = () => demoMeta('kundli-predict');

export default function DemoRoute() {
  const { today } = useLoaderData<typeof loader>();

  return <KundliDemo today={today} />;
}
