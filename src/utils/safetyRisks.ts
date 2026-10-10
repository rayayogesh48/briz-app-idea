/** Something in a message that often precedes a scam on a marketplace. */
export type SafetyRiskId = 'phone-number' | 'payment-link' | 'off-platform';

/** Nine or more digits, optionally grouped: long enough to skip prices and order numbers. */
const PHONE_NUMBER = /(?<!\d)\+?(?:\d[\s-]?){8,13}\d(?!\d)/;
/** A link whose address mentions paying, or a wallet / transfer service by name. */
const PAYMENT_LINK =
  /(?:https?:\/\/|www\.)\S*(?:pay|esewa|khalti|imepay|fonepay|paypal|wise|bank|remit|transfer)\S*/i;
/** Naming another messaging app, or asking to be contacted directly. */
const OFF_PLATFORM =
  /\b(?:whats\s?app|viber|telegram|messenger|imo|wechat|signal|instagram|insta|dm me|text me|call me (?:on|at)|outside (?:the )?app)\b/i;

const CHECKS: readonly { id: SafetyRiskId; pattern: RegExp }[] = [
  { id: 'phone-number', pattern: PHONE_NUMBER },
  { id: 'payment-link', pattern: PAYMENT_LINK },
  { id: 'off-platform', pattern: OFF_PLATFORM },
];

/**
 * Flags what in a message deserves a caution: a phone number, an outside
 * payment link, or a request to move the conversation elsewhere. This is a
 * pattern check for a gentle on-screen warning, not moderation: it will miss
 * things and occasionally flag something harmless.
 */
export function detectSafetyRisks(text: string): SafetyRiskId[] {
  return CHECKS.filter((check) => check.pattern.test(text)).map((check) => check.id);
}
