'use client';

import { useState, type ElementType } from 'react';
import Link from 'next/link';
import { BookOpen, ClipboardList, FileText, Library, ListChecks, Plus, Route, Sparkles } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';

type ContentType = {
  label: string;
  description: string;
  icon: ElementType;
  color: string;
  href?: string;
  tag?: { label: string; kind: 'ai' | 'new' | 'soon' };
};

const contentTypes: ContentType[] = [
  {
    label: 'Course',
    description: 'Create and publish educational content for learners.',
    icon: BookOpen,
    color: 'blue',
    href: '/instructor#instructor-portal'
  },
  {
    label: 'Lesson',
    description: 'Add a lesson with text, media, and resources to a module.',
    icon: FileText,
    color: 'orange',
    href: '/instructor#instructor-portal'
  },
  {
    label: 'Quiz',
    description: 'Create an assessment that evaluates learners’ understanding of the material.',
    icon: ListChecks,
    color: 'yellow',
    href: '/instructor#assessment-builder',
    tag: { label: 'Auto-graded', kind: 'ai' }
  },
  {
    label: 'Assignment',
    description: 'Create assignments for learners to complete before a deadline.',
    icon: ClipboardList,
    color: 'indigo',
    href: '/instructor#assessment-builder'
  },
  {
    label: 'Learning path',
    description: 'Create a structured, sequenced journey for learners to follow.',
    icon: Route,
    color: 'pink',
    tag: { label: 'Coming soon', kind: 'soon' }
  },
  {
    label: 'Wiki',
    description: 'Create a knowledge base with information related to a course.',
    icon: Library,
    color: 'teal',
    tag: { label: 'Coming soon', kind: 'soon' }
  }
];

export function CreateContentButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
        <Plus size={16} /> New content
      </button>

      <Dialog open={open} onOpenChange={setOpen} title="Create new content">
        <div className="type-grid">
          {contentTypes.map(({ label, description, icon: Icon, color, href, tag }) => {
            const body = (
              <>
                <div className="type-card__head">
                  <span className={`sq sq--xs sq--${color}`}>
                    <Icon size={12} />
                  </span>
                  {label}
                  {tag ? (
                    <span className={`tag ms-auto ${tag.kind === 'ai' ? 'tag--ai' : tag.kind === 'new' ? 'tag--new' : ''}`}>
                      {tag.kind === 'ai' ? <Sparkles size={11} /> : null}
                      {tag.label}
                    </span>
                  ) : null}
                </div>
                <p>{description}</p>
              </>
            );

            return href ? (
              <Link key={label} href={href} className="type-card" onClick={() => setOpen(false)}>
                {body}
              </Link>
            ) : (
              <div key={label} className="type-card" aria-disabled="true">
                {body}
              </div>
            );
          })}
        </div>
        <div className="d-flex justify-content-end mt-4">
          <button type="button" className="btn btn-soft" onClick={() => setOpen(false)}>
            Cancel
          </button>
        </div>
      </Dialog>
    </>
  );
}
