export interface ContactSubmission {
  name: string;
  email: string;
  company: string;
  message: string;
  intent: 'hiring' | 'project' | 'automation';
  category?: string;
}

export type ParseResult = { ok: true; value: ContactSubmission } | { ok: false; error: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_MESSAGE = 5000;
const MAX_NAME = 200;
const MAX_COMPANY = 200;
const MAX_EMAIL = 320; // RFC 5321/5322 maximum length for an email address.

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function parseContactSubmission(form: Record<string, unknown>): ParseResult {
  const name = text(form.name);
  const email = text(form.email);
  const company = text(form.company);
  const message = text(form.message);
  const intent = text(form.intent);

  if (!name) return { ok: false, error: 'Name is required.' };
  if (name.length > MAX_NAME) return { ok: false, error: 'Name is too long.' };
  if (!EMAIL.test(email)) return { ok: false, error: 'A valid email is required.' };
  if (email.length > MAX_EMAIL) return { ok: false, error: 'Email is too long.' };
  if (company.length > MAX_COMPANY) return { ok: false, error: 'Company is too long.' };
  if (!message) return { ok: false, error: 'Message is required.' };
  if (message.length > MAX_MESSAGE) {
    return { ok: false, error: 'Message is too long.' };
  }
  if (intent !== 'hiring' && intent !== 'project' && intent !== 'automation') {
    return { ok: false, error: 'Unknown intent.' };
  }

  if (intent === 'automation') {
    const engagement = text(form.engagement);
    const timing = text(form.timing);
    const budget = text(form.budget);
    const work = text(form.work);
    if (!automationOptions.work.includes(work) ||
        !Object.hasOwn(automationOptions.engagement, engagement) ||
        !Object.hasOwn(automationOptions.timing, timing) ||
        !Object.hasOwn(automationOptions.budget, budget)) {
      return { ok: false, error: 'Please select a valid option for each inquiry question.' };
    }
    const category = automationCategory(budget, engagement, timing);
    const details = [
      `Work: ${work}`,
      `Engagement: ${automationOptions.engagement[engagement]}`,
      `Timing: ${automationOptions.timing[timing]}`,
      `Budget: ${automationOptions.budget[budget]}`,
      '',
      message,
    ].join('\n');
    return { ok: true, value: { name, email, company, message: details, intent, category } };
  }

  return { ok: true, value: { name, email, company, message, intent } };
}


const automationOptions = {
  work: [
    'Client onboarding and handoffs',
    'Documents and internal workflows',
    'Client reporting',
    'Existing AI system',
    'Something else',
  ],
  engagement: {
    ongoing: 'Ongoing engineering',
    project: 'One scoped build',
    exploring: 'Still exploring',
  } as Record<string, string>,
  timing: {
    soon: 'Within 30 days',
    later: 'In 1–3 months',
    research: 'No date yet',
  } as Record<string, string>,
  budget: {
    monthly: '$1,000+/month for ongoing support',
    fixed: '$1,000+ for a one-time project',
    below: 'Below $1,000',
    unknown: 'Still deciding',
  } as Record<string, string>,
};

function automationCategory(budget: string, engagement: string, timing: string): string {
  if (budget === 'below') return 'Budget below target';
  if (budget === 'monthly' && engagement === 'ongoing') {
    return timing === 'soon' ? 'Retainer priority' : 'Retainer follow-up';
  }
  if (budget === 'fixed' && engagement === 'project') return 'Scoped project';
  return 'Discovery';
}
