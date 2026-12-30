// Every person, company, salary and message here is invented for the demo.

export interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  mode: 'Remote' | 'Hybrid' | 'On site';
  salary: string;
  source: 'Greenhouse' | 'Lever' | 'Ashby';
  postedDaysAgo: number;
  score: number;
  /** False while the job only has the rough keyword score. */
  analysed: boolean;
  skills: string[];
  pros: string[];
  cons: string[];
  security: string;
  outlook: string;
  summary: string;
}

export interface Profile {
  name: string;
  email: string;
  role: string;
  years: number;
  skills: string;
  desiredRoles: string;
  locations: string;
  noticePeriod: string;
  expectedSalary: string;
}

export const initialProfile: Profile = {
  name: 'Maya Fernandes',
  email: 'maya.fernandes@example.com',
  role: 'Frontend engineer',
  years: 4,
  skills: 'React, TypeScript, Accessibility, CSS, Design systems, Vite, Playwright, GraphQL',
  desiredRoles: 'Frontend engineer, Product engineer',
  locations: 'Bristol, London, remote',
  noticePeriod: '6 weeks',
  expectedSalary: '£62,000',
};

type Seed = [
  id: string,
  title: string,
  company: string,
  location: string,
  mode: Job['mode'],
  salary: string,
  source: Job['source'],
  postedDaysAgo: number,
  score: number,
  skills: string,
  summary: string,
  pros: string,
  cons: string,
  security: string,
  outlook: string,
];

const job = (
  [
    id,
    title,
    company,
    location,
    mode,
    salary,
    source,
    postedDaysAgo,
    score,
    skills,
    summary,
    pros,
    cons,
    security,
    outlook,
  ]: Seed,
  analysed = true
): Job => ({
  id,
  title,
  company,
  location,
  mode,
  salary,
  source,
  postedDaysAgo,
  score,
  analysed,
  skills: skills.split(', '),
  summary,
  pros: pros.split('|'),
  cons: cons.split('|'),
  security,
  outlook,
});

