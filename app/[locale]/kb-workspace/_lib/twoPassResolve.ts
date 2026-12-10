import rawData from '../_data/policies.json';
import rawCustomers from '../_data/customers.json';

const DEFAULT_LOB   = 'Personal Auto';
const DEFAULT_TOPIC = 'Liability';
const DEFAULT_STATE = 'FL';

interface PolicyBlock {
  BlockType: string;
  InternalName: string;
  Taxonomy: { LOB: string; Topic: string; Jurisdiction: string };
  CopyType: string;
  RichTextValue: string;
}

export type Customer = {
  id: string;
  firstName: string;
  lastName: string;
  initials: string;
  city: string;
  state: string;
  stateName: string;
  phone: string;
  email: string;
  policyNumber: string;
  lob: string;
  policyTier: string;
  status: string;
  vehicle: { year: number; make: string; model: string };
  callIntent: { topic: string; text: string };
};

export type HandlingNote = {
  noteContentHtml: string;
  severityLevel: string | null;
  ruleCategory: string | null;
  applicableState: string | null;
};

export type PolicyContent = {
  lob: string;
  topic: string;
  jurisdiction: string;
  jurisdictionName: string;
  pass: 1 | 2;
  corePrinciple: string | null;
  override: string | null;
  overrideLabel: string;
  proceduralSafeguard: string | null;
  disclosure: string | null;
  handlingNotes: HandlingNote[];
};

export type ResolvedContent = PolicyContent & { customer: Customer };

const STATE_NAMES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas',
  CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware',
  DC: 'Washington D.C.', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii',
  ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine',
  MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota',
  MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska',
  NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico',
  NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio',
  OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island',
  SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas',
  UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington',
  WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
};

export function resolveContent(
  lob: string,
  topic: string,
  jurisdiction?: string,
): PolicyContent {
  const raw  = jurisdiction?.toUpperCase() ?? DEFAULT_STATE;
  const code = STATE_NAMES[raw] ? raw : DEFAULT_STATE;

  const allBlocks = rawData.blocks as unknown as PolicyBlock[];

  const stateBlocks = allBlocks.filter(b =>
    b.Taxonomy.LOB === lob &&
    b.Taxonomy.Topic === topic &&
    b.Taxonomy.Jurisdiction === code
  );
  const nationalBlocks = allBlocks.filter(b =>
    b.Taxonomy.LOB === lob &&
    b.Taxonomy.Topic === topic &&
    b.Taxonomy.Jurisdiction === 'National'
  );

  const find = (copyType: string) =>
    stateBlocks.find(b => b.CopyType === copyType) ??
    nationalBlocks.find(b => b.CopyType === copyType) ??
    null;

  const corePrincipleBlock = nationalBlocks.find(b => b.CopyType === 'Core Principle') ?? null;
  const overrideBlock      = find('Jurisdictional Override');
  const safeguardBlock     = nationalBlocks.find(b => b.CopyType === 'Procedural Safeguard') ?? null;
  const disclosureBlock    = find('Statutory Disclosure');

  const pass: 1 | 2 = stateBlocks.some(b => b.CopyType === 'Jurisdictional Override') ? 1 : 2;

  return {
    lob,
    topic,
    jurisdiction: code,
    jurisdictionName: STATE_NAMES[code],
    pass,
    corePrinciple:       corePrincipleBlock?.RichTextValue ?? null,
    override:            overrideBlock?.RichTextValue ?? null,
    overrideLabel:       overrideBlock?.InternalName ?? `${code} - ${topic}`,
    proceduralSafeguard: safeguardBlock?.RichTextValue ?? null,
    disclosure:          disclosureBlock?.RichTextValue ?? null,
    handlingNotes:       [],
  };
}

export function twoPassResolve(rawSlug: string | undefined): ResolvedContent {
  const raw  = rawSlug?.toUpperCase() ?? DEFAULT_STATE;
  const code = STATE_NAMES[raw] ? raw : DEFAULT_STATE;

  const policy = resolveContent(DEFAULT_LOB, DEFAULT_TOPIC, code);

  const stateCustomers = (rawCustomers as Customer[]).filter(c => c.state === code);
  const pool = stateCustomers.length ? stateCustomers : (rawCustomers as Customer[]);
  const customer = pool[Math.floor(Math.random() * pool.length)];

  return { ...policy, customer };
}
