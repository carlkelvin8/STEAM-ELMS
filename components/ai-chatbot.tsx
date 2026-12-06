'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bot, RotateCcw, Send, Sparkles, X } from 'lucide-react';

type ChatMessage = {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  time: string;
};

type IntentRule = {
  keywords: string[];
  reply: string;
};

const QUICK_PROMPTS = [
  'Demo accounts?',
  'How do I take a quiz?',
  'How to create a course?',
  'Ano ang meron sa LMS?'
];

const INTENT_RULES: IntentRule[] = [
  {
    keywords: ['hi', 'hello', 'hey', 'kamusta', 'kumusta', 'magandang', 'good morning', 'good afternoon', 'good evening'],
    reply:
      'Hello! 👋 Ako si Francis AI, ang built-in assistant ng Saint Francis LMS. Tanungin mo lang ako tungkol sa demo accounts, courses, quizzes, o kung paano gamitin ang Student, Instructor, at Admin portals!'
  },
  {
    keywords: ['reset', 'forgot', 'recover', 'change password', 'nakalimutan'],
    reply:
      'Para mag-reset ng password:\n1. Pumunta sa `/reset-password` (o i-click ang **Forgot password?** sa `/login`).\n2. Ilagay ang iyong registered email address at i-click ang **Send reset link**.\n*(Para sa mga seeded demo accounts, ang default password ay `Password123!`.)*'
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
      'May built-in **AR Labs** na ang Saint Francis LMS! Makikita ito sa sidebar ng Student (`/dashboard/ar-labs`), Instructor (`/instructor/ar-labs`), at Admin (`/admin/ar-labs`) portals, kabilang ang AR Solar System Explorer, AR Molecular & Atomic Lab, at AR 3D Polyhedra Studio.'
  },
  {
    keywords: ['ano', 'meron', 'features', 'help', 'tulong', 'about', 'what'],
    reply:
      'Sa Saint Francis LMS, puwede kang mag-explore ng:\n• Role-based workspaces (Student, Instructor, Admin)\n• Course, Module, at Lesson Builder\n• Auto-graded Quizzes & Assessments\n• Local SQLite persistence & analytics tracking.'
  }
];

const FALLBACK_REPLY =
  'Hindi ko pa sigurado ang sagot diyan (hard-coded assistant lang ako sa ngayon 😊). Subukan mong itanong ang tungkol sa: **demo accounts**, **courses**, **quizzes**, **student/instructor/admin portal**, o **SQLite**.';

function formatTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getBotReply(input: string): string {
  const normalized = input.trim().toLowerCase();
  for (const rule of INTENT_RULES) {
    if (rule.keywords.some((kw) => normalized.includes(kw))) {
      return rule.reply;
    }
  }
  return FALLBACK_REPLY;
}

const INITIAL_MESSAGE: ChatMessage = {
  id: 'welcome',
  sender: 'bot',
  text: 'Hi! 👋 Ako si Francis AI (hard-coded assistant). Paano kita matutulungan sa Saint Francis LMS ngayon?',
  time: ''
};

export function AiChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, typing, open]);

  function sendText(rawText: string) {
    const trimmed = rawText.trim();
    if (!trimmed || typing) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      time: formatTime()
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setTyping(true);

    window.setTimeout(() => {
      const botMsg: ChatMessage = {
        id: `b-${Date.now()}`,
        sender: 'bot',
        text: getBotReply(trimmed),
        time: formatTime()
      };
      setMessages((prev) => [...prev, botMsg]);
      setTyping(false);
    }, 320);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sendText(input);
  }

  function handleReset() {
    setMessages([INITIAL_MESSAGE]);
    setTyping(false);
  }

  return (
    <div className="sf-chatbot">
      {open ? (
        <section className="sf-chatbot__panel" aria-label="Francis AI Assistant">
          <header className="sf-chatbot__header">
            <div className="d-flex align-items-center gap-2">
              <span className="sf-chatbot__avatar">
                <Bot size={18} />
              </span>
              <div>
                <div className="sf-chatbot__title">Francis AI</div>
                <div className="sf-chatbot__subtitle">
                  <span className="sf-chatbot__dot" aria-hidden="true" />
                  Hard-coded LMS Assistant
                </div>
              </div>
            </div>
            <div className="d-flex align-items-center gap-1">
              <button
                type="button"
                className="sf-chatbot__icon-btn"
                onClick={handleReset}
                title="Reset conversation"
                aria-label="Reset conversation"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                className="sf-chatbot__icon-btn"
                onClick={() => setOpen(false)}
                title="Close chat"
                aria-label="Close chat"
              >
                <X size={16} />
              </button>
            </div>
          </header>

          <div ref={listRef} className="sf-chatbot__messages">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`sf-chatbot__msg ${msg.sender === 'user' ? 'sf-chatbot__msg--user' : 'sf-chatbot__msg--bot'}`}
              >
                <div className="sf-chatbot__bubble">{msg.text}</div>
                {msg.time ? <span className="sf-chatbot__time">{msg.time}</span> : null}
              </div>
            ))}

            {typing ? (
              <div className="sf-chatbot__msg sf-chatbot__msg--bot">
                <div className="sf-chatbot__bubble sf-chatbot__typing" aria-label="Typing">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            ) : null}
          </div>

          <div className="sf-chatbot__chips">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className="sf-chatbot__chip"
                onClick={() => sendText(prompt)}
                disabled={typing}
              >
                {prompt}
              </button>
            ))}
          </div>

          <form className="sf-chatbot__form" onSubmit={handleSubmit}>
            <input
              type="text"
              className="sf-chatbot__input"
              placeholder="Magtanong tungkol sa LMS..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              aria-label="Message Francis AI"
            />
            <button
              type="submit"
              className="sf-chatbot__send"
              disabled={!input.trim() || typing}
              aria-label="Send message"
            >
              <Send size={16} />
            </button>
          </form>
        </section>
      ) : null}

      <button
        type="button"
        className="sf-chatbot__launcher"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close AI Assistant' : 'Open AI Assistant'}
      >
        {open ? <X size={20} /> : <Sparkles size={20} />}
        <span>{open ? 'Close' : 'Ask AI'}</span>
      </button>
    </div>
  );
}