const analysedSeeds: Seed[] = [
  ['lumen', 'Senior frontend engineer', 'Lumenfold', 'London', 'Hybrid', '£68,000 to £78,000', 'Greenhouse', 1, 92, 'React, TypeScript, Design systems, Accessibility', 'Owns the component library behind an energy-billing product used by housing providers.', 'Design system ownership matches your last two years|Accessibility is a stated requirement, not an extra|Salary sits above your expectation', 'Asks for 5 years; you have 4|Two days a week in London', 'Good: profitable for three years', 'Strong: a route to lead on design systems'],
  ['harbour', 'Frontend engineer', 'Harbourlight Health', 'Remote, UK', 'Remote', '£60,000 to £68,000', 'Ashby', 2, 89, 'React, TypeScript, Accessibility, Playwright', 'Builds the patient booking journey for community clinics.', 'Fully remote|WCAG AA is in the job description|Test culture matches your Playwright work', 'Includes an on-call week every two months', 'Good: multi-year public sector contracts', 'Strong: regulated product experience travels well'],
  ['tidewell', 'Product engineer', 'Tidewell', 'Bristol', 'Hybrid', '£58,000 to £70,000', 'Lever', 3, 87, 'React, TypeScript, GraphQL, CSS', 'Small product team building scheduling tools for trades businesses.', 'Local office in Bristol|Work spans research to release|GraphQL already on your resume', 'Some Node back-end work expected|Team of six, so little specialisation', 'Fair: seed funded, 20 months of runway stated', 'Good: broad experience, less depth'],
  ['cobalt', 'UI engineer, design systems', 'Cobalt Orchard', 'Remote, Europe', 'Remote', '£65,000 to £75,000', 'Greenhouse', 4, 86, 'Design systems, React, CSS, Accessibility', 'Maintains tokens, components and documentation for four product teams.', 'Pure design system role|Remote with two team weeks a year', 'Token pipeline tooling is new to you|Documentation-heavy', 'Good: established software business', 'Strong within design systems, narrower outside'],
  ['pennant', 'Frontend engineer', 'Pennant Freight', 'London', 'Hybrid', '£55,000 to £65,000', 'Greenhouse', 5, 81, 'React, TypeScript, Vite', 'Shipment tracking dashboards with large tables and maps.', 'Stack matches almost exactly|Clear levelling framework', 'Map rendering experience preferred|Three office days', 'Good: growing logistics firm', 'Good: data-dense interface work'],
  ['fern', 'React engineer', 'Fernway Learning', 'Remote, UK', 'Remote', '£54,000 to £62,000', 'Ashby', 6, 79, 'React, TypeScript, Accessibility', 'Course player and authoring tools for adult education.', 'Accessibility matters to the product|Four and a half day week', 'Top of range matches your expectation only', 'Fair: depends on grant renewals', 'Steady, slower pace'],
  ['quill', 'Web platform engineer', 'Quillstone', 'Manchester', 'Hybrid', '£62,000 to £72,000', 'Lever', 8, 76, 'TypeScript, Vite, Playwright, CI', 'Build tooling, testing and performance for a publishing platform.', 'Deep platform work|Testing is valued', 'Manchester office twice a month|Less visual work than you list', 'Good: owned by a larger group', 'Good: a step towards platform roles'],
  ['ember', 'Full stack engineer', 'Emberline', 'Bristol', 'On site', '£50,000 to £60,000', 'Greenhouse', 9, 68, 'React, Node, PostgreSQL', 'Point of sale software for independent cafés.', 'Bristol based|Direct customer contact', 'Half the role is back end|Five days on site|Below your salary expectation', 'Fair: small and bootstrapped', 'Mixed: little frontend mentoring'],
  ['nimbus', 'Frontend engineer, growth', 'Nimbus Pantry', 'London', 'Hybrid', '£60,000 to £70,000', 'Ashby', 10, 72, 'React, TypeScript, Experimentation', 'Sign-up and checkout experiments for a grocery delivery service.', 'Measurable impact|Modern stack', 'Heavy experiment cadence|Marketing-led roadmap', 'Uncertain: consumer delivery is volatile', 'Good for product sense'],
  ['orbit', 'Lead frontend engineer', 'Orbit Ledger', 'London', 'Hybrid', '£85,000 to £95,000', 'Greenhouse', 11, 63, 'React, TypeScript, Leadership', 'Leads five engineers on an accounting product.', 'Large step in scope and pay', 'Asks for line management you have not done|Asks for 7 years', 'Good: late-stage and funded', 'Strong, but likely a stretch today'],
  ['saffron', 'Design engineer', 'Saffron Studio', 'Remote, UK', 'Remote', '£56,000 to £66,000', 'Lever', 12, 84, 'React, CSS, Design systems, Motion', 'Prototypes and production interfaces for agency clients.', 'CSS craft is central|Remote', 'Agency deadlines|Motion work is a smaller part of your resume', 'Fair: agency revenue varies', 'Good portfolio material'],
  ['kestrel', 'Frontend engineer', 'Kestrel Grid', 'Cardiff', 'Hybrid', '£52,000 to £60,000', 'Greenhouse', 14, 74, 'React, TypeScript, Charts', 'Monitoring screens for a water network operator.', 'Meaningful infrastructure product|One office day', 'Pay below your expectation', 'Very good: utility backed', 'Steady'],
  ['marlow', 'Mobile engineer', 'Marlow Transit', 'Remote, UK', 'Remote', '£60,000 to £72,000', 'Ashby', 15, 41, 'Swift, Kotlin', 'Native apps for regional bus ticketing.', 'Remote|Public transport product', 'Native mobile only; no React|Would restart your seniority', 'Good: contracted revenue', 'Poor fit for your direction'],
  ['bramble', 'Accessibility engineer', 'Bramble Civic', 'Remote, UK', 'Remote', '£58,000 to £66,000', 'Lever', 16, 83, 'Accessibility, React, CSS', 'Audits and fixes council services with in-house teams.', 'Your accessibility work is the core of the job|Remote', 'More auditing than building', 'Good: framework supplier', 'Strong specialist path'],
  ['juniper', 'Frontend developer', 'Juniper Vale', 'Birmingham', 'Hybrid', '£45,000 to £52,000', 'Greenhouse', 18, 57, 'JavaScript, CSS, WordPress', 'Marketing sites for a property group.', 'Predictable work', 'Below your level and salary|Older stack', 'Good: large parent company', 'Limited'],
];

