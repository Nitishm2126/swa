import { describe, expect, it } from 'vitest';
import { evaluateStaffCheckInLate, getIndianFinancialYearLabel } from '@/lib/attendance/late';
import { isValidUsername, normalizeUsername, usernameToAuthEmail } from '@/lib/auth/username';
import { buildWhatsAppUrl, formatINRFromPaise } from '@/lib/constants';
import { parseCsv } from '@/lib/csv';
import {
  constantTimeEqual,
  issueRotatingQrToken,
  verifyRotatingQrToken,
} from '@/lib/security/hmac';
import { enquirySchema, loginSchema } from '@/lib/validation';

describe('username auth mapping', () => {
  it('normalizes and maps custom usernames to synthetic emails', () => {
    expect(normalizeUsername('  Praveen.10A  ')).toBe('praveen.10a');
    expect(usernameToAuthEmail('Praveen.10A')).toBe('praveen.10a@accounts.skillwings.local');
    expect(isValidUsername('ab')).toBe(false);
    expect(isValidUsername('student_01')).toBe(true);
    expect(isValidUsername('bad space')).toBe(false);
  });
});

describe('rotating staff QR HMAC tokens', () => {
  const secret = 'test-secret-key-32-bytes-minimum';

  it('verifies a freshly issued token within TTL', async () => {
    const now = 1_700_000_000_000;
    const { token } = await issueRotatingQrToken('qr-desk-1', secret, 30, now);
    const result = await verifyRotatingQrToken(token, secret, now + 10_000);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.qrId).toBe('qr-desk-1');
    }
  });

  it('rejects expired and tampered tokens', async () => {
    const now = 1_700_000_000_000;
    const { token } = await issueRotatingQrToken('qr-desk-1', secret, 30, now);
    const expired = await verifyRotatingQrToken(token, secret, now + 31_000);
    expect(expired.ok).toBe(false);

    const tampered = await verifyRotatingQrToken(`${token}x`, secret, now + 5_000);
    expect(tampered.ok).toBe(false);
  });

  it('performs constant-time comparison accurately', () => {
    expect(constantTimeEqual('abc123', 'abc123')).toBe(true);
    expect(constantTimeEqual('abc123', 'abc124')).toBe(false);
    expect(constantTimeEqual('abc', 'abcd')).toBe(false);
  });
});

describe('validation and formatting helpers', () => {
  it('validates login and enquiry payloads strictly', () => {
    expect(loginSchema.safeParse({ username: 'staff01', password: 'secretpassword' }).success).toBe(
      true,
    );
    expect(loginSchema.safeParse({ username: 'a', password: '123' }).success).toBe(false);

    expect(
      enquirySchema.safeParse({
        name: 'Priya',
        phone: '+91 99764 61455',
        grade: '10th',
        board: 'CBSE',
        message: 'Looking for Maths batch timings.',
        website: '',
      }).success,
    ).toBe(true);

    expect(
      enquirySchema.safeParse({
        name: 'Bot',
        phone: '9976461455',
        grade: '10th',
        board: 'CBSE',
        message: 'spam link',
        website: 'https://spam.example',
      }).success,
    ).toBe(false);
  });

  it('formats INR prices and WhatsApp deep links', () => {
    expect(formatINRFromPaise(0)).toBe('Free');
    expect(formatINRFromPaise(14900)).toContain('149');
    expect(buildWhatsAppUrl('Hello SWA')).toContain('https://wa.me/');
    expect(buildWhatsAppUrl('Hello SWA')).toContain('Hello%20SWA');
  });
});

describe('staff late flag, FY label, and CSV parser', () => {
  it('flags staff check-in late correctly in IST', () => {
    // 18:05 IST = 12:35 UTC
    const onTime = evaluateStaffCheckInLate('18:10', new Date('2026-12-28T12:35:00Z'));
    expect(onTime.isLate).toBe(false);
    expect(onTime.minutesLate).toBe(0);

    // 18:27 IST = 12:57 UTC
    const late = evaluateStaffCheckInLate('18:10', new Date('2026-12-28T12:57:00Z'));
    expect(late.isLate).toBe(true);
    expect(late.minutesLate).toBe(17);
  });

  it('computes Indian financial year labels accurately across April rollover', () => {
    expect(getIndianFinancialYearLabel(new Date('2027-03-31T06:00:00Z'))).toBe('2026-27');
    expect(getIndianFinancialYearLabel(new Date('2027-04-01T06:00:00Z'))).toBe('2027-28');
  });

  it('parses quoted CSV fields and CRLF line endings', () => {
    const csv =
      'username,full_name,school_name\r\n' + 'arjun.10a,"Arjun, K","St. John\'s, Ambattur"\r\n';
    const parsed = parseCsv(csv);
    expect(parsed.headers).toEqual(['username', 'full_name', 'school_name']);
    expect(parsed.rows).toHaveLength(1);
    expect(parsed.rows[0]?.full_name).toBe('Arjun, K');
    expect(parsed.rows[0]?.school_name).toBe("St. John's, Ambattur");
  });
});
