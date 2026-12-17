'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bot, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { getBotReply, QUICK_PROMPTS } from '@/lib/chatbotIntents';

type ChatMessage = {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  time: string;
};

function formatTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const INITIAL_MESSAGE: ChatMessage = {
  id: 'welcome',
  sender: 'bot',
  text: "Hi! 👋 I'm STEAM-CCW AI, your Learning Platform guide. How can I help you today?",
  time: ''
};

export function AiChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const listRef = useRef<HTMLDivElement | null>(null);
  const replyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (replyTimerRef.current !== null) {
        window.clearTimeout(replyTimerRef.current);
      }
    };
  }, []);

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

    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
    }
    replyTimerRef.current = window.setTimeout(() => {
      replyTimerRef.current = null;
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
    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    setMessages([INITIAL_MESSAGE]);
    setTyping(false);
  }

  return (
    <div className="sf-chatbot">
      {open ? (
        <section className="sf-chatbot__panel" aria-label="STEAM-CCW AI Assistant">
          <header className="sf-chatbot__header">
            <div className="d-flex align-items-center gap-2">
              <span className="sf-chatbot__avatar">
                <Bot size={18} />
              </span>
              <div>
                <div className="sf-chatbot__title">STEAM-CCW AI</div>
                <div className="sf-chatbot__subtitle">
                  <span className="sf-chatbot__dot" aria-hidden="true" />
                  LMS Learning Assistant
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

          <div ref={listRef} className="sf-chatbot__messages" role="log" aria-live="polite" aria-label="Chat messages">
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
              aria-label="Message STEAM-CCW AI"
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
        aria-expanded={open}
        aria-label={open ? 'Close AI Assistant' : 'Open AI Assistant'}
      >
        {open ? <X size={20} aria-hidden="true" /> : <Sparkles size={20} aria-hidden="true" />}
        <span>{open ? 'Close' : 'Ask AI'}</span>
      </button>
    </div>
  );
}
