// Stand-ins for the model: templates and simple rules that use what the visitor chose.
import type { Job, Mail, Profile } from './data';

export interface Change {
  id: string;
  section: string;
  current: string;
  proposed: string;
  reason: string;
}

export interface TailorPlan {
  summary: string;
  question: string;
  claimSkill: string;
  changes: Change[];
}

export interface Screening {
  question: string;
  answer: string;
}

export interface Materials {
  highlights: string;
  letter: string;
  answers: Screening[];
}

export const skillList = (skills: string) =>
  skills
    .split(',')
    .map(skill => skill.trim())
    .filter(Boolean);

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? '';

const joinWords = (words: readonly string[]) =>
  words.length < 2 ? (words[0] ?? '') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;

const matched = (job: Job, profile: Profile) => {
  const mine = skillList(profile.skills).map(skill => skill.toLowerCase());

  return job.skills.filter(skill => mine.includes(skill.toLowerCase()));
};

export function buildPlan(job: Job, profile: Profile): TailorPlan {
  const have = matched(job, profile);
  const missing = job.skills.find(skill => !have.includes(skill)) ?? 'mentoring other engineers';
  const lead = have.length ? joinWords(have.slice(0, 3)) : profile.role.toLowerCase();

  return {
    summary: `${job.company} is asking for ${joinWords(job.skills)}. Your resume supports ${have.length} of ${job.skills.length}. Lead with ${lead}.`,
    question: `The posting mentions ${missing}. Have you done this? Describe it in a line, or leave blank and it will not be claimed.`,
    claimSkill: missing,
    changes: [
      {
        id: 'summary',
        section: 'Summary',
        current: `${profile.role} with ${profile.years} years of experience.`,
        proposed: `${profile.role} with ${profile.years} years of experience in ${lead}, looking to do the same for ${job.company}.`,
        reason: `Puts the posting’s own terms in the first line for the ${job.title.toLowerCase()} role.`,
      },
      {
        id: 'bullet',
        section: 'Experience',
        current: 'Worked on shared components used by other teams.',
        proposed: `Built shared ${have[0] ?? 'frontend'} components used by three product teams, with documentation and review.`,
        reason: 'States ownership and reach instead of participation.',
      },
      {
        id: 'skills',
        section: 'Skills',
        current: profile.skills,
        proposed: [
          ...have,
          ...skillList(profile.skills).filter(skill => !have.includes(skill)),
        ].join(', '),
        reason: 'Moves the skills this posting names to the front. Nothing is added.',
      },
    ],
  };
}

export function buildMaterials(
  job: Job,
  profile: Profile,
  plan: TailorPlan,
  accepted: Readonly<Record<string, boolean>>,
  answer: string
): Materials {
  const extra = answer.trim().replace(/\.+$/, '');
  const highlights = plan.changes
    .filter(change => accepted[change.id])
    .map(change => `${change.section}: ${change.proposed}`);
  if (extra) highlights.push(`${plan.claimSkill}: ${extra}.`);

  const have = matched(job, profile);
  const strengths = have.length ? joinWords(have.slice(0, 3)) : 'frontend work';

  return {
    highlights: highlights.join('\n'),
    letter: [
      `Dear ${job.company} team,`,
      `I am applying for the ${job.title.toLowerCase()} role. I am a ${profile.role.toLowerCase()} with ${profile.years} years of experience, mostly in ${strengths}.`,
      `${job.summary} That is close to work I enjoy: making a busy interface clear, accessible and reliable.${extra ? ` On ${plan.claimSkill}: ${extra}.` : ''}`,
      `My notice period is ${profile.noticePeriod}. I would be glad to talk.`,
      `Kind regards,\n${profile.name}`,
    ].join('\n\n'),
    answers: [
      {
        question: `Why ${job.company}?`,
        answer: `Your product uses ${strengths}, which is where I do my best work, and ${(job.pros[0] ?? 'the role fits').replace(/^./, letter => letter.toLowerCase())}.`,
      },
      { question: 'What is your notice period?', answer: profile.noticePeriod },
      { question: 'What are your salary expectations?', answer: profile.expectedSalary },
    ],
  };
}

