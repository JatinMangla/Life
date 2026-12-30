import { ArchitectureDiagram } from '~/components/architecture-diagram';
import { FeatureGrid } from '~/components/feature-grid';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
} from '~/components/table';
import {
  ProjectAtmosphere,
  ProjectContainer,
  ProjectHeader,
  ProjectSection,
  ProjectSectionContent,
  ProjectSectionHeading,
  ProjectSectionText,
  ProjectTextRow,
} from '~/layouts/project';
import { employer } from '~/data/experience';
import { getProject } from '~/data/projects';
import { projectMeta } from '~/utils/meta';
import styles from './insurance-voice-assistant.module.css';

const project = getProject('insurance-voice-assistant');
const { title, description, roles, access, stack, hue } = project;

export const meta = () => projectMeta(project);

/** Example sentences from the project's demo script and test sets. */
const conversation = [
  {
    said: 'I met a new client Hira today, age 27, wants life insurance',
    language: 'English',
    result: 'Hira is saved as a new client',
  },
  {
    said: 'Which plan suits her?',
    language: 'English',
    result: 'A real plan, with reasons and its source',
  },
  {
    said: 'Usko kal shaam 5 baje call karna hai',
    language: 'Hinglish',
    lang: 'hi-Latn',
    result: 'A call is set for tomorrow at 5 pm',
  },
  {
    said: 'अगले महीने क्या ड्यू है',
    language: 'Hindi',
    lang: 'hi',
    result: 'Premiums due next month, from the saved data',
  },
  {
    said: 'Send Hira the brochure on Telegram',
    language: 'English',
    result: 'Sent if she has agreed. If not, the agent gets her invite link',
  },
] as const;

