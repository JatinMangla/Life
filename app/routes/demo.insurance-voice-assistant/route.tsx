import { useLoaderData } from '@remix-run/react';
import { demoLoader, demoMeta } from '~/utils/demo-route';
import { InsuranceVoiceDemo } from './demo';

export const loader = () => demoLoader();
export const meta = () => demoMeta('insurance-voice-assistant');

export default function DemoRoute() {
  const { today } = useLoaderData<typeof loader>();

  return <InsuranceVoiceDemo today={today} />;
}