const quickSeeds: Seed[] = [
  ['solstice', 'Frontend engineer', 'Solstice Works', 'Remote, UK', 'Remote', 'Not stated', 'Ashby', 2, 70, 'React, TypeScript', 'Internal tools for a solar installer.', 'Title and skills match your profile', 'Not analysed yet', 'Not assessed', 'Not assessed'],
  ['wren', 'Product engineer', 'Wrenfield', 'London', 'Hybrid', 'Not stated', 'Lever', 4, 66, 'TypeScript, GraphQL', 'Customer portal for a pensions administrator.', 'Skills partly match your profile', 'Not analysed yet', 'Not assessed', 'Not assessed'],
  ['copper', 'UI developer', 'Copperleaf Labs', 'Bath', 'Hybrid', 'Not stated', 'Greenhouse', 7, 61, 'CSS, React', 'Interfaces for lab booking software.', 'Skills partly match your profile', 'Not analysed yet', 'Not assessed', 'Not assessed'],
];

/** Appear when the visitor checks the company boards. */
const freshSeeds: Seed[] = [
  ['violet', 'Frontend engineer, platform', 'Violet Harbour', 'Bristol', 'Hybrid', '£63,000 to £73,000', 'Greenhouse', 0, 90, 'React, TypeScript, Design systems, Vite', 'Shared frontend foundations for a climate reporting product.', 'Bristol office|Design system and build tooling together|Salary above your expectation', 'Fast-moving team', 'Good: raised a Series B this year', 'Strong'],
  ['larch', 'React engineer', 'Larchmont Care', 'Remote, UK', 'Remote', '£57,000 to £64,000', 'Lever', 0, 82, 'React, Accessibility, Playwright', 'Rota and care-note tools for home care teams.', 'Remote|Accessibility and testing both named', 'Legacy screens to migrate', 'Good', 'Good'],
];

export const seedJobs: Job[] = [
  ...analysedSeeds.map(seed => job(seed)),
  ...quickSeeds.map(seed => job(seed, false)),
];

export const freshJobs: Job[] = freshSeeds.map(seed => job(seed));

export type MailCategory =
  'applied_reply' | 'recruiter_outreach' | 'job_alert' | 'bulk_requirement';

export interface Mail {
  id: string;
  from: string;
  address: string;
  subject: string;
  daysAgo: number;
  category: MailCategory;
  company?: string;
  body: string;
  summary: string;
  action?: string;
  /** What this reply means for the application, when it is one. */
  outcome?: 'replied' | 'screen' | 'interview' | 'rejected';
}

export const seedMail: Mail[] = [
  { id: 'm1', from: 'Priya Nandakumar', address: 'priya@example.com', subject: 'Your application to Northwind Atlas', daysAgo: 0, category: 'applied_reply', company: 'Northwind Atlas', body: 'Hi Maya, thank you for applying. We would like to invite you to a 45 minute technical interview next week. Could you send two times that work for you?', summary: 'Invitation to a technical interview. They want two times.', action: 'Send two times', outcome: 'interview' },
  { id: 'm2', from: 'Tom Okafor', address: 'tom.okafor@example.com', subject: 'Frontend role at a climate start-up', daysAgo: 1, category: 'recruiter_outreach', company: 'Greenmantle', body: 'Hi Maya, I am recruiting for Greenmantle, who need a React engineer with accessibility experience. Salary to £70,000, remote. Are you open to a short call?', summary: 'A recruiter asks for a short call about a remote React role.', action: 'Say yes or no to a call' },
  { id: 'm3', from: 'Marigold Money hiring team', address: 'careers@example.com', subject: 'Next step: introductory call', daysAgo: 2, category: 'applied_reply', company: 'Marigold Money', body: 'Thanks for your application. We would like a 20 minute introductory call with our engineering manager. Please reply with your availability.', summary: 'Screening call offered.', action: 'Reply with availability', outcome: 'screen' },
  { id: 'm4', from: 'Juno Park Foods', address: 'no-reply@example.com', subject: 'An update on your application', daysAgo: 6, category: 'applied_reply', company: 'Juno Park Foods', body: 'Thank you for your interest. We have decided not to take your application further on this occasion.', summary: 'Rejection. Nothing to answer.', outcome: 'rejected' },
  { id: 'm5', from: 'Job board alerts', address: 'alerts@example.com', subject: '6 new frontend roles near Bristol', daysAgo: 1, category: 'job_alert', body: 'New this week: Frontend Developer, React Engineer, UI Developer and three more roles matching your saved search.', summary: 'Automated list of six roles.' },
  { id: 'm6', from: 'Talent Bridge Consulting', address: 'bulk@example.com', subject: 'Urgent requirement: React, Angular, Java, .NET', daysAgo: 3, category: 'bulk_requirement', body: 'Dear candidate, we have multiple urgent openings. Kindly share your updated resume, current salary and notice period.', summary: 'Consultancy blast sent to many people.' },
];

