/**
 * Phone number OTP verification for the seller prototype.
 *
 * A `VerifiedPhone` can only be created by `checkOtp` succeeding (or `seedVerifiedPhone` for demo
 * data), so code that stores a phone number as a store contact cannot be handed an unverified one.
 */

export const OTP_LENGTH = 6;
/** Seconds before "Resend Code" becomes available. */
export const RESEND_SECONDS = 30;
/** Seconds a code stays valid after it is sent. */
export const OTP_EXPIRY_SECONDS = 300;
/** Wrong attempts allowed on one code before a new one must be requested. */
export const MAX_OTP_ATTEMPTS = 5;
/** Prototype only: this code always fails, to demonstrate the error state. Any other 6 digits pass. */
export const PROTOTYPE_WRONG_CODE = '000000';

declare const verifiedBrand: unique symbol;

export interface VerifiedPhone {
  /** National number without the country code, e.g. 9812345678. */
  readonly number: string;
  readonly verifiedAt: number;
  readonly [verifiedBrand]: true;
}

export interface OtpChallenge {
  readonly phone: string;
  readonly issuedAt: number;
  readonly expiresAt: number;
  readonly attempts: number;
}

export type OtpFailure = 'incomplete' | 'incorrect' | 'expired' | 'tooManyAttempts';

export type OtpResult =
  | { ok: true; verified: VerifiedPhone }
  | { ok: false; reason: OtpFailure; challenge: OtpChallenge };

export const OTP_ERROR_MESSAGES: Record<OtpFailure, string> = {
  incomplete: `Enter the ${OTP_LENGTH}-digit code.`,
  incorrect: 'Incorrect code. Please try again.',
  expired: 'This code has expired. Resend a new code.',
  tooManyAttempts: 'Too many incorrect attempts. Resend a new code.',
};

/** Digits only, at most 10: the national part of a Nepali mobile number. */
export function sanitizePhone(input: string): string {
  return input.replace(/\D/g, '').slice(0, 10);
}

/** Nepali mobile numbers: 10 digits starting 97 or 98. */
export function isValidMobile(phone: string): boolean {
  return /^9[78]\d{8}$/.test(phone);
}

export function formatPhone(phone: string, dial = '+977'): string {
  return `${dial} ${phone}`;
}

export function issueOtp(phone: string, now: number): OtpChallenge {
  return { phone, issuedAt: now, expiresAt: now + OTP_EXPIRY_SECONDS * 1000, attempts: 0 };
}

export function checkOtp(challenge: OtpChallenge, code: string, now: number): OtpResult {
  if (code.length !== OTP_LENGTH) return { ok: false, reason: 'incomplete', challenge };
  if (challenge.attempts >= MAX_OTP_ATTEMPTS) return { ok: false, reason: 'tooManyAttempts', challenge };
  if (now > challenge.expiresAt) return { ok: false, reason: 'expired', challenge };
  if (code === PROTOTYPE_WRONG_CODE) {
    const next = { ...challenge, attempts: challenge.attempts + 1 };
    return { ok: false, reason: next.attempts >= MAX_OTP_ATTEMPTS ? 'tooManyAttempts' : 'incorrect', challenge: next };
  }
  return { ok: true, verified: { number: challenge.phone, verifiedAt: now } as VerifiedPhone };
}

/** Demo data only: a number treated as verified earlier, outside this session. */
export function seedVerifiedPhone(number: string, verifiedAt: number): VerifiedPhone {
  return { number, verifiedAt } as VerifiedPhone;
}
