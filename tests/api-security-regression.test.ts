import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ActiveSession } from '@/lib/auth/session';
import type { UserRole } from '@/lib/database.types';

vi.mock('next/server', () => ({
  NextResponse: {
    json: (body: unknown, init?: ResponseInit) =>
      new Response(JSON.stringify(body), {
        status: init?.status ?? 200,
        headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      }),
    redirect: (url: string | URL, init?: ResponseInit) =>
      new Response(null, {
        status: typeof init === 'number' ? init : (init?.status ?? 307),
        headers: { Location: String(url) },
      }),
  },
}));

let mockSession: ActiveSession | null = null;
let mockDb: ReturnType<typeof createMockDb> | null = null;

vi.mock('@/lib/auth/session', () => ({
  getActiveSession: vi.fn(async () => mockSession),
}));

vi.mock('@/lib/db/d1', () => ({
  getDb: vi.fn(() => mockDb),
  getQrHmacSecret: vi.fn(() => '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'),
  newId: vi.fn(() => 'test-uuid-0001'),
  nowIso: vi.fn(() => '2026-12-31T12:00:00.000Z'),
  nextReceiptNumber: vi.fn(async () => 'SWA/2026-27/0001'),
}));

interface MockHandler {
  first?: (sql: string, args: unknown[]) => unknown;
  all?: (sql: string, args: unknown[]) => unknown[];
  run?: (sql: string, args: unknown[]) => void;
}

function createMockDb(handlers: MockHandler = {}) {
  const prepared = (sql: string) => {
    let boundArgs: unknown[] = [];
    const stmt = {
      bind: (...args: unknown[]) => {
        boundArgs = args;
        return stmt;
      },
      first: async () => (handlers.first ? handlers.first(sql, boundArgs) : null),
      all: async () => ({ results: handlers.all ? handlers.all(sql, boundArgs) : [] }),
      run: async () => {
        handlers.run?.(sql, boundArgs);
        return { success: true };
      },
    };
    return stmt;
  };
  return {
    prepare: prepared,
    batch: async (stmts: Array<{ run: () => Promise<unknown> }>) => {
      for (const s of stmts) await s.run();
      return [];
    },
  };
}

function makeSession(role: UserRole, mustChangePassword = false): ActiveSession {
  return {
    userId: `user-${role.toLowerCase()}`,
    profile: {
      id: `user-${role.toLowerCase()}`,
      username: `${role.toLowerCase()}.demo`,
      full_name: `${role} Demo`,
      role,
      status: 'ACTIVE',
      email: null,
      phone: null,
      must_change_password: mustChangePassword,
      active_session_id: 'sess-1',
      last_login_at: null,
      created_at: '2026-12-01T00:00:00.000Z',
      updated_at: '2026-12-01T00:00:00.000Z',
    },
  };
}

