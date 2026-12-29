import type { MaterialCatalogItem, UserRole } from './database.types';

export const ACADEMY = {
  name: 'Skill Wings Academy',
  shortName: 'SWA',
  motto: 'Discipline · Passionate · Hard Work',
  founder: 'Abinaya',
  addressLine1: 'Venkatapuram, Prithvi Pakkam',
  addressLine2: 'Ambattur, Chennai, Tamil Nadu 600053',
  phoneDisplay: '+91 99764 61455',
  whatsappDigits:
    (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_WHATSAPP_NUMBER) || '919976461455',
  timezone: 'Asia/Kolkata',
  currency: 'INR',
} as const;

export const ROLE_HOME: Record<UserRole, string> = {
  ADMIN: '/admin',
  STAFF: '/staff',
  STUDENT: '/student',
  BUYER: '/library',
};

export interface CourseOffering {
  id: string;
  gradeLabel: string;
  gradeRange: number[];
  boards: Array<'MATRIC' | 'CBSE'>;
  subjects: string[];
  note: string;
  batchHint: string;
}

export const COURSE_OFFERINGS: CourseOffering[] = [
  {
    id: 'std-12',
    gradeLabel: '12th Standard',
    gradeRange: [12],
    boards: ['MATRIC'],
    subjects: ['Mathematics', 'Physics', 'Chemistry', 'Core Subjects'],
    note: 'Board-exam focused revision, weekly timed tests, and answer-writing discipline.',
    batchHint: 'Matric · Morning / Evening',
  },
  {
    id: 'std-11',
    gradeLabel: '11th Standard',
    gradeRange: [11],
    boards: ['MATRIC'],
    subjects: ['Mathematics', 'Physics', 'Chemistry', 'Core Subjects'],
    note: 'Strong conceptual foundation bridging school transitions into senior secondary.',
    batchHint: 'Matric · Evening Batch',
  },
  {
    id: 'std-10',
    gradeLabel: '10th Standard',
    gradeRange: [10],
    boards: ['MATRIC', 'CBSE'],
    subjects: ['Mathematics', 'Science', 'English', 'Social Science'],
    note: 'Separate Matric and CBSE batches with structured syllabus tracking and mock papers.',
    batchHint: 'Matric & CBSE · Dedicated Batches',
  },
  {
    id: 'std-9',
    gradeLabel: '9th Standard',
    gradeRange: [9],
    boards: ['MATRIC', 'CBSE'],
    subjects: ['Mathematics', 'Science', 'English', 'Social Science'],
    note: 'Early problem-solving habits and continuous school-exam monitoring.',
    batchHint: 'Matric & CBSE · Evening Batch',
  },
  {
    id: 'std-7-8',
    gradeLabel: '7th & 8th Standard',
    gradeRange: [7, 8],
    boards: ['MATRIC', 'CBSE'],
    subjects: ['Mathematics'],
    note: 'Focused Mathematics foundation building — arithmetic fluency, algebra, and geometry.',
    batchHint: 'Mathematics Only',
  },
];

/**
 * Starter public catalog shown until live Cloudflare D1 materials are populated.
 * Clearly labeled as illustrative preview items inside the UI.
 */
export const STARTER_MATERIALS: MaterialCatalogItem[] = [
  {
    id: 'mat-10-cbse-math-formulas',
    slug: '10th-cbse-maths-formula-compendium',
    title: '10th CBSE Mathematics — Formula & Theorem Compendium',
    description:
      'Chapter-wise identities, triangle/circle theorems, and quick-check examples formatted for last-week board revision.',
    grade: 10,
    board: 'CBSE',
    subject: 'Mathematics',
    category: 'Formula & Revision Sheets',
    isFree: false,
    pricePaise: 14900,
    defaultAccessDays: 120,
    pageCount: 42,
  },
  {
    id: 'mat-10-matric-sci-bank',
    slug: '10th-matric-science-question-bank',
    title: '10th Matric Science — Important 2, 4 & 7 Mark Bank',
    description:
      'Curated public-exam pattern questions organized by unit with crisp step-by-step marking checkpoints.',
    grade: 10,
    board: 'MATRIC',
    subject: 'Science',
    category: 'Chapter Question Banks',
    isFree: false,
    pricePaise: 19900,
    defaultAccessDays: 120,
    pageCount: 68,
  },
  {
    id: 'mat-12-matric-math-models',
    slug: '12th-matric-maths-model-papers',
    title: '12th Matric Mathematics — 5 Solved Model Papers',
    description:
      'Five full-length blueprint papers modeled on State Board difficulty with annotated solution steps.',
    grade: 12,
    board: 'MATRIC',
    subject: 'Mathematics',
    category: 'Board Model Papers',
    isFree: false,
    pricePaise: 24900,
    defaultAccessDays: 150,
    pageCount: 84,
  },
  {
    id: 'mat-8-math-starter',
    slug: '7th-8th-maths-foundations-sample',
    title: '7th & 8th Mathematics — Number Sense & Algebra Primer',
    description:
      'Core fractions, linear equations, and ratio drills used in our Ambattur foundation batches.',
    grade: 8,
    board: 'ALL',
    subject: 'Mathematics',
    category: 'Structured Study Notes',
    isFree: true,
    pricePaise: 0,
    defaultAccessDays: 365,
    pageCount: 18,
  },
];

export function formatINRFromPaise(paise: number): string {
  if (paise === 0) return 'Free';
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: Number.isInteger(rupees) ? 0 : 2,
  }).format(rupees);
}

export function formatIST(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: ACADEMY.timezone,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export function buildWhatsAppUrl(message: string): string {
  const digits = ACADEMY.whatsappDigits.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function getAppUrl(): string {
  const raw =
    (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_APP_URL) || 'http://localhost:3000';
  return raw.replace(/\/$/, '');
}