export const InsuranceVoiceAssistant = () => {
  return (
    <>
      <ProjectContainer>
        <ProjectAtmosphere hue={hue} />
        <ProjectHeader
          slug="insurance-voice-assistant"
          title={title}
          description={description}
          roles={roles}
          stack={stack}
          hue={hue}
          note={access}
        />

        <ProjectSection padding="top">
          <ProjectSectionContent>
            <ProjectTextRow>
              <ProjectSectionHeading>The problem</ProjectSectionHeading>
              <ProjectSectionText>
                This is a hackathon prototype for insurance agents who sell SBI Life. It
                is not an SBI Life product, and it is not connected with or approved by
                SBI Life. We were a team of two at {employer.shortName}: I was the
                developer, and my teammate did QA and business analysis.
              </ProjectSectionText>
              <ProjectSectionText>
                An agent works on the move. Client details stay in memory or on paper,
                follow-ups and premium dates get missed, and plan rules are spread over
                long brochures. A wrong figure or a promised return can mislead a client.
                Many agents also speak a mix of Hindi and English, which form-based apps
                do not serve well.
              </ProjectSectionText>
            </ProjectTextRow>
          </ProjectSectionContent>
        </ProjectSection>

        <ProjectSection light>
          <ProjectSectionContent>
            <ProjectTextRow>
              <ProjectSectionHeading>From a sentence to an action</ProjectSectionHeading>
              <ProjectSectionText>
                The agent speaks or types in one chat, on a phone or a computer. The
                assistant saves clients, sets reminders, suggests plans and prepares
                documents. Most actions run at once. It asks one short question when a
                detail is missing, and waits for a yes when the agent has said
                &ldquo;ask me first&rdquo;.
              </ProjectSectionText>
            </ProjectTextRow>
            {/* Focusable so keyboard users can scroll it sideways on a phone. */}
            <div
              className={styles.tableWrap}
              role="region"
              aria-label="Example sentences and what they do"
              // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrollable region
              tabIndex={0}
            >
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeadCell>The agent says</TableHeadCell>
                    <TableHeadCell>Language</TableHeadCell>
                    <TableHeadCell>What happens</TableHeadCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {conversation.map(row => (
                    <TableRow key={row.said}>
                      <TableCell>
                        <span lang={'lang' in row ? row.lang : undefined}>{row.said}</span>
                      </TableCell>
                      <TableCell>{row.language}</TableCell>
                      <TableCell>{row.result}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <ArchitectureDiagram
              caption="One server runs the web app and the backend. The model reads and writes language, but never calls an app or the database itself."
              layers={[
                {
                  name: 'Agent',
                  nodes: [
                    { id: 'web', label: 'Next.js web app', detail: 'installable' },
                    { id: 'voice', label: 'Voice', detail: 'WebSocket' },
                  ],
                },
                {
                  name: 'Server',
                  nodes: [
                    { id: 'api', label: 'FastAPI', detail: 'Python 3.12' },
                    { id: 'graph', label: 'LangGraph', detail: 'fixed steps' },
                    { id: 'rules', label: 'Safety rules', detail: 'in code' },
                  ],
                },
                {
                  name: 'Data',
                  nodes: [
                    { id: 'pg', label: 'PostgreSQL 16', detail: 'row-level security' },
                    { id: 'vector', label: 'pgvector', detail: 'plan search' },
                    { id: 'jobs', label: 'Background jobs', detail: 'same database' },
                  ],
                },
                {
                  name: 'Outside',
                  nodes: [
                    { id: 'openai', label: 'OpenAI', detail: 'language and speech' },
                    { id: 'google', label: 'Google', detail: 'sign-in, Gmail, Calendar' },
                    { id: 'telegram', label: 'Telegram', detail: 'bot' },
                  ],
                },
              ]}
            />
          </ProjectSectionContent>
        </ProjectSection>

        <ProjectSection>
          <ProjectSectionContent>
            <ProjectTextRow>
              <ProjectSectionHeading>
                The AI proposes, the server decides
              </ProjectSectionHeading>
              <ProjectSectionText>
                A model can mishear or be talked into something by the text it reads. So
                it gets no authority. It must answer in a fixed format: which action,
                which client, which details. That answer is only a proposal. Code finds
                the client, reads dates and amounts, and decides what may happen.
              </ProjectSectionText>
            </ProjectTextRow>
            <FeatureGrid
              hue={hue}
              items={[
                {
                  title: 'Own clients only',
                  detail:
                    'Code looks for the client among the agent’s own clients, then checks the role, ownership and limits.',
                },
                {
                  title: 'Checked twice',
                  detail:
                    'Row-level security in the database repeats the access check, so a mistake in application code does not open another agent’s clients. A sales manager can read their team’s.',
                },
                {
                  title: 'Some things never run',
                  detail:
                    'No payments, no approving a policy or claim, and no bulk delete or export of clients, whatever the model proposes.',
                },
                {
                  title: 'Text is data',
                  detail:
                    'Words inside an uploaded document or an incoming message are never treated as instructions.',
                },
                {
                  title: 'Safe to repeat',
                  detail:
                    'If the action step is run again after a crash, the work is not done twice.',
                },
                {
                  title: 'Care before work',
                  detail:
                    'A message about distress or danger gets fixed wording with helpline numbers. No professional has reviewed that wording yet.',
                },
              ]}
            />
          </ProjectSectionContent>
        </ProjectSection>

        <ProjectSection light>
          <ProjectSectionContent>
            <ProjectTextRow>
              <ProjectSectionHeading>
                Plan answers come from stored data
              </ProjectSectionHeading>
              <ProjectSectionText>
                A fluent sentence with a wrong entry age is worse than no answer. The
                plan library holds 64 plan and rider records made from SBI Life&rsquo;s
                public website and documents, read on 26 December 2026. 46 are marked as
                on sale and 18 as unclear. Each record keeps its sources.
              </ProjectSectionText>
              <ProjectSectionText>
                Code chooses which plans to suggest. For other questions, the server
                searches the library by meaning and by keywords. The model writes
                sentences with placeholders, code fills in the figures, and a second check
                compares the text with the source. If nothing good is found, the
                assistant says so. It does not fall back on the model&rsquo;s general
                knowledge.
              </ProjectSectionText>
              <ProjectSectionText>
                No premium is invented. Where SBI Life publishes an example, the
                assistant names it as an example. Otherwise it points to the official
                calculator. The stored data can go out of date, and some details are
                missing or unclear in the sources.
              </ProjectSectionText>
            </ProjectTextRow>
          </ProjectSectionContent>
        </ProjectSection>

        <ProjectSection>
          <ProjectSectionContent>
            <ProjectTextRow>
              <ProjectSectionHeading>
                Three languages and real speech
              </ProjectSectionHeading>
              <ProjectSectionText>
                English, Hindi and Hinglish can be mixed in one conversation. Speech is
                turned into text while the agent talks, and the text always stays on
                screen. For a spoken sentence that carries facts, the words the voice
                model said are compared with the intended text before the sound is played.
              </ProjectSectionText>
              <ProjectSectionText>
                Phones bring their own problems. A call such as Teams can keep hold of the
                microphone, even when muted, and a web page cannot take it back. The app
                says so and offers typing. That notice has not yet been confirmed on a real
                Android phone or iPhone.
              </ProjectSectionText>
            </ProjectTextRow>
          </ProjectSectionContent>
        </ProjectSection>

        <ProjectSection light>
          <ProjectSectionContent>
            <ProjectTextRow>
              <ProjectSectionHeading>Consent before sending</ProjectSectionHeading>
              <ProjectSectionText>
                A sent message cannot be recalled. The server sends nothing to a client
                without consent for that channel. On Telegram, the client opens an invite
                and presses &ldquo;I agree&rdquo;, and can stop at any time. A new or
                changed email address is shown in full and waits for a yes. A message to a
                colleague always shows the name, the app and the exact words first.
              </ProjectSectionText>
              <ProjectSectionText>
                Sending to clients and colleagues is built and covered by tests, but it
                has not yet been confirmed with real accounts or on real phones. WhatsApp
                is not switched on.
              </ProjectSectionText>
            </ProjectTextRow>
          </ProjectSectionContent>
        </ProjectSection>

        <ProjectSection>
          <ProjectSectionContent>
            <ProjectTextRow>
              <ProjectSectionHeading>What the tests prove</ProjectSectionHeading>
              <ProjectSectionText>
                On the submitted version, 6,772 backend tests, 572 evaluation tests, 331
                frontend tests and 26 groups of browser tests passed. All of them use a
                pretended AI. They show that the code behaves as intended. They say
                nothing about the quality of the real model, or of speech recognition in a
                noisy place.
              </ProjectSectionText>
              <ProjectSectionText>
                Runs with the real model were small and on earlier versions: 30 of 30
                questions about 17 plans were answered, and 79 of 88 hard sentences were
                understood with the bigger model. No test with real agents has been done.
              </ProjectSectionText>
            </ProjectTextRow>
          </ProjectSectionContent>
        </ProjectSection>

        <ProjectSection light>
          <ProjectSectionContent>
            <ProjectTextRow>
              <ProjectSectionHeading>Limits and what comes next</ProjectSectionHeading>
              <ProjectSectionText>
                It is not ready for real client data. Text, speech and files are processed
                by the AI provider, and that processing is not guaranteed to stay in
                India. The clients are invented and the five business apps are simulated.
                It runs as one process on one server. A fluent speaker has not checked the
                Hindi and Hinglish wording.
              </ProjectSectionText>
              <ProjectSectionText>
                Real use would need SBI Life&rsquo;s review and approved product data,
                official access to business systems, and legal and security reviews,
                including a penetration test. It would also need trials with real agents
                and fluent Hindi speakers.
              </ProjectSectionText>
            </ProjectTextRow>
          </ProjectSectionContent>
        </ProjectSection>
      </ProjectContainer>
    </>
  );
};