export function draftReply(mail: Mail, profile: Profile): string {
  const greeting = `Hi ${mail.from.includes('team') ? 'there' : firstName(mail.from)},`;
  const sign = `Kind regards,\n${firstName(profile.name)}`;
  const body =
    mail.outcome === 'interview'
      ? `Thank you, I would be glad to. I am free on Tuesday from 10:00 and on Thursday after 14:00. Tell me which suits you.`
      : mail.outcome === 'screen'
        ? `Thank you for getting back to me about ${mail.company}. I can do any weekday after 16:00 this week or next.`
        : mail.category === 'recruiter_outreach'
          ? `Thanks for thinking of me. I am open to a short call about ${mail.company}. Could you send the job description first? My notice period is ${profile.noticePeriod}.`
          : `Thank you for your message about “${mail.subject}”. Could you share the job title, salary range and location?`;

  return `${greeting}\n\n${body}\n\n${sign}`;
}

export interface Question {
  text: string;
  /** Words a good answer to this question tends to use. */
  expects: string[];
}

export function interviewQuestions(job: Job): Question[] {
  const [first = 'React', second = 'testing'] = job.skills;

  return [
    { text: `Why does the ${job.title.toLowerCase()} role at ${job.company} interest you?`, expects: [job.company, ...job.skills] },
    { text: `Tell me about something you built with ${first}. What was your part?`, expects: [first, 'built', 'team', 'users'] },
    { text: `Describe a problem you hit with ${second}. How did you solve it?`, expects: [second, 'because', 'found', 'fixed'] },
    { text: 'Tell me about a disagreement with a colleague and how it ended.', expects: ['listened', 'agreed', 'decided', 'we'] },
  ];
}

export interface Feedback {
  score: number;
  strengths: string[];
  improvements: string[];
  followUp: string;
}

export function scoreAnswer(question: Question, answer: string): Feedback {
  const text = answer.trim().toLowerCase();
  const words = text ? text.split(/\s+/).length : 0;
  const used = [...new Set(question.expects.filter(word => text.includes(word.toLowerCase())))];
  const hasNumber = /\d/.test(text);
  const hasOwn = /\b(i|my)\b/.test(text);
  const hasResult = /\b(so|result|resulted|cut|reduced|increased|improved|shipped|which meant|ended)\b/.test(text);
  const strengths: string[] = [];
  const improvements: string[] = [];

  if (words >= 40) strengths.push('Enough detail to follow what happened.');
  else improvements.push(`Only ${words} word${words === 1 ? '' : 's'}. Aim for 60 to 150: situation, what you did, result.`);
  if (hasOwn) strengths.push('You say what you did yourself.');
  else improvements.push('Use “I” for your own part, so it is clear what you did.');
  if (hasResult) strengths.push('You finish with an outcome.');
  else improvements.push('End with the result: what changed because of your work?');
  if (hasNumber) strengths.push('A number makes the claim concrete.');
  else improvements.push('Add one number, such as users, time saved or error rate.');
  if (used.length) strengths.push(`You connect to the question: ${joinWords(used.slice(0, 3))}.`);
  else improvements.push(`Tie it to the question, for example by mentioning ${question.expects[0]}.`);

  const score = Math.min(
    95,
    15 +
      Math.min(30, Math.round(words / 2)) +
      (hasOwn ? 10 : 0) +
      (hasResult ? 15 : 0) +
      (hasNumber ? 10 : 0) +
      Math.min(3, used.length) * 5
  );

  const followUp =
    words < 40
      ? 'Can you walk me through that in more detail?'
      : !hasResult
        ? 'And what was the result?'
        : !hasNumber
          ? 'How did you measure that it worked?'
          : used.length
            ? `You mentioned ${used[0]}. What would you do differently now?`
            : 'What would you do differently now?';

  return { score, strengths, improvements, followUp };
}