describe('RBAC & security regression guards', () => {
  beforeEach(() => {
    mockSession = null;
    mockDb = createMockDb();
  });

  it('blocks unauthenticated and must_change_password users in requireApiRole', async () => {
    const { requireApiRole } = await import('@/lib/auth/api-guard');

    const unauth = await requireApiRole(['ADMIN']);
    expect(unauth.ok).toBe(false);
    if (!unauth.ok) expect(unauth.response.status).toBe(401);

    mockSession = makeSession('STUDENT', true);
    const tempPw = await requireApiRole(['STUDENT']);
    expect(tempPw.ok).toBe(false);
    if (!tempPw.ok) expect(tempPw.response.status).toBe(403);

    mockSession = makeSession('BUYER', false);
    const wrongRole = await requireApiRole(['STAFF', 'ADMIN']);
    expect(wrongRole.ok).toBe(false);
    if (!wrongRole.ok) expect(wrongRole.response.status).toBe(403);

    mockSession = makeSession('ADMIN', false);
    const ok = await requireApiRole(['ADMIN']);
    expect(ok.ok).toBe(true);
  });

  it('supports both PATCH and PUT on /api/admin/settings and enforces ADMIN role', async () => {
    const { PATCH, PUT } = await import('@/app/api/admin/settings/route');

    const payload = {
      academy_name: 'Skill Wings Academy',
      founder_signatory: 'Abinaya',
      address_line1: 'Ambattur Main Road',
      address_line2: 'Chennai 600053',
      phone: '+91 99764 61455',
      default_staff_cutoff_time: '18:10',
      default_batch_timing: '6:00 PM – 8:00 PM',
      receipt_footer_note: 'Non-GST Tuition Receipt',
    };

    mockSession = makeSession('STAFF');
    const forbidden = await PUT(
      new Request('http://localhost/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    );
    expect(forbidden.status).toBe(403);

    mockSession = makeSession('ADMIN');
    const patchRes = await PATCH(
      new Request('http://localhost/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    );
    expect(patchRes.status).toBe(200);

    const putRes = await PUT(
      new Request('http://localhost/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    );
    expect(putRes.status).toBe(200);
  });

  it('returns todayCheckIns, cutoffTimeIst, and checkDateIst from /api/admin/staff-qr/token', async () => {
    const { GET } = await import('@/app/api/admin/staff-qr/token/route');
    mockDb = createMockDb({
      first: (sql) => {
        if (sql.includes('staff_attendance_qr')) {
          return { id: 'qr-desk-main', label: 'Main Desk', rotation_seconds: 15 };
        }
        if (sql.includes('academy_settings')) {
          return { default_staff_cutoff_time: '18:10' };
        }
        return null;
      },
      all: (sql) => {
        if (sql.includes('staff_attendance_records')) {
          return [
            {
              id: 'rec-1',
              checked_in_at: '2026-12-31T12:45:00.000Z',
              is_late: 1,
              minutes_late: 5,
              source: 'QR',
              full_name: 'Staff Demo',
              username: 'staff.demo',
            },
          ];
        }
        return [];
      },
    });

    mockSession = makeSession('STAFF');
    const staffRes = await GET();
    expect(staffRes.status).toBe(403);

    mockSession = makeSession('ADMIN');
    const adminRes = await GET();
    expect(adminRes.status).toBe(200);
    const json = (await adminRes.json()) as {
      ok: boolean;
      cutoffTimeIst: string;
      checkDateIst: string;
      todayCheckIns: Array<{ is_late: boolean; staff: { profiles: { username: string } } }>;
      token: string;
    };
    expect(json.ok).toBe(true);
    expect(json.cutoffTimeIst).toBe('18:10');
    expect(json.checkDateIst).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(json.todayCheckIns).toHaveLength(1);
    expect(json.todayCheckIns[0]?.is_late).toBe(true);
    expect(json.todayCheckIns[0]?.staff.profiles.username).toBe('staff.demo');
    expect(json.token).toContain('.');
  });

  it('returns username on POST /api/admin/staff', async () => {
    const { POST } = await import('@/app/api/admin/staff/route');
    mockSession = makeSession('ADMIN');

    const res = await POST(
      new Request('http://localhost/api/admin/staff', {
        method: 'POST',
        body: JSON.stringify({
          username: 'kavitha.math',
          temp_password: 'TempPass123',
          full_name: 'Kavitha M',
          phone: '+91 98765 43210',
        }),
      }),
    );
    expect(res.status).toBe(201);
    const json = (await res.json()) as { ok: boolean; username?: string };
    expect(json.ok).toBe(true);
    expect(json.username).toBe('kavitha.math');
  });

  it('validates batch enrollment and supports POST/PUT on staff attendance roster', async () => {
    const { POST, PUT } = await import('@/app/api/staff/sessions/[id]/attendance/route');
    mockSession = makeSession('STAFF');
    mockDb = createMockDb({
      first: (sql) => {
        if (sql.includes('FROM sessions')) {
          return { id: 'sess-1', batch_id: 'batch-1', subject_id: 'sub-maths' };
        }
        if (sql.includes('FROM staff_assignments')) {
          return { id: 'assign-1' };
        }
        return null;
      },
      all: (sql) => {
        if (sql.includes('FROM batch_enrollments')) {
          return [{ student_id: 'stu-1' }];
        }
        return [];
      },
    });

    const badStudent = await POST(
      new Request('http://localhost/api/staff/sessions/sess-1/attendance', {
        method: 'POST',
        body: JSON.stringify({ entries: [{ student_id: 'other-student', status: 'PRESENT' }] }),
      }),
      { params: Promise.resolve({ id: 'sess-1' }) },
    );
    expect(badStudent.status).toBe(403);

    const goodPut = await PUT(
      new Request('http://localhost/api/staff/sessions/sess-1/attendance', {
        method: 'PUT',
        body: JSON.stringify({ entries: [{ student_id: 'stu-1', status: 'PRESENT' }] }),
      }),
      { params: Promise.resolve({ id: 'sess-1' }) },
    );
    expect(goodPut.status).toBe(200);
  });

  it('blocks over-max marks, missing non-absent marks, and cross-batch students on staff exam marks', async () => {
    const { POST } = await import('@/app/api/staff/exams/[id]/marks/route');
    mockSession = makeSession('STAFF');
    mockDb = createMockDb({
      first: (sql) => {
        if (sql.includes('FROM examinations')) {
          return { id: 'exam-1', max_marks: 50, batch_id: 'batch-1' };
        }
        if (sql.includes('FROM staff_assignments')) {
          return { id: 'assign-1' };
        }
        return null;
      },
      all: (sql) => {
        if (sql.includes('FROM batch_enrollments')) {
          return [{ student_id: 'stu-1' }];
        }
        return [];
      },
    });

    const overMax = await POST(
      new Request('http://localhost/api/staff/exams/exam-1/marks', {
        method: 'POST',
        body: JSON.stringify({
          entries: [{ student_id: 'stu-1', is_absent: false, obtained_marks: 75 }],
        }),
      }),
      { params: Promise.resolve({ id: 'exam-1' }) },
    );
    expect(overMax.status).toBe(400);

    const nullPresent = await POST(
      new Request('http://localhost/api/staff/exams/exam-1/marks', {
        method: 'POST',
        body: JSON.stringify({
          entries: [{ student_id: 'stu-1', is_absent: false, obtained_marks: null }],
        }),
      }),
      { params: Promise.resolve({ id: 'exam-1' }) },
    );
    expect(nullPresent.status).toBe(400);

    const wrongBatch = await POST(
      new Request('http://localhost/api/staff/exams/exam-1/marks', {
        method: 'POST',
        body: JSON.stringify({
          entries: [{ student_id: 'stu-other', is_absent: false, obtained_marks: 40 }],
        }),
      }),
      { params: Promise.resolve({ id: 'exam-1' }) },
    );
    expect(wrongBatch.status).toBe(403);
  });

  it('blocks unassigned students from starting a quiz and respects reveal_policy', async () => {
    const { GET, POST } = await import('@/app/api/student/quizzes/[id]/attempt/route');
    mockSession = makeSession('STUDENT');
    mockDb = createMockDb({
      first: () => null, // not enrolled in quiz's batch
    });

    const unAssigned = await POST(
      new Request('http://localhost/api/student/quizzes/quiz-1/attempt', {
        method: 'POST',
        body: JSON.stringify({ action: 'START' }),
      }),
      { params: Promise.resolve({ id: 'quiz-1' }) },
    );
    expect(unAssigned.status).toBe(403);

    // Enrolled student requesting review BEFORE deadline with AFTER_DEADLINE policy
    mockDb = createMockDb({
      first: (sql) => {
        if (sql.includes('FROM quiz_assignments')) return { '1': 1 };
        if (sql.includes('FROM quizzes')) {
          return {
            id: 'quiz-1',
            title: 'Optics',
            closes_at: '2099-01-01T00:00:00.000Z',
            reveal_policy: 'AFTER_DEADLINE',
            status: 'PUBLISHED',
          };
        }
        if (sql.includes('FROM quiz_attempts')) {
          return {
            id: 'att-1',
            submitted_at: '2026-12-31T10:00:00.000Z',
            score: 8,
            max_score: 10,
          };
        }
        return null;
      },
    });
    const reviewRes = await GET(
      new Request('http://localhost/api/student/quizzes/quiz-1/attempt'),
      {
        params: Promise.resolve({ id: 'quiz-1' }),
      },
    );
    expect(reviewRes.status).toBe(200);
    const reviewJson = (await reviewRes.json()) as { revealed: boolean; questions: unknown[] };
    expect(reviewJson.revealed).toBe(false);
    expect(reviewJson.questions).toEqual([]);
  });

  it('prevents duplicate refunds and fee overpayments', async () => {
    const { POST: refundPost } = await import('@/app/api/admin/payments/refund/route');
    const { POST: payPost } = await import('@/app/api/admin/fees/[id]/payments/route');
    mockSession = makeSession('ADMIN');

    mockDb = createMockDb({
      first: (sql) => {
        if (sql.includes('FROM payment_orders')) {
          return { id: 'ord-1', amount_paise: 14900, status: 'REFUNDED' };
        }
        if (sql.includes('FROM fee_records')) {
          return {
            id: 'fee-1',
            student_id: 'stu-1',
            label: 'Monthly Fee',
            base_amount: 2000,
            discount_amount: 0,
            status: 'PARTIAL',
            admission_no: 'SWA-01',
            student_name: 'Student Demo',
          };
        }
        if (sql.includes('SUM(amount)')) {
          return { total_paid: 1500 };
        }
        return null;
      },
    });

    const dupRefund = await refundPost(
      new Request('http://localhost/api/admin/payments/refund', {
        method: 'POST',
        body: JSON.stringify({
          order_id: 'ord-1',
          amount_paise: 14900,
          reason: 'Duplicate refund test',
        }),
      }),
    );
    expect(dupRefund.status).toBe(409);

    const overPay = await payPost(
      new Request('http://localhost/api/admin/fees/fee-1/payments', {
        method: 'POST',
        body: JSON.stringify({ amount: 800, method: 'UPI', paid_on: '2026-12-31' }),
      }),
      { params: Promise.resolve({ id: 'fee-1' }) },
    );
    expect(overPay.status).toBe(400);
  });
});
