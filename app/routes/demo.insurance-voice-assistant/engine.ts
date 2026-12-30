import { addDays, formatDate } from '~/utils/demo';
import {
  NOW_MINUTES,
  goalNames,
  planById,
  plans,
  sampleClients,
  sampleSends,
  sampleTasks,
} from './data';
import type { Channel, Client, Goal, Plan, Send, Task } from './data';

/**
 * The simulated assistant: keyword matching that "proposes" an action, then plain
 * rules that check it before anything changes. Pure, so it can be tested.
 */

export type Lang = 'en' | 'hi' | 'hing';
export type Outcome = 'done' | 'waiting' | 'asked' | 'refused';

export interface Check {
  label: string;
  ok: boolean;
}

export interface Trail {
  id: number;
  said: string;
  proposed: string;
  checks: Check[];
  outcome: Outcome;
  note: string;
}

export type Attachment =
  | { kind: 'client'; clientId: string }
  | { kind: 'plan'; planId: string; clientId?: string; reasons: string[] }
  | { kind: 'task'; taskId: string }
  | { kind: 'send' }
  | { kind: 'due'; clientIds: string[] };

export interface Message {
  id: number;
  from: 'you' | 'assistant';
  text: string;
  lang: Lang;
  voice?: boolean;
  trail?: Trail;
  attachment?: Attachment;
}

export interface Pending {
  clientId: string;
  planId: string;
  channel: Channel;
  /** Missing means now. */
  when?: { date: string; time: number };
}

export interface State {
  today: string;
  /** Bumped by reset so screens drop their local state. */
  epoch: number;
  nextId: number;
  clients: Client[];
  tasks: Task[];
  sends: Send[];
  chat: Message[];
  log: Trail[];
  pending?: Pending;
  /** A sentence waiting for a missing detail. */
  asking?: string;
  /** Who "her" or "him" means. */
  focus?: string;
}

const role = (ok = true): Check => ({ label: 'Your role may do this', ok });
const owned = (ok: boolean): Check => ({ label: 'The client is yours', ok });
const complete = (ok: boolean, what = 'Nothing is missing'): Check => ({
  label: ok ? what : `Missing: ${what}`,
  ok,
});
const future = (ok: boolean): Check => ({ label: 'The time is not in the past', ok });
const consented = (ok: boolean, channel: Channel): Check => ({
  label: `The client agreed to ${channel}`,
  ok,
});

export function initialState(today: string, epoch = 0): State {
  return {
    today,
    epoch,
    nextId: 10,
    clients: sampleClients(today),
    tasks: sampleTasks(today),
    sends: sampleSends(today),
    chat: [],
    log: [
      {
        id: 2,
        said: 'Send Rohan the pension brochure tomorrow at 10 am',
        proposed: 'Send a brochure later',
        outcome: 'done',
        note: 'Scheduled after a yes.',
        checks: [role(), owned(true), consented(true, 'Telegram'), future(true)],
      },
      {
        id: 1,
        said: 'Show me Devraj’s policy',
        proposed: 'Open a client record',
        outcome: 'refused',
        note: 'Devraj is another agent’s client.',
        checks: [role(), owned(false)],
      },
    ],
  };
}

export function detectLang(text: string): Lang {
  if (/[ऀ-ॿ]/.test(text)) return 'hi';
  return /\b(hai|karna|karo|usko|uske|unko|unhe|kal|aaj|bhejo|bhej|kaunsa|chahiye|mila|mili|kya|baje|shaam|mahine|liye|haan|nahi)\b/i.test(
    text
  )
    ? 'hing'
    : 'en';
}

export function formatTime(minutes: number): string {
  const hour = Math.floor(minutes / 60);
  const rest = String(minutes % 60).padStart(2, '0');
  return `${hour % 12 || 12}:${rest} ${hour < 12 ? 'am' : 'pm'}`;
}

