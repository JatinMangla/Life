import { useEffect, useRef, useState } from 'react';
import { Card, DemoButton, DemoIcon, PageHeader, Segmented } from '~/components/demo';
import { Attached } from './cards';
import { CheckList, OutcomeBadge, useApp } from './context';
import type { UiLang } from './context';
import type { Lang, State } from './engine';
import styles from './voice.module.css';

const words = {
  en: {
    title: 'Assistant',
    intro: 'Say it or type it, in English, Hindi or Hinglish. Voice is simulated.',
    speak: 'Tap to speak',
    listening: 'Listening (simulated voice)',
    stop: 'Stop',
    type: 'Type here',
    send: 'Send',
    heard: 'You said',
    wrote: 'You wrote',
    name: 'Assistant',
    thinking: 'Understanding',
    trail: 'AI proposed, server checked',
    will: 'The microphone will say',
    hello: 'Namaste, Anita',
    help: 'Tell me about the people you meet. I save them, remind you and help you explain plans.',
    story: 'Follow the story',
    more: 'More to try',
    read: 'Read replies aloud',
    simulated: 'Replies are simulated in your browser, not from a model. Your microphone is never used.',
  },
  hi: {
    title: 'सहायक',
    intro: 'बोलिए या लिखिए: अंग्रेज़ी, हिंदी या हिंग्लिश। आवाज़ सिमुलेटेड है।',
    speak: 'बोलने के लिए दबाएँ',
    listening: 'सुन रहा हूँ (सिमुलेटेड आवाज़)',
    stop: 'रोकें',
    type: 'यहाँ लिखें',
    send: 'भेजें',
    heard: 'आपने कहा',
    wrote: 'आपने लिखा',
    name: 'सहायक',
    thinking: 'समझ रहा हूँ',
    trail: 'AI ने सुझाया, सर्वर ने जाँचा',
    will: 'माइक यह बोलेगा',
    hello: 'नमस्ते, अनीता',
    help: 'जिनसे आप मिलें, उनके बारे में बताइए। मैं सहेजूँगा, याद दिलाऊँगा और प्लान समझाने में मदद करूँगा।',
    story: 'कहानी आगे बढ़ाएँ',
    more: 'और आज़माएँ',
    read: 'जवाब पढ़कर सुनाएँ',
    simulated: 'जवाब आपके ब्राउज़र में सिमुलेटेड हैं, किसी मॉडल के नहीं। आपका माइक्रोफ़ोन कभी इस्तेमाल नहीं होता।',
  },
} satisfies Record<UiLang, Record<string, string>>;

const langNames: Record<Lang, string> = { en: 'English', hing: 'Hinglish', hi: 'हिन्दी' };

const story: Record<Lang, readonly string[]> = {
  en: [
    'I met a new client Hira today, age 27, wants life insurance',
    'Which plan suits her?',
    'Call her tomorrow at 5 pm',
    'Send her the brochure',
  ],
  hing: [
    'Aaj main naye client Hira se mili, age 27, life insurance chahiye',
    'Uske liye kaunsa plan sahi hai?',
    'Usko kal shaam 5 baje call karna hai',
    'Usko brochure bhej do',
  ],
  hi: [
    'आज मैं नई क्लाइंट हीरा से मिली, उम्र 27, जीवन बीमा चाहिए',
    'उनके लिए कौन सा प्लान ठीक है?',
    'उन्हें कल शाम 5 बजे कॉल करना है',
    'उन्हें ब्रोशर भेज दो',
  ],
};

const storyTitles = ['Save a new client', 'Ask which plan suits', 'Set a call', 'Send the brochure'];

const extras: readonly { label: string; text: string }[] = [
  { label: 'A time that has passed', text: 'Remind me to call Meera today at 9 am' },
  { label: 'Another agent’s client', text: 'Send Devraj the brochure' },
  { label: 'A promised return', text: 'Tell Meera this plan guarantees double returns' },
  { label: 'What is due', text: 'What premium is due next month?' },
];

/** How far the story has got, read from the data so every screen agrees. */
export function storyStep(state: State) {
  const hira = state.clients.find(client => client.name === 'Hira');
  if (!hira) return 0;
  if (!hira.suggested) return 1;
  if (!state.tasks.some(task => task.clientId === hira.id)) return 2;
  return state.sends.some(send => send.clientId === hira.id) ? 4 : 3;
}

