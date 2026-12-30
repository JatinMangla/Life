import { useLoaderData } from '@remix-run/react';
import { demoLoader, demoMeta } from '~/utils/demo-route';
import { AnalyticsMcpDemo } from './demo';

export const loader = () => demoLoader();
export const meta = () => demoMeta('analytics-mcp-server');

export default function DemoRoute() {
  const { today } = useLoaderData<typeof loader>();

  return <AnalyticsMcpDemo today={today} />;
}