export interface Finding {
  id: string;
  area: 'Impact' | 'Clarity' | 'Keywords' | 'Format';
  issue: string;
  current: string;
  rewrite: string;
  /** Says when the rewrite adds a fact the resume did not have. */
  check?: string;
  gain: number;
}

export const findings: Finding[] = [
  { id: 'f1', area: 'Impact', issue: 'Describes a task, not a result.', current: 'Responsible for the checkout page.', rewrite: 'Rebuilt the checkout page in React and TypeScript, cutting abandoned orders by 18%.', check: 'Confirm the 18% figure is yours before using it.', gain: 6 },
  { id: 'f2', area: 'Keywords', issue: 'Accessibility work is not named the way recruiters search for it.', current: 'Made the site easier to use for everyone.', rewrite: 'Brought 40 screens to WCAG 2.2 AA with keyboard and screen reader testing.', check: 'Confirm the number of screens.', gain: 7 },
  { id: 'f3', area: 'Clarity', issue: 'Long sentence with three ideas.', current: 'Worked with design and also helped newer people and wrote components that other teams used.', rewrite: 'Built a shared component library with design, now used by three teams, and mentored two new engineers.', gain: 4 },
  { id: 'f4', area: 'Impact', issue: 'No sign of scale or outcome for testing work.', current: 'Added some automated tests.', rewrite: 'Added Playwright tests to the five busiest journeys, so releases moved from fortnightly to twice a week.', check: 'Confirm the release frequency.', gain: 5 },
  { id: 'f5', area: 'Format', issue: 'The skills line mixes tools and traits.', current: 'Skills: React, hard worker, CSS, team player, TypeScript.', rewrite: 'Skills: React, TypeScript, CSS, accessibility, design systems, Playwright, GraphQL.', gain: 3 },
];

export interface PastApplication {
  company: string;
  title: string;
  daysAgo: number;
  score: number;
  outcome: 'applied' | 'replied' | 'screen' | 'interview' | 'offer' | 'rejected' | 'ghosted';
}

export const history: PastApplication[] = [
  { company: 'Northwind Atlas', title: 'Frontend engineer', daysAgo: 8, score: 88, outcome: 'replied' },
  { company: 'Marigold Money', title: 'Product engineer', daysAgo: 6, score: 85, outcome: 'applied' },
  { company: 'Juno Park Foods', title: 'React developer', daysAgo: 16, score: 66, outcome: 'applied' },
  { company: 'Silverbirch', title: 'UI engineer', daysAgo: 4, score: 80, outcome: 'applied' },
  { company: 'Halcyon Rail', title: 'Frontend engineer', daysAgo: 13, score: 82, outcome: 'screen' },
  { company: 'Moorgate Robotics', title: 'Web engineer', daysAgo: 20, score: 71, outcome: 'rejected' },
  { company: 'Plover Books', title: 'Frontend developer', daysAgo: 23, score: 64, outcome: 'ghosted' },
  { company: 'Ridgeway Energy', title: 'Senior frontend engineer', daysAgo: 27, score: 86, outcome: 'interview' },
  { company: 'Tamsin & Co', title: 'Design engineer', daysAgo: 31, score: 78, outcome: 'applied' },
  { company: 'Brightwater', title: 'React engineer', daysAgo: 37, score: 69, outcome: 'ghosted' },
  { company: 'Foxglove Travel', title: 'Frontend engineer', daysAgo: 44, score: 75, outcome: 'rejected' },
  { company: 'Alder Street', title: 'Product engineer', daysAgo: 50, score: 73, outcome: 'applied' },
];
