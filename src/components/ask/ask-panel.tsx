"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { SUGGESTIONS } from "@/components/ask/ask-store";
import { scrollToTarget, setScrollLocked } from "@/components/experience/smooth-scroll";
import { Arrow } from "@/components/ui/roll-text";
import { site } from "@/config/site";
import { cn } from "@/lib/cn";
import { gsap, useGSAP } from "@/lib/gsap";

type Source = { id: string; title: string; href: string };
type Message =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "assistant"; text: string; sources: Source[]; status: "streaming" | "done" | "error"; note?: string; sig?: string };

const MAX = 500;

let nextId = 0;

/**
 * "Ask the portfolio": a side panel where visitors question the site's
 * content. Answers come from /api/ask (SubQ Savant, grounded in the site's
 * own copy) and stream in with links to where the facts live.
 */
export function AskPanel({
  open,
  onClose,
  pending = null,
  onPendingSent,
}: {
  open: boolean;
  onClose: () => void;
  /** A question typed outside the panel (the hero composer), sent as soon as the panel is open. */
  pending?: string | null;
  onPendingSent?: () => void;
}) {
  const pathname = usePathname();
  const panel = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const abort = useRef<AbortController | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [offline, setOffline] = useState(false);
  const busy = messages.some((m) => m.role === "assistant" && m.status === "streaming");

  /* Enter and leave: the panel slides in from the right; the page dims behind. */
  useGSAP(
    () => {
      const el = panel.current;
      const shade = backdrop.current;
      if (!el || !shade) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (open) {
        gsap.set([el, shade], { visibility: "visible" });
        if (reduce) return void gsap.set(shade, { opacity: 1 });
        gsap.fromTo(shade, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "power2.out" });
        gsap.fromTo(el, { xPercent: 100 }, { xPercent: 0, duration: 0.9, ease: "expo.out" });
      } else {
        const hide = () => void gsap.set([el, shade], { visibility: "hidden" });
        if (reduce) return hide();
        gsap.to(shade, { opacity: 0, duration: 0.4, ease: "power2.in" });
        gsap.to(el, { xPercent: 100, duration: 0.6, ease: "expo.in", onComplete: hide });
      }
    },
    { dependencies: [open] },
  );

  /* While open: scroll lock, focus held inside, Escape closes. */
  useEffect(() => {
    if (!open) return;
    setScrollLocked(true);
    const el = panel.current;
    input.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab" || !el) return;
      const focusable = [...el.querySelectorAll<HTMLElement>("a, button, textarea")].filter((f) => !f.hasAttribute("disabled"));
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!el.contains(document.activeElement)) {
        // Focus fell out (a control became disabled): bring it back in.
        event.preventDefault();
        first?.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      setScrollLocked(false);
    };
  }, [open, onClose]);

  useEffect(() => () => abort.current?.abort(), []);

  // Keep the composer above the on-screen keyboard. Desktop has no inset.
  useEffect(() => {
    if (!open) return;
    const vv = window.visualViewport;
    const el = panel.current;
    if (!vv || !el) return;
    const sync = () => {
      if (window.innerWidth >= 1024) {
        el.style.removeProperty("bottom");
        el.style.removeProperty("height");
        return;
      }
      const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      el.style.bottom = `${inset}px`;
      el.style.height = "auto";
    };
    sync();
    vv.addEventListener("resize", sync);
    vv.addEventListener("scroll", sync);
    return () => {
      vv.removeEventListener("resize", sync);
      vv.removeEventListener("scroll", sync);
      el.style.removeProperty("bottom");
      el.style.removeProperty("height");
    };
  }, [open]);

  // A question typed in the hero arrives with the open and is sent once. If an answer is still
  // streaming, it waits and goes as soon as that answer finishes.
  // Sent on the next tick and cancelled on cleanup, so it goes exactly once even when the
  // effect is set up twice (React's development double-invoke).
  useEffect(() => {
    if (!open || !pending || busy) return;
    const timer = setTimeout(() => {
      onPendingSent?.();
      void ask(pending);
    });
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ask() reads the latest history; re-run only when these change.
  }, [open, pending, busy]);

  // Keep the newest text in view as it streams.
  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const update = (id: number, change: (m: Extract<Message, { role: "assistant" }>) => Partial<Extract<Message, { role: "assistant" }>>) =>
    setMessages((all) => all.map((m) => (m.id === id && m.role === "assistant" ? { ...m, ...change(m) } : m)));

  async function ask(question: string) {
    const q = question.trim().slice(0, MAX);
    if (!q || busy) return;
    // Answers go back with the server's signature; the server ignores any answer it did not sign.
    const history = messages
      .filter((m) => m.role === "user" || (m.status === "done" && m.sig))
      .slice(-6)
      .map((m) => (m.role === "user" ? { role: m.role, content: m.text } : { role: m.role, content: m.text, sig: m.sig }));
    const answerId = ++nextId;
    setMessages((all) => [
      ...all,
      { id: ++nextId, role: "user", text: q },
      { id: answerId, role: "assistant", text: "", sources: [], status: "streaming" },
    ]);
    setDraft("");

    const controller = new AbortController();
    abort.current = controller;
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, history }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const { error } = await res.json().catch(() => ({ error: "" }));
        if (res.status === 503) {
          setOffline(true);
          // The input is about to be disabled; hand focus to the way out.
          requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>("[data-offline-link]")?.focus());
        }
        return update(answerId, () => ({
          status: "error",
          note: res.status === 503 ? "offline" : error || "Something went wrong. Try again in a moment.",
        }));
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as { type: string; text?: string; sources?: Source[]; message?: string; sig?: string };
          if (event.type === "delta") update(answerId, (m) => ({ text: m.text + (event.text ?? "") }));
          else if (event.type === "retract") update(answerId, () => ({ text: event.text ?? "", sources: [], status: "done", sig: undefined }));
          else if (event.type === "error") update(answerId, () => ({ status: "error", note: event.message }));
          else if (event.type === "done")
            update(answerId, (m) =>
              m.text
                ? { status: "done", sig: event.sig, sources: event.sources ?? [] }
                : { status: "error", note: "No answer came back. Try rephrasing." },
            );
        }
      }
      update(answerId, (m) => (m.status === "streaming" ? { status: m.text ? "done" : "error" } : {}));
    } catch (error) {
      if (controller.signal.aborted) return;
      console.error(error);
      update(answerId, () => ({ status: "error", note: "Couldn't reach the chat. Check your connection and try again." }));
    }
  }

  const followSource = (href: string) => (event: React.MouseEvent) => {
    onClose();
    if (pathname !== "/" || !href.startsWith("/#")) return;
    event.preventDefault();
    const target = document.getElementById(href.slice(2));
    if (target) requestAnimationFrame(() => scrollToTarget(target));
  };

  return (
    <>
      <div
        ref={backdrop}
        aria-hidden
        onClick={onClose}
        className="invisible fixed inset-0 z-(--z-overlay) bg-bg/70 opacity-0 backdrop-blur-[2px]"
      />
      <div
        ref={panel}
        id="ask-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ask-title"
        aria-hidden={!open}
        className="invisible fixed inset-y-0 right-0 z-(--z-overlay) flex w-full flex-col border-l border-line bg-surface md:w-[min(30rem,100%)]"
      >
        <div className="px-gutter flex h-(--header-height) shrink-0 items-center justify-between border-b border-line md:px-8">
          <h2 id="ask-title" className="eyebrow flex items-center gap-2.5 text-fg">
            <span aria-hidden className="size-1.5 rounded-full bg-accent" />
            Ask the portfolio
          </h2>
          <button type="button" onClick={onClose} className="eyebrow text-fg-muted transition-colors hover:text-fg max-lg:-mr-2 max-lg:min-h-11 max-lg:px-2">
            Close
          </button>
        </div>

        <div
          ref={log}
          role="log"
          aria-busy={busy}
          aria-label="Conversation"
          data-lenis-prevent
          className="px-gutter flex-1 space-y-8 overflow-y-auto overscroll-contain py-8 md:px-8"
        >
          {messages.length === 0 && (
            <div className="space-y-8">
              <p className="max-w-[34ch] text-lead text-fg">
                Questions about Kaji&rsquo;s work, skills and experience — answered from this site.
              </p>
              <div className="space-y-3">
                <p className="eyebrow">Try</p>
                <ul className="flex flex-col items-start gap-2">
                  {SUGGESTIONS.map((s) => (
                    <li key={s}>
                      <button
                        type="button"
                        onClick={() => ask(s)}
                        disabled={offline}
                        className="rounded-full border border-line-strong px-3.5 py-1.5 text-left text-caption text-fg-muted transition-colors hover:border-fg-muted hover:text-fg disabled:opacity-40 max-lg:min-h-11"
                      >
                        {s}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {messages.map((m) =>
            m.role === "user" ? (
              <p key={m.id} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-surface-strong px-4 py-2.5 text-body text-fg">
                {m.text}
              </p>
            ) : (
              <div key={m.id} className="space-y-4">
                {m.note === "offline" ? (
                  <p className="text-body text-fg-muted">
                    The chat is offline right now. Email Kaji at{" "}
                    <a data-offline-link href={`mailto:${site.contact.email}`} className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg">
                      {site.contact.email}
                    </a>
                    .
                  </p>
                ) : (
                  <>
                    {(m.text || m.status === "streaming") && (
                      <p className="text-body whitespace-pre-wrap text-fg">
                        {m.text}
                        {m.status === "streaming" && (
                          <span aria-hidden className="ml-0.5 inline-block h-[1.05em] w-[0.5ch] translate-y-[0.15em] animate-pulse bg-fg-muted" />
                        )}
                      </p>
                    )}
                    {m.status === "error" && m.note && <p className="font-mono text-micro text-fg-muted">{m.note}</p>}
                  </>
                )}
                {m.status === "done" && m.sources.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="eyebrow mr-1">Sources</span>
                    {m.sources.map((s) => (
                      <Link
                        key={s.id}
                        href={s.href}
                        onClick={followSource(s.href)}
                        className="group inline-flex items-center gap-1.5 rounded-full border border-line-strong px-3 py-1 text-micro text-fg-muted transition-colors hover:border-fg-muted hover:text-fg"
                      >
                        {s.title}
                        <span className="transition-transform duration-500 ease-out-expo group-hover:translate-x-0.5">
                          <Arrow />
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ),
          )}
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            ask(draft);
          }}
          className="px-gutter shrink-0 space-y-3 border-t border-line pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:px-8"
        >
          <div className="flex items-end gap-3 rounded-2xl border border-line-strong bg-bg px-4 py-3 transition-colors focus-within:border-fg-muted">
            <label htmlFor="ask-input" className="sr-only">
              Your question
            </label>
            <textarea
              ref={input}
              id="ask-input"
              rows={1}
              value={draft}
              maxLength={MAX}
              disabled={offline}
              placeholder={offline ? "Chat is offline" : "Ask about projects, skills, experience…"}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  ask(draft);
                }
              }}
              className="field-sizing-content max-h-32 min-h-[1.5em] flex-1 resize-none bg-transparent text-body text-fg outline-none placeholder:text-fg-subtle disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={busy || offline || !draft.trim()}
              aria-label="Send"
              className="eyebrow shrink-0 text-fg transition-opacity disabled:opacity-30 max-lg:min-h-11 max-lg:px-2"
            >
              Send
            </button>
          </div>
          <div className="flex items-start justify-between gap-4 font-mono text-micro text-fg-subtle">
            <p>Questions are sent to SubQ to generate answers. Answers can be wrong — the case studies are the record.</p>
            <span aria-hidden className={cn("numeric shrink-0", draft.length > MAX - 50 && "text-fg-muted")}>
              {draft.length}/{MAX}
            </span>
          </div>
        </form>
      </div>
    </>
  );
}