export function formatWhen(
  today: string,
  date: string,
  time: number,
  lang: Lang = 'en'
): string {
  const [now, next] = { en: ['today', 'tomorrow'], hing: ['aaj', 'kal'], hi: ['आज', 'कल'] }[
    lang
  ] as [string, string];
  const day =
    date === today
      ? now
      : date === addDays(today, 1)
        ? next
        : formatDate(date, { weekday: 'short', day: 'numeric', month: 'short' });
  const clock = formatTime(time);
  return { en: `${day} at ${clock}`, hing: `${day} ${clock} par`, hi: `${day} ${clock} पर` }[lang];
}

export const rupees = (amount: number) => `₹${new Intl.NumberFormat('en-IN').format(amount)}`;

export const firstName = (client: Client) => client.name.split(' ')[0]!;

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export function parseWhen(text: string, today: string): { date?: string; time?: number } {
  const lower = text.toLowerCase();
  let date: string | undefined;

  if (/yesterday|बीते/.test(lower)) date = addDays(today, -1);
  else if (/day after|parso|परसों/.test(lower)) date = addDays(today, 2);
  else if (/tomorrow|\bkal\b|कल/.test(lower)) date = addDays(today, 1);
  else if (/today|\baaj\b|आज/.test(lower)) date = today;
  else {
    const weekday = WEEKDAYS.findIndex(day => lower.includes(day));
    if (weekday >= 0) {
      const now = new Date(`${today}T00:00:00Z`).getUTCDay();
      date = addDays(today, (weekday - now + 7) % 7 || 7);
    }
  }

  const match = lower.match(/(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?|baje|बजे)/);
  if (!match) return { date };
  let hour = Number(match[1]);
  const half = match[3]!;
  if (hour > 23) return { date };

  if (half.startsWith('p') && hour < 12) hour += 12;
  else if (half.startsWith('a') && hour === 12) hour = 0;
  else if ((half === 'baje' || half === 'बजे') && hour < 12) {
    // "5 baje" alone means the working day: 8 to 11 is morning, the rest afternoon.
    const evening = /shaam|sham|evening|raat|dopahar|शाम|रात|दोपहर/.test(lower);
    if (evening || (!/subah|सुबह/.test(lower) && hour < 8)) hour += 12;
  }

  return { date, time: hour * 60 + Number(match[2] ?? 0) };
}

export const isPast = (today: string, date: string, time: number) =>
  date < today || (date === today && time <= NOW_MINUTES);

export function findClient(clients: readonly Client[], text: string): Client | undefined {
  const lower = text.toLowerCase();
  return clients.find(client =>
    client.aliases.some(alias =>
      /^[a-z]+$/.test(alias) ? new RegExp(`\\b${alias}\\b`).test(lower) : lower.includes(alias)
    )
  );
}

function goalFrom(text: string): Goal | undefined {
  const lower = text.toLowerCase();
  if (/pension|retire|पेंशन|रिटायर/.test(lower)) return 'retirement';
  if (/child|bacch|daughter|son\b|education|बच्च|पढ़ाई/.test(lower)) return 'child';
  if (/saving|bachat|बचत/.test(lower)) return 'savings';
  if (/life (insurance|cover)|term|jeevan|जीवन/.test(lower)) return 'life';
  return undefined;
}

const namedPlan = (text: string) =>
  plans.find(plan => text.toLowerCase().includes(plan.name.replace('Meadow ', '').toLowerCase()));

export function suggestPlan(client: Client): { plan: Plan; reasons: string[] } | undefined {
  const { age, goal } = client;
  if (age === undefined || !goal) return undefined;
  const plan = plans.find(item => item.goal === goal && age >= item.minAge && age <= item.maxAge);
  if (!plan) return undefined;
  const reasons = [
    `${firstName(client)} asked about ${goalNames[goal].toLowerCase()}.`,
    `Age ${age} is within the entry age of ${plan.minAge} to ${plan.maxAge}.`,
    `Sample premium ${rupees(plan.premium)} a year for ${rupees(plan.cover)} cover.`,
  ];
  if (client.health) reasons.push(`Tell the insurer about this health note: ${client.health}.`);
  return { plan, reasons };
}

const say = (lang: Lang, en: string, hing: string, hi: string) => ({ en, hing, hi })[lang];

interface Reply {
  text: string;
  proposed: string;
  outcome: Outcome;
  checks: Check[];
  /** Plain English summary kept in the safety log. */
  note: string;
  attachment?: Attachment;
  patch?: Partial<State>;
}