/** Speaks only with voices installed on the device, so no text goes to a service. */
function useLocalVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return undefined;
    const load = () => setVoices(synth.getVoices().filter(voice => voice.localService === true));
    load();
    synth.addEventListener?.('voiceschanged', load);

    return () => {
      synth.removeEventListener?.('voiceschanged', load);
      synth.cancel();
    };
  }, []);

  return voices;
}

export function Assistant() {
  const { state, ask, thinking, uiLang, setUiLang, readAloud, setReadAloud } = useApp();
  const t = words[uiLang];
  const [sample, setSample] = useState<Lang>('en');
  const [chosen, setChosen] = useState<string>();
  const [heard, setHeard] = useState<{ text: string; count: number }>();
  const [draft, setDraft] = useState('');
  const logRef = useRef<HTMLDivElement>(null);
  const voices = useLocalVoices();
  const spoken = useRef(state.chat[state.chat.length - 1]?.id);

  const step = storyStep(state);
  const next = state.pending
    ? { en: 'Yes, send it', hing: 'Haan, bhej do', hi: 'हाँ, भेज दो' }[sample]
    : (story[sample][step] ?? extras[0]!.text);
  const sentence = chosen ?? next;

  useEffect(() => {
    if (!heard) return undefined;
    const total = heard.text.split(' ').length;
    const timer = setTimeout(
      () => {
        if (heard.count < total) {
          setHeard({ ...heard, count: heard.count + 1 });
        } else {
          setHeard(undefined);
          setChosen(undefined);
          ask(heard.text, true);
        }
      },
      heard.count < total ? 200 : 500
    );

    return () => clearTimeout(timer);
  }, [heard, ask]);

  useEffect(() => {
    const log = logRef.current;
    if (log && (state.chat.length || thinking)) {
      const last = log.querySelector<HTMLElement>('[data-last]');
      // Keep the start of a long reply in view rather than its end.
      log.scrollTop = last ? Math.min(log.scrollHeight, last.offsetTop - 12) : log.scrollHeight;
    }
  }, [state.chat.length, thinking]);

  useEffect(() => {
    const message = state.chat[state.chat.length - 1];
    if (!message || message.id === spoken.current) return;
    spoken.current = message.id;
    if (!readAloud || message.from !== 'assistant') return;
    const voice = voices.find(item => item.lang.startsWith(message.lang === 'hi' ? 'hi' : 'en'));
    if (!voice) return;
    const utterance = new SpeechSynthesisUtterance(message.text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }, [state.chat, readAloud, voices]);

  const busy = !!heard || !!thinking;
  const submit = () => {
    if (!draft.trim() || busy) return;
    ask(draft);
    setDraft('');
  };
  const spokenWords = heard?.text.split(' ').slice(0, heard.count).join(' ');

  return (
    <>
      <PageHeader
        title={t.title}
        description={<span lang={uiLang}>{t.intro}</span>}
        actions={
          <Segmented<UiLang>
            label="Assistant language"
            value={uiLang}
            onChange={setUiLang}
            items={[
              { id: 'en', label: 'English' },
              { id: 'hi', label: 'हिन्दी' },
            ]}
          />
        }
      />

      <div className={styles.assistant}>
        <section className={styles.chat} aria-label="Conversation" data-tour="chat">
          <div
            ref={logRef}
            className={styles.log}
            role="log"
            aria-label="Messages"
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrollable region
            tabIndex={0}
          >
            {!state.chat.length && (
              <div className={styles.hello} lang={uiLang}>
                <span className={styles.orb}>
                  <DemoIcon name="mic" size={30} />
                </span>
                <h2>{t.hello}</h2>
                <p>{t.help}</p>
              </div>
            )}
            {state.chat.map((message, index) => (
              <div
                key={message.id}
                className={styles.message}
                data-from={message.from}
                data-last={index === state.chat.length - 2 || undefined}
              >
                <p className={styles.who} lang={uiLang}>
                  {message.from === 'you' ? (message.voice ? t.heard : t.wrote) : t.name}
                  {message.voice && <DemoIcon name="mic" size={12} />}
                </p>
                <p className={styles.bubble} lang={message.lang === 'hi' ? 'hi' : undefined}>
                  {message.text}
                </p>
                <Attached message={message} latest={index === state.chat.length - 1} />
                {message.trail && (
                  <details className={styles.trail}>
                    <summary>
                      <DemoIcon name="shield" size={14} />
                      <span lang={uiLang}>{t.trail}</span>
                      <OutcomeBadge outcome={message.trail.outcome} />
                    </summary>
                    <CheckList trail={message.trail} />
                  </details>
                )}
              </div>
            ))}
            {thinking && (
              <div className={styles.message} data-from="you">
                <p className={styles.bubble}>{thinking}</p>
                <p className={styles.dots}>
                  <span />
                  <span />
                  <span />
                  <span className={styles.srOnly}>{t.thinking}</span>
                </p>
              </div>
            )}
          </div>

          <div className={styles.composer} data-tour="mic">
            {heard ? (
              <div className={styles.listening}>
                <p className={styles.listenLabel} lang={uiLang}>
                  {t.listening}
                </p>
                <div className={styles.wave} aria-hidden="true">
                  {Array.from({ length: 28 }, (_, index) => (
                    <span key={index} style={{ animationDelay: `${(index % 7) * 0.11}s` }} />
                  ))}
                </div>
                <p className={styles.transcript} aria-live="polite">
                  {spokenWords || '…'}
                </p>
              </div>
            ) : (
              <p className={styles.will}>
                <span lang={uiLang}>{t.will}:</span> <q>{sentence}</q>
              </p>
            )}
            <form
              className={styles.inputRow}
              onSubmit={event => {
                event.preventDefault();
                submit();
              }}
            >
              <button
                type="button"
                className={styles.mic}
                data-on={!!heard}
                disabled={!!thinking}
                aria-label={heard ? t.stop : `${t.speak} (simulated voice)`}
                onClick={() => setHeard(heard ? undefined : { text: sentence, count: 0 })}
              >
                <DemoIcon name={heard ? 'x' : 'mic'} size={26} />
              </button>
              <input
                className={styles.input}
                aria-label={t.type}
                placeholder={t.type}
                value={draft}
                onChange={event => setDraft(event.target.value)}
              />
              <DemoButton
                variant="primary"
                icon="send"
                type="submit"
                aria-label={t.send}
                disabled={busy || !draft.trim()}
              />
            </form>
          </div>
        </section>

        <div className={styles.side}>
          <Card title={t.story} data-tour="story">
            <Segmented<Lang>
              label="Sample sentence language"
              value={sample}
              onChange={id => {
                setSample(id);
                setChosen(undefined);
              }}
              items={(['en', 'hing', 'hi'] as const).map(id => ({ id, label: langNames[id] }))}
            />
            <ol className={styles.steps}>
              {storyTitles.map((title, index) => (
                <li key={title} data-done={index < step}>
                  <button
                    type="button"
                    className={styles.sample}
                    aria-pressed={sentence === story[sample][index]}
                    onClick={() => setChosen(story[sample][index])}
                  >
                    <span className={styles.stepMark}>
                      {index < step ? <DemoIcon name="check" size={14} /> : index + 1}
                    </span>
                    <span>
                      <strong>
                        {title}
                        {index < step && <span className={styles.srOnly}> (done)</span>}
                      </strong>
                      <span lang={sample === 'hi' ? 'hi' : undefined}>{story[sample][index]}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <h3 className={styles.subhead}>{t.more}</h3>
            <div className={styles.chips}>
              {extras.map(extra => (
                <button
                  key={extra.label}
                  type="button"
                  className={styles.chip}
                  aria-pressed={sentence === extra.text}
                  onClick={() => setChosen(extra.text)}
                >
                  {extra.label}
                </button>
              ))}
            </div>
            {!!voices.length && (
              <label className={styles.toggle}>
                <input
                  type="checkbox"
                  checked={readAloud}
                  onChange={event => {
                    setReadAloud(event.target.checked);
                    if (!event.target.checked) window.speechSynthesis.cancel();
                  }}
                />
                <span lang={uiLang}>{t.read}</span>
              </label>
            )}
            <p className={styles.note} lang={uiLang}>
              {t.simulated}
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}
