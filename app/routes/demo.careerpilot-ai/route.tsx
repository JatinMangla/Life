import { useLoaderData } from '@remix-run/react';
import { demoLoader, demoMeta } from '~/utils/demo-route';
import { CareerPilotDemo } from './demo';

export const loader = () => demoLoader();
export const meta = () => demoMeta('careerpilot-ai');

export default function DemoRoute() {
  const { today } = useLoaderData<typeof loader>();

  return <CareerPilotDemo today={today} />;
}
