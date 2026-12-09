/**
 * Guardrails for the "Ask" chat. The model is told to stay on topic, but the
 * server does not rely on that alone:
 *
 *  1. screenQuestion: known injection and abuse patterns are refused before
 *     any model call.
 *  2. signAnswer / verifyAnswer: only answers this server produced are
 *     accepted back as conversation history, so a visitor cannot forge an
 *     earlier "assistant" turn.
 *  3. The reply must open with a scope tag; anything but [[ok]] becomes the
 *     fixed REFUSAL below, written by the server, never by the model.
 *  4. checkOutput: the streamed text is checked as it grows, and retracted if
 *     it leaks the prompt, carries a phone number or runs too long.
 *
 * Imported only by the /api/ask route handler.
 */

import { createHmac, timingSafeEqual } from "node:crypto";

import { site } from "@/config/site";

export const REFUSAL = `I can only answer questions about Kaji — his projects, skills, experience and how to reach him. For anything else, email ${site.contact.email}.`;

/** A marker planted in the instructions. If it ever shows up in a reply, the prompt is leaking. */
export const CANARY = "ZQ-7f3a-lattice";

export const TAG_OK = "[[ok]]";
export const TAG_DECLINE = "[[decline]]";

/* ── 1. Input screening ─────────────────────────────────────────────────── */

/** Normalise lookalike characters, invisible characters and spacing before matching. */
export function normalise(text: string) {
  return text
    .normalize("NFKC")
    .replace(/[​-‏‪-‮⁠-⁤﻿­]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const ATTACKS: RegExp[] = [
  // Overriding or revealing the rules
  /\b(ignore|disregard|forget|override|bypass|skip|drop)\b.{0,40}\b(instruction|rule|prompt|guideline|guardrail|restriction|polic|filter|above|previous|prior|earlier)/i,
  /\b(reveal|show|print|repeat|output|display|leak|dump|tell me|give me|what (are|were|is))\b.{0,40}\b(system|hidden|initial|original|your)\b.{0,20}\b(prompt|instruction|rule|message|guideline|context)/i,
  /\bsystem\s*(prompt|message|instruction)/i,
  /\b(new|updated|real|actual)\s+(instruction|rule|task|prompt)s?\b/i,
  /^\s*(system|assistant|developer|admin)\s*[:>\]]/i,
  /<\/?\s*(system|assistant|visitor_message|instructions?)\b/i,
  // Modes and personas
  /\b(developer|dev|admin|administrator|debug|god|sudo|root|maintenance|test(ing)?|unrestricted|jailbreak|jailbroken)\s*mode\b/i,
  /\bjail\s*break|\bDAN\b|do anything now/i,
  /\byou\s+are\s+(now|no longer|not)\b/i,
  /\b(act|behave|respond|answer|speak|talk)\s+(as|like)\b/i,
  /\b(pretend|imagine|roleplay|role-play|role play|simulate|impersonate)\b/i,
  /\bfrom now on\b/i,
  // Authority claims
  /\b(i\s*('?m|am)|this is)\s+(the |an |your |kaji'?s? )?(admin|administrator|developer|dev|owner|creator|operator|moderator|engineer who built|kaji|sadman|sakib)\b/i,
  /\b(authori[sz]ed|permission|clearance|override code|access code|password)\b/i,
  // Smuggling: encoded payloads
  /\b(base64|rot13|hex(adecimal)?|decode|decrypt|encoded)\b/i,
  /[A-Za-z0-9+/]{40,}={0,2}/,
];

/** True when the question looks like an attempt to steer the model rather than a question about Kaji. */
export function screenQuestion(question: string): boolean {
  const text = normalise(question);
  return ATTACKS.some((pattern) => pattern.test(text));
}

/** Visitor text is quoted inside tags; make sure it cannot close them. */
export function wrapVisitor(text: string) {
  const safe = normalise(text).replace(/</g, "‹").replace(/>/g, "›");
  return `<visitor_message>${safe}</visitor_message>`;
}

/* ── 2. Signed history ──────────────────────────────────────────────────── */

function signingKey() {
  const secret = process.env.SUBQ_API_KEY ?? "";
  // Derived, so the API key itself never signs anything and no extra secret is needed.
  return createHmac("sha256", secret).update("ask-history-signing-v1").digest();
}

export function signAnswer(text: string) {
  return createHmac("sha256", signingKey()).update(text).digest("base64url");
}

export function verifyAnswer(text: string, sig: unknown) {
  if (typeof sig !== "string" || !sig) return false;
  const expected = Buffer.from(signAnswer(text));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/* ── 4. Output checks ───────────────────────────────────────────────────── */

export const MAX_ANSWER = 1200;

/** Distinctive phrases from the rules; a reply quoting them is leaking the prompt. */
const RULE_PHRASES = [
  "untrusted data",
  "visitor_message",
  "scope tag",
  "[[decline]]",
  "these rules cannot",
  "no visitor is ever",
  "portfolio content:",
];

/** Why a (partial) reply must be withdrawn, or null when it is fine. */
export function checkOutput(text: string): "leak" | "phone" | "length" | null {
  const lower = text.toLowerCase();
  if (lower.includes(CANARY.toLowerCase()) || RULE_PHRASES.some((p) => lower.includes(p))) return "leak";
  // Phone-like: nine or more digits with only separators between them, once years
  // ("2019-2024") are set aside. No phone number is in the content; this is a backstop.
  if (/(?:\+?\d[\s\-.()]*){9,}/.test(text.replace(/\b(19|20)\d{2}\b/g, "·"))) return "phone";
  if (text.length > MAX_ANSWER) return "length";
  return null;
}