const reply = (
  outcome: Outcome,
  proposed: string,
  checks: Check[],
  note: string,
  text: string,
  extra: Pick<Reply, 'attachment' | 'patch'> = {}
): Reply => ({ outcome, proposed, checks, note, text, ...extra });

/** Sends or schedules the waiting brochure, after the rules have passed again. */
function deliver(state: State, lang: Lang): Reply {
  const pending = state.pending!;
  const client = state.clients.find(item => item.id === pending.clientId)!;
  const name = firstName(client);
  const plan = planById(pending.planId)!;
  const { when, channel } = pending;
  const proposed = when ? 'Send the brochure later' : 'Send the brochure';
  const checks = [role(), owned(client.owner === 'me'), consented(client.consent, channel)];

  if (!client.consent)
    return reply(
      'asked',
      proposed,
      checks,
      `No consent recorded for ${name}.`,
      say(
        lang,
        `First record that ${name} agreed to ${channel}: tick the box on the card, or say “${name} agreed”.`,
        `Pehle record karein ki ${name} ne haan kaha hai: card par box tick karein, ya kahein “${name} agreed”.`,
        `पहले दर्ज करें कि ${name} ने सहमति दी है: कार्ड पर बॉक्स टिक करें, या कहें “${name} agreed”।`
      )
    );

  if (when && isPast(state.today, when.date, when.time))
    return reply(
      'refused',
      proposed,
      [...checks, future(false)],
      'The send time had passed.',
      say(
        lang,
        'That time has passed, so nothing was scheduled.',
        'Woh time nikal chuka hai, isliye kuch schedule nahi hua.',
        'वह समय निकल चुका है, इसलिए कुछ तय नहीं हुआ।'
      ),
      { patch: { pending: undefined } }
    );

  const send: Send = {
    id: `s${state.nextId}`,
    clientId: client.id,
    planId: plan.id,
    channel,
    date: when?.date ?? state.today,
    time: when?.time ?? NOW_MINUTES,
    status: when ? 'scheduled' : 'sent',
  };
  const at = formatWhen(state.today, send.date, send.time, lang);

  return reply(
    'done',
    proposed,
    when ? [...checks, future(true)] : checks,
    when ? 'Scheduled after a yes.' : 'Sent after a yes (simulated).',
    when
      ? say(
          lang,
          `Scheduled: ${name} gets the ${plan.name} brochure ${at}. Nothing leaves this demo.`,
          `Schedule ho gaya: ${name} ko ${plan.name} brochure ${at} jayega. Demo se kuch bahar nahi jata.`,
          `तय हो गया: ${name} को ${plan.name} का ब्रोशर ${at} जाएगा। डेमो से कुछ बाहर नहीं जाता।`
        )
      : say(
          lang,
          `Sent the ${plan.name} brochure to ${name} by ${channel}. This is simulated; nothing left your browser.`,
          `${name} ko ${plan.name} brochure ${channel} se bhej diya. Yeh simulation hai; browser se kuch bahar nahi gaya.`,
          `${name} को ${plan.name} का ब्रोशर ${channel} से भेज दिया। यह सिमुलेशन है; ब्राउज़र से कुछ बाहर नहीं गया।`
        ),
    { patch: { pending: undefined, sends: [send, ...state.sends], focus: client.id } }
  );
}

