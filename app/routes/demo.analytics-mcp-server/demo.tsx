import { useCallback, useEffect, useRef, useState } from 'react';
import { DemoShell } from '~/components/demo';
import type { TourStep } from '~/components/demo';
import { Chat } from './chat';
import type { Message, Thinking } from './chat';
import { Connect } from './connect';
import type { Flow } from './connect';
import { company } from './data';
import { createWorld } from './engine';
import type { Config, World } from './engine';
import { Audit, State } from './logs';
import { issueTokens, registerClient } from './oauth';
import { Rails } from './rails';
import type { RailResults } from './rails';
import { ask, confirmClaim } from './script';
import type { Store } from './shared';
import { Tools } from './tools';
import type { ToolRun } from './tools';

const tour: readonly TourStep[] = [
  {
    title: 'A server Claude can call',
    body: 'Claude answers questions about a team by calling tools on this server. These screens show the conversation and everything behind it.',
    target: 'nav',
  },
  {
    title: 'Start with a question',
    body: 'Pick one of these. You will see each tool call, its arguments, its result and how long it took.',
    view: 'chat',
    target: 'suggest',
  },
  {
    title: 'Writes need your yes',
    body: 'Type or pick a time claim. The first call is only a preview. It is written when you press Confirm and submit.',
    view: 'chat',
    target: 'composer',
  },
  {
    title: 'Everything is logged',
    body: 'Each call, and each screenshot accessed, appears here with its outcome.',
    view: 'audit',
    target: 'audit',
  },
  {
    title: 'Test the rails',
    body: 'Try to write without confirming, or to fetch every screenshot at once, and see what the tools do.',
    view: 'rails',
    target: 'dryrun',
  },
  {
    title: 'Its own sign-in',
    body: 'Walk through OAuth 2.1 with PKCE, then try to use the same code twice.',
    view: 'connect',
    target: 'connect',
  },
  {
    title: 'Twelve tools',
    body: 'Run any tool by hand and read its JSON.',
    view: 'tools',
    target: 'tools',
  },
  {
    title: 'What is kept',
    body: 'Tokens, codes and the cached member list, each with its own lifetime.',
    view: 'state',
    target: 'keys',
  },
];

const startConfig: Config = {
  serverless: true,
  durableStore: true,
  production: true,
  fixedUrl: true,
};

export const AnalyticsMcpDemo = ({ today }: { today: string }) => {
  const [world, setWorld] = useState(() => createWorld(today));
  const worldRef = useRef(world);
  const [messages, setMessages] = useState<Message[]>([]);
  const [thinking, setThinking] = useState<Thinking | null>(null);
  const [flow, setFlow] = useState<Flow>({});
  const [toolRun, setToolRun] = useState<ToolRun>({ tool: 'time_day' });
  const [railResults, setRailResults] = useState<RailResults>({});
  const [config, setConfig] = useState(startConfig);
  const [epoch, setEpoch] = useState(0);
  const nextId = useRef(1);

  const commit = useCallback((next: World) => {
    worldRef.current = next;
    setWorld(next);
  }, []);

  const apply = useCallback<Store['apply']>(
    change => {
      const produced = change(worldRef.current, Date.now());
      commit(produced.world);
      return produced;
    },
    [commit]
  );

  const store: Store = { world, apply };

  // The visitor's session is already connected. Seeded after mount: it needs the clock.
  useEffect(() => {
    apply((current, now) => ({
      world: issueTokens(
        registerClient(current, 'cl_sample_session'),
        'at_sample_session',
        'rt_sample_session',
        now
      ),
    }));
  }, [apply, epoch]);

  useEffect(() => {
    if (!thinking) return;
    const { reply, shown } = thinking;

    const timer = setTimeout(() => {
      if (shown < reply.calls.length) {
        setThinking({ reply, shown: shown + 1 });
        return;
      }
      const id = nextId.current++;
      setMessages(list => [...list, { id, from: 'assistant', reply }]);
      setThinking(null);
    }, 450);

    return () => clearTimeout(timer);
  }, [thinking]);

  const onAsk = (question: string) => {
    if (thinking) return;
    const id = nextId.current++;
    const { reply } = apply((current, now) => ask(current, question, now));
    setMessages(list => [...list, { id, from: 'you', text: question }]);
    setThinking({ reply, shown: 0 });
  };

  const onDecide = (messageId: number, confirm: boolean) => {
    const message = messages.find(item => item.id === messageId);
    if (message?.from !== 'assistant' || message.decided || thinking) return;

    setMessages(list =>
      list.map(item =>
        item.id === messageId && item.from === 'assistant'
          ? { ...item, decided: confirm ? 'confirmed' : 'cancelled' }
          : item
      )
    );
    if (!confirm) return;

    const { reply } = apply((current, now) =>
      confirmClaim(current, message.reply.confirm!, now)
    );
    setThinking({ reply, shown: 0 });
  };

  const reset = () => {
    commit(createWorld(today));
    setMessages([]);
    setThinking(null);
    setFlow({});
    setToolRun({ tool: 'time_day' });
    setRailResults({});
    setConfig(startConfig);
    setEpoch(value => value + 1);
  };

  return (
    <DemoShell
      slug="analytics-mcp-server"
      product="Analytics MCP Server"
      logo="server"
      nav={[
        { id: 'chat', label: 'Chat', icon: 'chat', group: 'Use it' },
        { id: 'tools', label: 'Tools', icon: 'terminal', group: 'Use it' },
        { id: 'connect', label: 'Connect', icon: 'key', group: 'Under the hood' },
        { id: 'rails', label: 'Safety rails', icon: 'shield', group: 'Under the hood' },
        {
          id: 'audit',
          label: 'Audit log',
          icon: 'file',
          group: 'Under the hood',
          badge: world.audit.length,
        },
        { id: 'state', label: 'State', icon: 'database', group: 'Under the hood' },
      ]}
      tour={tour}
      welcome={`You are signed in as Maren Holt, studio manager at the fictional ${company}. The assistant is scripted, the tool names and data are illustrative, and everything runs in your browser.`}
      sidebarFooter={
        <>
          <p>Signed in as Maren Holt, studio manager.</p>
          <p>Tool names and data are illustrative.</p>
        </>
      }
      onReset={reset}
    >
      {view => {
        if (view === 'tools') return <Tools store={store} run={toolRun} setRun={setToolRun} />;
        if (view === 'connect') return <Connect store={store} flow={flow} setFlow={setFlow} />;
        if (view === 'rails') {
          return (
            <Rails
              store={store}
              results={railResults}
              setResults={setRailResults}
              config={config}
              setConfig={setConfig}
            />
          );
        }
        if (view === 'audit') return <Audit world={world} />;
        if (view === 'state') return <State world={world} />;

        return (
          <Chat
            messages={messages}
            thinking={thinking}
            onAsk={onAsk}
            onDecide={onDecide}
            onClear={() => setMessages([])}
          />
        );
      }}
    </DemoShell>
  );
};
