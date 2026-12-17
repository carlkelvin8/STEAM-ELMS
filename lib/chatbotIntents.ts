export type IntentRule = {
  keywords: string[];
  reply: string;
};

export const QUICK_PROMPTS = [
  'Demo accounts?',
  'How do I take a quiz?',
  'How to create a course?',
  'Ano ang meron sa LMS?'
];

export const INTENT_RULES: IntentRule[] = [
  {
    keywords: ['hi', 'hello', 'hey', 'kamusta', 'kumusta', 'magandang', 'good morning', 'good afternoon', 'good evening'],
    reply:
      'Hello! 👋 Ako si STEAM-CCW AI, ang built-in assistant ng STEAM-CCW Learning Platform. Tanungin mo lang ako tungkol sa demo accounts, courses, quizzes, 3D AR/VR Campus Studio, o Student, Instructor, at Admin portals!'
  },
  {
    keywords: ['reset', 'forgot', 'recover', 'change password', 'nakalimutan'],
    reply:
      'Para mag-reset ng password:\n1. Pumunta sa /reset-password (o i-click ang "Forgot password?" sa /login).\n2. Ilagay ang iyong registered email address at i-click ang "Send reset link".\n(Para sa mga seeded demo accounts, ang default password ay Password123!.)'
  },
  {
    keywords: ['demo', 'account', 'login', 'sign in', 'password', 'email', 'pasok', 'paano mag login'],
    reply:
      'Narito ang mga seeded local SQLite demo accounts (lahat ay gumagamit ng password: `Password123!`):\n• Student: `student@saintfrancis.edu` (/dashboard)\n• Instructor: `instructor@saintfrancis.edu` (/instructor)\n• Admin: `admin@saintfrancis.edu` (/admin)'
  },
  {
    keywords: ['quiz', 'assessment', 'exam', 'test', 'attempt', 'score', 'grade', 'grading'],
    reply:
      'Sa Assessments & Quizzes:\n• Students: Pumunta sa `/dashboard` para sagutan ang mga naka-assign na quiz. Ang multiple choice, boolean, at short answer ay auto-graded agad!\n• Instructors: Pumunta sa `/instructor` para gumawa ng assessments, magdagdag ng questions, at mag-grade ng essays.'
  },
  {
    keywords: ['create course', 'gumawa', 'instructor', 'module', 'lesson', 'builder', 'upload'],
    reply:
      'Bilang Instructor (`/instructor`), puwede kang:\n1. Gumawa ng bagong Course (title, summary, level, status)\n2. Magdagdag ng Modules sa loob ng course\n3. Mag-create ng Lessons at mag-attach ng learning materials\n4. Gumawa ng Quizzes at Question Banks.'
  },
  {
    keywords: ['student', 'dashboard', 'enroll', 'progress', 'certificate', 'aaral'],
    reply:
      'Sa Student Portal (`/dashboard`), makikita mo ang iyong active enrollments, course progress percentage, upcoming lessons, quizzes/assessments, at learning history.'
  },
  {
    keywords: ['admin', 'administrator', 'user', 'role', 'institution', 'manage'],
    reply:
      'Ang Administrator Portal (`/admin`) ay para sa user & role management (student, instructor, administrator), institution settings, at platform-wide oversight.'
  },
  {
    keywords: ['sqlite', 'database', 'db', 'local', 'supabase', 'data'],
    reply:
      'Ang website na ito ay tumatakbo ngayon nang lokal gamit ang SQLite (`database/local.sqlite`) via Node.js `node:sqlite`. Lahat ng courses, users, quizzes, at attempts ay naka-save sa local SQLite file.'
  },
  {
    keywords: ['augment', 'ar ', 'ar labs', 'augmented', '3d', 'vr', 'webxr'],
    reply:
      'May built-in AR/VR Studio na ang STEAM-CCW! Makikita ito sa sidebar ng Student (/dashboard/ar-labs), Instructor (/instructor/ar-labs), at Admin (/admin/ar-labs) portals, kabilang ang 3D School Campus VR Builder, Custom 3D Model Maker, Class VR Gallery, at AR Solar System Explorer.'
  },
  {
    keywords: ['ano', 'meron', 'features', 'help', 'tulong', 'about', 'what'],
    reply:
      'Sa STEAM-CCW, puwede kang mag-explore ng:\n• Role-based workspaces (Student, Instructor, Admin)\n• Course, Module, at Lesson Builder\n• Auto-graded Quizzes & Assessments\n• Photorealistic 3D VR Campus Studio & Custom 3D Model Maker\n• Local SQLite persistence & analytics tracking.'
  }
];

export const FALLBACK_REPLY =
  'Hindi ko pa sigurado ang sagot diyan (hard-coded assistant lang ako sa ngayon 😊). Subukan mong itanong ang tungkol sa: demo accounts, courses, quizzes, student/instructor/admin portal, o SQLite.';

function matchesKeyword(normalized: string, rawKeyword: string): boolean {
  const kw = rawKeyword.trim().toLowerCase();
  if (!kw) return false;
  // Use word boundaries for short tokens (e.g. "hi", "hey", "db", "ar", "vr", "3d")
  // so common words like "this", "which", "history", "feedback", or "calendar" don't false-match.
  if (kw.length <= 3 && /^[a-z0-9]+$/.test(kw)) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}\\b`).test(normalized);
  }
  return normalized.includes(kw);
}

export function getBotReply(input: string): string {
  const normalized = input.trim().toLowerCase();
  for (const rule of INTENT_RULES) {
    if (rule.keywords.some((kw) => matchesKeyword(normalized, kw))) {
      return rule.reply;
    }
  }
  return FALLBACK_REPLY;
}
