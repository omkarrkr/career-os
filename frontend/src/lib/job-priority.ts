export type JobPriority = 'required' | 'preferred' | 'unspecified';
export const priorityLabels: Record<JobPriority, string> = {
  required: 'Required',
  preferred: 'Nice to have',
  unspecified: 'Unspecified',
};

export const normalizePhrase = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}+#]*/gu)?.join(' ') ?? '';
const required = /\b(?:required|requirements?|must[\s-]+haves?|mandatory|minimum qualifications)\b/i;
const preferred = /\b(?:preferred|nice[\s-]+to[\s-]+haves?|optional|bonus|a plus|desirable|good[\s-]+to[\s-]+have)\b/i;
const negated = /\b(?:not|never)\s+(?:a\s+)?(?:required|mandatory|optional|preferred|requirement)\b|\bno\s+(?:requirement|need)\b/i;
const otherHeading = /^(?:responsibilities|about (?:us|the role)|benefits|what (?:you.ll do|we offer)|how to apply|qualifications|skills|job description)\s*:?$/i;
const heading = /^(?:required(?:\s+(?:skills|qualifications|experience))?|requirements?|minimum qualifications|must[\s-]+haves?|preferred(?:\s+(?:skills|qualifications|experience))?|nice[\s-]+to[\s-]+haves?|bonus(?: skills)?|optional(?: skills)?)(?=\s*:|\s*$)/i;

function explicitPriority(text: string): JobPriority {
  if (negated.test(text) || required.test(text) === preferred.test(text)) return 'unspecified';
  return required.test(text) ? 'required' : 'preferred';
}

export function inferJobPriorities(description: string, phrases: string[]): Map<string, JobPriority> {
  const matches = new Map(phrases.map(phrase => [normalizePhrase(phrase), new Set<JobPriority>()]));
  let section: JobPriority = 'unspecified';
  for (const rawLine of description.split(/\r?\n/)) {
    const line = rawLine.trim().replace(/^[-•*#]+\s*|^\d+[.)]\s+/u, '');
    if (!line) continue;
    const label = line.match(heading)?.[0];
    const body = label ? line.slice(label.length).replace(/^\s*:\s*/, '') : line;
    const inlinePriority = label ? explicitPriority(label.replace(/-/g, ' ')) : undefined;
    if (label) section = body ? 'unspecified' : inlinePriority ?? 'unspecified';
    else if (otherHeading.test(line) || /^[^:]{1,60}:$/.test(line)) section = 'unspecified';
    const clauses = body.split(/;|[.!?]\s+|\s+\b(?:but|whereas)\b\s+/i);
    for (const [index, clause] of clauses.entries()) {
      const words = ' ' + normalizePhrase(clause) + ' ';
      const hasQualifier = required.test(clause) || preferred.test(clause) || negated.test(clause);
      const level = hasQualifier ? explicitPriority(clause) : (index === 0 ? inlinePriority : undefined) ?? section;
      for (const [phrase, levels] of matches) {
        if (phrase && words.includes(' ' + phrase + ' ')) levels.add(level);
      }
    }
  }
  return new Map([...matches].map(([phrase, levels]) => {
    const requiredHit = levels.has('required');
    const preferredHit = levels.has('preferred');
    return [phrase, requiredHit === preferredHit ? 'unspecified' : requiredHit ? 'required' : 'preferred'];
  }));
}