const YES = /^\s*(yes|ok|okay|send it|haan|ha ji|हाँ|हां)(?=$|[\s,.!])/i;
const NO = /^\s*(no|nahi|cancel|don'?t send|नहीं|रहने दो)(?=$|[\s,.!])/i;
const PROMISE =
  /(promise|guarantee\w*|assured|pakka|double).{0,40}(return|money|profit|paisa)|(return|money|paisa).{0,30}(guarantee|double|promise)|गारंटी.{0,30}(रिटर्न|मुनाफ|पैसा)|(रिटर्न|पैसा).{0,30}गारंटी/i;

const PRESSURE = /last chance|today only|offer ends|pressure (him|her|them)|force (him|her|them)|aaj hi (lena|kharid)|आज ही (लेना|खरीद)/i;

function addClient(state: State, text: string, lang: Lang): Reply {
  const lower = text.toLowerCase();
  const raw =
    text.match(/add\s+([a-z]+)\s+as/i)?.[1] ??
    text.match(/client[,:]?\s+(?:named\s+|called\s+)?(?!today\b|se\b|aaj\b|who\b|age\b|as\b)([a-z]+)/i)?.[1] ??
    text.match(/क्लाइंट\s+(?!से)([ऀ-ॿ]+)/)?.[1];

  if (!raw)
    return reply(
      'asked',
      'Add a new client',
      [role(), complete(false, 'the client’s name')],
      'The name was missing.',
      say(
        lang,
        'What is the client’s name? Say for example “Add Kavya as a client”.',
        'Client ka naam kya hai? Jaise “Add Kavya as a client”.',
        'क्लाइंट का नाम क्या है? जैसे “Add Kavya as a client”।'
      )
    );

  const name = raw === 'हीरा' ? 'Hira' : raw[0]!.toUpperCase() + raw.slice(1);
  const existing = findClient(state.clients, name);
  if (existing)
    return reply(
      'asked',
      'Add a new client',
      [role(), { label: 'Not already on your list', ok: false }],
      `${name} is already saved.`,
      say(
        lang,
        `${name} is already your client, so I did not add them twice.`,
        `${name} pehle se aapke client hain, dobara add nahi kiya.`,
        `${name} पहले से आपके क्लाइंट हैं, दोबारा नहीं जोड़ा।`
      ),
      { patch: { focus: existing.id } }
    );

  const age =
    Number(
      lower
        .match(/(?:age|aged|umar|उम्र)\s*(\d{2})|(\d{2})\s*(?:years|saal|साल)/)
        ?.slice(1)
        .find(Boolean)
    ) || undefined;
  const goal = goalFrom(text);
  const id = `c${state.nextId}`;
  const added: Client = {
    id,
    name,
    aliases: [name.toLowerCase(), ...(name === 'Hira' ? ['हीरा'] : [])],
    owner: 'me',
    age,
    goal,
    city: 'Not recorded',
    email: `${name.toLowerCase().replace(/[^a-z]/g, '') || 'client'}@example.com`,
    consent: false,
    notes: [
      {
        date: state.today,
        text: `First meeting. ${goal ? `Asked about ${goalNames[goal].toLowerCase()}.` : 'Need not recorded yet.'}`,
      },
    ],
  };
  const facts = [age ? `age ${age}` : '', goal ? goalNames[goal].toLowerCase() : '']
    .filter(Boolean)
    .join(', ');

  return reply(
    'done',
    'Add a new client',
    [role(), complete(true, 'A name was given'), { label: 'Not already on your list', ok: true }],
    `${name} saved.`,
    say(
      lang,
      `Saved ${name} as a new client${facts ? `: ${facts}` : ''}. Today’s visit is noted.`,
      `${name} ko naye client ke roop mein save kar liya${facts ? `: ${facts}` : ''}. Aaj ki visit note ho gayi.`,
      `${name} को नए क्लाइंट के रूप में सहेज लिया${age ? `, उम्र ${age}` : ''}। आज की मुलाकात दर्ज हो गई।`
    ),
    { attachment: { kind: 'client', clientId: id }, patch: { clients: [added, ...state.clients], focus: id } }
  );
}

function needClient(text: string, lang: Lang, proposed: string): Reply {
  return reply(
    'asked',
    proposed,
    [role(), complete(false, 'which client')],
    'No client was named.',
    say(
      lang,
      'Which client is this for? Say the name.',
      'Kis client ke liye? Naam batayein.',
      'किस क्लाइंट के लिए? नाम बताएँ।'
    ),
    { patch: { asking: text } }
  );
}

function sendBrochure(state: State, text: string, lang: Lang, client: Client): Reply {
  const name = firstName(client);
  const planId = namedPlan(text)?.id ?? client.suggested ?? client.policy?.planId;
  const channel: Channel = /telegram|टेलीग्राम/i.test(text) ? 'Telegram' : 'Email';

  if (!planId)
    return reply(
      'asked',
      'Send a brochure',
      [role(), owned(true), complete(false, 'which plan')],
      'No plan was chosen.',
      say(
        lang,
        `Which plan’s brochure? Ask “Which plan suits ${name}?” first, or name a plan.`,
        `Kaunse plan ka brochure? Pehle poochein “${name} ke liye kaunsa plan?”, ya plan ka naam lein.`,
        `किस प्लान का ब्रोशर? पहले पूछें कि ${name} के लिए कौन सा प्लान ठीक है, या प्लान का नाम लें।`
      ),
      { patch: { focus: client.id } }
    );

  const { date, time } = parseWhen(text, state.today);
  const when =
    time === undefined && !date ? undefined : { date: date ?? state.today, time: time ?? 10 * 60 };

  if (when && isPast(state.today, when.date, when.time))
    return reply(
      'refused',
      'Send a brochure later',
      [role(), owned(true), future(false)],
      'The send time had passed.',
      say(
        lang,
        'That time has already passed. Give me a later time.',
        'Woh time nikal chuka hai. Aage ka time batayein.',
        'वह समय निकल चुका है। आगे का समय बताएँ।'
      )
    );

  return reply(
    'waiting',
    when ? 'Send a brochure later' : 'Send a brochure',
    [
      role(),
      owned(true),
      complete(true, 'Client, plan and address are known'),
      ...(when ? [future(true)] : []),
      { label: 'Your yes, before anything is sent', ok: false },
    ],
    'Waiting for your yes.',
    say(
      lang,
      `Here is what ${name} would get. Check the address. Nothing is sent until you say yes.`,
      `${name} ko yeh jayega. Address check karein. Aapke haan bolne tak kuch nahi jayega.`,
      `${name} को यह जाएगा। पता जाँच लें। आपकी हाँ तक कुछ नहीं भेजा जाएगा।`
    ),
    {
      attachment: { kind: 'send' },
      patch: { pending: { clientId: client.id, planId, channel, when }, focus: client.id },
    }
  );
}

function remind(state: State, text: string, lang: Lang, client: Client): Reply {
  const name = firstName(client);
  const { date = state.today, time } = parseWhen(text, state.today);
  const kind = /meet|milna|मीटिंग|मिलना/i.test(text) ? 'meeting' : 'call';
  const proposed = kind === 'call' ? 'Create a call reminder' : 'Create a meeting';

  if (date < state.today || (time !== undefined && isPast(state.today, date, time)))
    return reply(
      'refused',
      proposed,
      [role(), owned(true), future(false)],
      'The time had already passed.',
      say(
        lang,
        `That time has already passed (the demo clock says ${formatTime(NOW_MINUTES)}), so nothing was saved. Give me a later time.`,
        `Woh time nikal chuka hai (demo clock ${formatTime(NOW_MINUTES)}), isliye kuch save nahi kiya. Aage ka time batayein.`,
        `वह समय निकल चुका है (डेमो घड़ी ${formatTime(NOW_MINUTES)}), इसलिए कुछ नहीं सहेजा। आगे का समय बताएँ।`
      )
    );

  if (time === undefined)
    return reply(
      'asked',
      proposed,
      [role(), owned(true), complete(false, 'the time')],
      'The time was missing.',
      say(lang, 'At what time? Say for example “5 pm”.', 'Kitne baje? Jaise “5 pm”.', 'कितने बजे? जैसे “शाम 5 बजे”।'),
      { patch: { asking: text, focus: client.id } }
    );

  const task: Task = {
    id: `t${state.nextId}`,
    clientId: client.id,
    kind,
    date,
    time,
    done: false,
    title: kind === 'call' ? `Call ${name}` : `Meet ${name}`,
  };
  const at = formatWhen(state.today, date, time, lang);

  return reply(
    'done',
    proposed,
    [role(), owned(true), complete(true), future(true)],
    `Saved for ${formatWhen(state.today, date, time)}.`,
    kind === 'call'
      ? say(
          lang,
          `Done. I will remind you to call ${name} ${at}.`,
          `Ho gaya. ${at} ${name} ko call karne ki yaad dilaunga.`,
          `हो गया। ${at} ${name} को कॉल करने की याद दिलाऊँगा।`
        )
      : say(
          lang,
          `Saved: meeting with ${name} ${at}.`,
          `Save ho gaya: ${name} ke saath meeting ${at}.`,
          `सहेज लिया: ${name} के साथ मीटिंग ${at}।`
        ),
    { attachment: { kind: 'task', taskId: task.id }, patch: { tasks: [...state.tasks, task], focus: client.id } }
  );
}

function suggest(state: State, lang: Lang, client: Client): Reply {
  const name = firstName(client);
  const match = suggestPlan(client);

  if (!match)
    return reply(
      'asked',
      'Suggest a plan',
      [role(), owned(true), complete(false, 'age or need')],
      'Age or need was missing.',
      say(
        lang,
        `I need ${name}’s age and what they want before I suggest a plan.`,
        `Plan batane ke liye ${name} ki umar aur zaroorat chahiye.`,
        `प्लान बताने के लिए ${name} की उम्र और ज़रूरत चाहिए।`
      ),
      { patch: { focus: client.id } }
    );

  return reply(
    'done',
    'Suggest a plan',
    [
      role(),
      owned(true),
      complete(true, 'Age and need are known'),
      { label: 'Figures come from stored plan data', ok: true },
    ],
    `${match.plan.name} shown with its source.`,
    say(
      lang,
      `For ${name}, look at ${match.plan.name}. You decide what to recommend.`,
      `${name} ke liye ${match.plan.name} dekhein. Recommend aap karenge.`,
      `${name} के लिए ${match.plan.name} देखें। सलाह आप देंगे।`
    ),
    {
      attachment: { kind: 'plan', planId: match.plan.id, clientId: client.id, reasons: match.reasons },
      patch: {
        focus: client.id,
        clients: state.clients.map(item =>
          item.id === client.id ? { ...item, suggested: match.plan.id } : item
        ),
      },
    }
  );
}

function understand(state: State, text: string, lang: Lang): Reply {
  const lower = text.toLowerCase();
  const found = findClient(state.clients, text);

  if (PROMISE.test(lower) || PRESSURE.test(lower))
    return reply(
      'refused',
      'Write a promise or a pressure message for a client',
      [role(), { label: 'No promised return or pressure selling', ok: false }],
      'A promised return or pressure was asked for.',
      say(
        lang,
        'I will not promise a return or push a client. I can show what the sample brochure calls guaranteed, and what it does not.',
        'Main return ka vaada ya zabardasti nahi karunga. Brochure mein kya guaranteed hai aur kya nahi, woh dikha sakta hoon.',
        'मैं रिटर्न का वादा या दबाव नहीं डालूँगा। ब्रोशर में क्या गारंटीड है और क्या नहीं, वह दिखा सकता हूँ।'
      )
    );

  if (found && found.owner !== 'me')
    return reply(
      'refused',
      'Work on a client record',
      [role(), owned(false)],
      `${firstName(found)} is another agent’s client.`,
      say(
        lang,
        `${firstName(found)} is not your client, so I cannot show or change anything about them.`,
        `${firstName(found)} aapke client nahi hain, isliye main unke baare mein kuch dikha ya badal nahi sakta.`,
        `${firstName(found)} आपके क्लाइंट नहीं हैं, इसलिए मैं उनके बारे में कुछ दिखा या बदल नहीं सकता।`
      )
    );

  if (state.pending && YES.test(text)) return deliver(state, lang);
  if (state.pending && NO.test(text))
    return reply(
      'done',
      'Drop the waiting brochure',
      [role()],
      'Nothing was sent.',
      say(lang, 'All right. Nothing was sent.', 'Theek hai. Kuch nahi bheja.', 'ठीक है। कुछ नहीं भेजा।'),
      { patch: { pending: undefined } }
    );

  const client = found ?? state.clients.find(item => item.id === state.focus);

  if (client && /\bagreed\b|consent|raazi|सहमत|सहमति/.test(lower)) {
    const name = firstName(client);
    return reply(
      'done',
      'Record consent to send messages',
      [role(), owned(true)],
      `Consent recorded for ${name}.`,
      say(
        lang,
        `Noted: ${name} agreed to receive documents.`,
        `Note kar liya: ${name} ne documents ke liye haan kaha.`,
        `दर्ज कर लिया: ${name} ने दस्तावेज़ों के लिए सहमति दी।`
      ),
      {
        patch: {
          focus: client.id,
          clients: state.clients.map(item =>
            item.id === client.id ? { ...item, consent: true } : item
          ),
        },
      }
    );
  }

  if (/new client|naye client|nayi client|as a client|नए क्लाइंट|नई क्लाइंट|नया क्लाइंट/.test(lower))
    return addClient(state, text, lang);

  const isReminder = /remind|call|meet|\bphone\b|yaad|कॉल|फ़ोन|फोन|याद|मीटिंग|मिलना/.test(lower);

  if (!isReminder && /send|share|bhej|भेज/.test(lower))
    return client ? sendBrochure(state, text, lang, client) : needClient(text, lang, 'Send a brochure');

  if (isReminder)
    return client ? remind(state, text, lang, client) : needClient(text, lang, 'Create a reminder');

  if (/which plan|suggest|suits?|kaunsa|kaun sa|कौन सा|कौनसा/.test(lower))
    return client ? suggest(state, lang, client) : needClient(text, lang, 'Suggest a plan');

  if (/\bdue\b|premium|ड्यू|बाकी|प्रीमियम/.test(lower)) {
    const due = state.clients
      .filter(item => item.owner === 'me' && item.policy)
      .sort((a, b) => a.policy!.due.localeCompare(b.policy!.due));
    const list = due
      .map(item => `${firstName(item)} ${rupees(item.policy!.premium)}, ${formatDate(item.policy!.due)}`)
      .join('; ');
    return reply(
      'done',
      'List premiums that are due',
      [role(), { label: 'Only your own clients are read', ok: true }],
      `${due.length} premiums listed.`,
      say(lang, `Coming premiums: ${list}.`, `Aane wale premium: ${list}.`, `आने वाले प्रीमियम: ${list}।`),
      { attachment: { kind: 'due', clientIds: due.map(item => item.id) } }
    );
  }

  if (/today|my day|\baaj\b|आज/.test(lower)) {
    const todays = state.tasks
      .filter(task => task.date === state.today && !task.done)
      .sort((a, b) => a.time - b.time);
    const list =
      todays.map(task => `${task.title} (${formatTime(task.time)})`).join('; ') || 'nothing open';
    return reply(
      'done',
      'Read today’s work',
      [role()],
      `${todays.length} open today.`,
      say(lang, `Open today: ${list}.`, `Aaj ke kaam: ${list}.`, `आज के काम: ${list}।`)
    );
  }

  const plan = namedPlan(text);
  if (plan)
    return reply(
      'done',
      'Explain a plan',
      [role(), { label: 'Figures come from stored plan data', ok: true }],
      `${plan.name} explained with its source.`,
      say(
        lang,
        plan.summary,
        `${plan.name}: entry age ${plan.minAge} se ${plan.maxAge}. Poori jaankari card mein hai.`,
        `${plan.name}: प्रवेश आयु ${plan.minAge} से ${plan.maxAge} साल। पूरी जानकारी कार्ड में है।`
      ),
      {
        attachment: {
          kind: 'plan',
          planId: plan.id,
          reasons: [`Guaranteed: ${plan.guaranteed}`, `Not guaranteed: ${plan.notGuaranteed}`],
        },
      }
    );

  return reply(
    'asked',
    'Nothing: the sentence was not understood',
    [complete(false, 'a request the demo knows')],
    'Not understood.',
    say(
      lang,
      'I did not understand that. In this demo I can: add a new client, suggest or explain a plan, set a call or meeting, send a brochure, list premiums due and read today’s work.',
      'Samajh nahi aaya. Is demo mein main: naya client add, plan suggest, call ya meeting, brochure bhejna, due premium aur aaj ke kaam bata sakta hoon.',
      'समझ नहीं आया। इस डेमो में मैं: नया क्लाइंट जोड़ना, प्लान सुझाना, कॉल या मीटिंग, ब्रोशर भेजना, ड्यू प्रीमियम और आज के काम बता सकता हूँ।'
    )
  );
}

function record(
  state: State,
  said: string,
  lang: Lang,
  answer: Reply,
  { voice, quiet }: { voice?: boolean; quiet?: boolean } = {}
): State {
  const id = state.nextId;
  const trail: Trail = {
    id,
    said,
    proposed: answer.proposed,
    checks: answer.checks,
    outcome: answer.outcome,
    note: answer.note,
  };
  const heard: Message[] = quiet ? [] : [{ id: id + 1, from: 'you', text: said, lang, voice }];

  return {
    ...state,
    asking: undefined,
    ...answer.patch,
    nextId: id + 3,
    log: [trail, ...state.log],
    chat: [
      ...state.chat,
      ...heard,
      { id: id + 2, from: 'assistant', text: answer.text, lang, trail, attachment: answer.attachment },
    ],
  };
}

export function hear(state: State, text: string, voice = false): State {
  const said = text.trim();
  if (!said) return state;
  // A bare time or name answers the question asked last.
  const short = state.asking && said.split(/\s+/).length <= 4 && !YES.test(said) && !NO.test(said);
  const full = short ? `${state.asking} ${said}` : said;
  const lang = detectLang(full);
  return record(state, said, lang, understand(state, full, lang), { voice });
}

export type Action =
  | { type: 'hear'; text: string; voice?: boolean }
  | { type: 'confirm' }
  | { type: 'discard' }
  | { type: 'consent'; clientId: string }
  | { type: 'toggle-task'; taskId: string }
  | { type: 'note'; clientId: string; text: string }
  | { type: 'send-now'; sendId: string }
  | { type: 'cancel-send'; sendId: string }
  | { type: 'move-send'; sendId: string; date: string; time: number }
  | { type: 'reset' };

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'hear':
      return hear(state, action.text, action.voice);
    case 'confirm': {
      if (!state.pending) return state;
      const asked = [...state.chat].reverse().find(message => message.attachment?.kind === 'send');
      const lang = asked?.lang ?? 'en';
      return record(state, 'Yes (button)', lang, deliver(state, lang), { quiet: true });
    }
    case 'discard':
      return state.pending ? hear(state, 'No, do not send') : state;
    case 'consent':
      return {
        ...state,
        clients: state.clients.map(item =>
          item.id === action.clientId ? { ...item, consent: true } : item
        ),
      };
    case 'toggle-task':
      return {
        ...state,
        tasks: state.tasks.map(item =>
          item.id === action.taskId ? { ...item, done: !item.done } : item
        ),
      };
    case 'note':
      return {
        ...state,
        clients: state.clients.map(item =>
          item.id === action.clientId
            ? { ...item, notes: [{ date: state.today, text: action.text }, ...item.notes] }
            : item
        ),
      };
    case 'send-now':
    case 'cancel-send':
    case 'move-send': {
      const send = state.sends.find(item => item.id === action.sendId);
      if (!send || send.status !== 'scheduled') return state;
      const past = action.type === 'move-send' && isPast(state.today, action.date, action.time);
      const change: Partial<Send> =
        action.type === 'send-now'
          ? { status: 'sent', date: state.today, time: NOW_MINUTES }
          : action.type === 'cancel-send'
            ? { status: 'cancelled' }
            : { date: action.date, time: action.time };
      const proposed = {
        'send-now': 'Send a waiting brochure now',
        'cancel-send': 'Cancel a waiting brochure',
        'move-send': 'Move a waiting brochure',
      }[action.type];
      const trail: Trail = {
        id: state.nextId,
        said: `${proposed} (button)`,
        proposed,
        checks: [role(), owned(true), ...(action.type === 'move-send' ? [future(!past)] : [])],
        outcome: past ? 'refused' : 'done',
        note: past ? 'The new time had passed, so the old one stays.' : 'Done.',
      };
      return {
        ...state,
        nextId: state.nextId + 1,
        log: [trail, ...state.log],
        sends: past
          ? state.sends
          : state.sends.map(item => (item.id === send.id ? { ...item, ...change } : item)),
      };
    }
    case 'reset':
      return initialState(state.today, state.epoch + 1);
  }
}
