import { test, expect, type Page } from '@playwright/test';

const SEEDED_STUDENT = {
  email: 'student@saintfrancis.edu',
  password: 'Password123!'
};

const SEEDED_INSTRUCTOR = {
  email: 'instructor@saintfrancis.edu',
  password: 'Password123!'
};

const E2E_STUDENT = {
  firstName: 'E2E',
  lastName: 'Learner',
  email: 'e2e.learner@saintfrancis.edu',
  password: 'Password123!'
};

const SEEDED_COURSE_TITLE = 'Introduction to STEAM Foundations';
const SEEDED_QUIZ_TITLE = 'STEAM Foundations Check-in Quiz';
const SEEDED_LESSON_TITLE = '1.1 The Design Thinking Cycle';

async function loginAs(page: Page, email: string, password: string, expectedUrlPattern: RegExp) {
  await page.goto('/login');
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: /sign in/i }).click();
  await expect(page).toHaveURL(expectedUrlPattern);
}

test.describe('Auth & RBAC Guards', () => {
  test('redirects unauthenticated visitors from protected workspaces to /login', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/instructor');
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/admin');
    await expect(page).toHaveURL(/\/login/);
  });

  test('rejects invalid credentials and enforces student RBAC', async ({ page }) => {
    await page.goto('/login');
    await page.locator('#email').fill(SEEDED_STUDENT.email);
    await page.locator('#password').fill('WrongPassword!');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByText(/invalid email or password/i)).toBeVisible();

    await loginAs(page, SEEDED_STUDENT.email, SEEDED_STUDENT.password, /\/dashboard/);

    // Verify landing page header is session-aware when signed in
    await page.goto('/');
    const header = page.locator('header.site-header');
    await expect(header.getByRole('link', { name: /go to dashboard/i })).toBeVisible();
    await expect(header.getByRole('link', { name: /^sign in$/i })).toHaveCount(0);

    await page.goto('/instructor');
    await expect(page).toHaveURL(/\/unauthorized/);

    await page.goto('/admin');
    await expect(page).toHaveURL(/\/unauthorized/);
  });

  test('rate-limits repeated failed login attempts with HTTP 429', async ({ page }) => {
    await page.goto('/login');
    const targetEmail = 'ratelimit.test@saintfrancis.edu';

    for (let attempt = 1; attempt <= 5; attempt += 1) {
      await page.locator('#email').fill(targetEmail);
      await page.locator('#password').fill(`WrongPass${attempt}!`);
      const [res] = await Promise.all([
        page.waitForResponse((r) => r.url().includes('/api/auth/login') && r.request().method() === 'POST'),
        page.getByRole('button', { name: /sign in/i }).click()
      ]);
      expect(res.status()).toBe(401);
    }

    await page.locator('#email').fill(targetEmail);
    await page.locator('#password').fill('WrongPass6!');
    const [lockedRes] = await Promise.all([
      page.waitForResponse((r) => r.url().includes('/api/auth/login') && r.request().method() === 'POST'),
      page.getByRole('button', { name: /sign in/i }).click()
    ]);
    expect(lockedRes.status()).toBe(429);
    expect(Number(lockedRes.headers()['retry-after'])).toBeGreaterThan(0);
    await expect(page.getByText(/too many failed sign-in attempts/i)).toBeVisible();
  });

  test('enforces magic-byte validation and authenticated access on private uploads', async ({ page, request }) => {
    await loginAs(page, SEEDED_STUDENT.email, SEEDED_STUDENT.password, /\/dashboard/);

    // 1. Spoofed PDF (HTML payload with .pdf extension) must be rejected
    const spoofedRes = await page.request.post('/api/lms/upload/student', {
      multipart: {
        file: {
          name: 'spoofed.pdf',
          mimeType: 'application/pdf',
          buffer: Buffer.from('<html><script>alert(1)</script></html>')
        }
      }
    });
    expect(spoofedRes.status()).toBe(400);

    // 2. Valid PDF upload succeeds and returns authenticated API URL
    const validPdf = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n');
    const uploadRes = await page.request.post('/api/lms/upload/student', {
      multipart: {
        file: {
          name: 'lab-report.pdf',
          mimeType: 'application/pdf',
          buffer: validPdf
        }
      }
    });
    expect(uploadRes.status()).toBe(201);
    const uploaded = (await uploadRes.json()) as { publicUrl: string };
    expect(uploaded.publicUrl).toMatch(/^\/api\/lms\/uploads\/assignments\//);

    // 3. Authenticated owner can download with nosniff header
    const authDownload = await page.request.get(uploaded.publicUrl);
    expect(authDownload.status()).toBe(200);
    expect(authDownload.headers()['x-content-type-options']).toBe('nosniff');
    expect(authDownload.headers()['content-type']).toContain('application/pdf');

    // 4. Unauthenticated request is blocked with 401
    const unauthDownload = await request.get(uploaded.publicUrl);
    expect(unauthDownload.status()).toBe(401);
  });

  test('renders custom STEAM-CCW 404 page for unknown routes', async ({ page }) => {
    const response = await page.goto('/this-route-does-not-exist-404');
    expect(response?.status()).toBe(404);
    await expect(page.getByText('Error 404')).toBeVisible();
    await expect(page.getByRole('heading', { name: /page not found/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /go home/i })).toBeVisible();
  });

  test('renders live 3D model thumbnails and auto-saves VR Studio edits across reloads', async ({ page }) => {
    await loginAs(page, 'admin@saintfrancis.edu', 'Password123!', /\/admin/);
    await page.goto('/admin/ar-labs');
    await expect(page.getByText('43 Assets')).toBeVisible();

    const firstThumb = page.locator('.vr-studio__asset-thumb-img').first();
    await expect(firstThumb).toBeVisible({ timeout: 25_000 });
    await expect(firstThumb).toHaveAttribute('src', /^data:image\/png;base64,/);

    const renderedCount = await page.locator('.vr-studio__asset-thumb-img').count();
    expect(renderedCount).toBeGreaterThanOrEqual(4);

    // Edit world name and verify auto-save persists across full page reload
    const worldTitleInput = page.getByLabel('VR World Name');
    await expect(worldTitleInput).toBeVisible();
    const customTitle = 'E2E Saved Campus World';

    const saveResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/lms/vr-worlds') && res.request().method() === 'POST' && res.ok(),
      { timeout: 15_000 }
    );
    await worldTitleInput.fill(customTitle);
    await saveResponsePromise;

    await expect(page.getByRole('button', { name: /saved/i })).toBeVisible();

    await page.reload();
    await expect(page.getByLabel('VR World Name')).toHaveValue(customTitle, { timeout: 15_000 });
  });
});

test.describe.serial('Critical LMS Lifecycle: Register -> Enroll -> Quiz -> Instructor Grade -> Certificate', () => {
  test('1. Register a new student and enroll in a published course', async ({ page }) => {
    await page.goto('/register');
    await page.locator('#firstName').fill(E2E_STUDENT.firstName);
    await page.locator('#lastName').fill(E2E_STUDENT.lastName);
    await page.locator('#email').fill(E2E_STUDENT.email);
    await page.locator('#password').fill(E2E_STUDENT.password);
    await page.getByRole('button', { name: /create account/i }).click();

    await expect(page.getByText(/registration successful/i)).toBeVisible();

    await loginAs(page, E2E_STUDENT.email, E2E_STUDENT.password, /\/dashboard/);

    await page.goto('/dashboard/enrollments');
    await expect(page.getByText('Available published courses')).toBeVisible();

    const availableCourseRow = page
      .locator('div.border.rounded-3')
      .filter({ hasText: SEEDED_COURSE_TITLE })
      .first();
    await expect(availableCourseRow).toBeVisible();
    await availableCourseRow.getByRole('button', { name: /^enroll$/i }).click();

    await expect(page.getByText(`Enrolled in ${SEEDED_COURSE_TITLE}`)).toBeVisible();
    await expect(page.getByText(SEEDED_COURSE_TITLE).first()).toBeVisible();
  });

  test('2. Student takes and submits the course quiz', async ({ page }) => {
    await loginAs(page, E2E_STUDENT.email, E2E_STUDENT.password, /\/dashboard/);

    await page.goto('/dashboard/assessments');
    const quizCard = page.locator('.card.tile').filter({ hasText: SEEDED_QUIZ_TITLE }).first();
    await expect(quizCard).toBeVisible();
    await quizCard.getByRole('button', { name: /open assessment/i }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText(SEEDED_QUIZ_TITLE)).toBeVisible();

    // Question 1: Multiple choice ("Prototype")
    await dialog.getByLabel('Prototype').check();

    // Question 2: Boolean ("True")
    await dialog.getByRole('button', { name: /^true$/i }).click();

    await dialog.getByRole('button', { name: /submit assessment/i }).click();

    await expect(dialog.getByText(/result:/i)).toBeVisible();
    await expect(dialog.getByText(/score 100%/i)).toBeVisible();
  });

  test('3. Instructor reviews and grades the student submission', async ({ page }) => {
    await loginAs(page, SEEDED_INSTRUCTOR.email, SEEDED_INSTRUCTOR.password, /\/instructor/);

    await page.goto('/instructor/assessments');
    await expect(page.getByText('Submission grading queue')).toBeVisible();

    const submissionRow = page
      .locator('div.rounded-3.border.p-3')
      .filter({ hasText: SEEDED_QUIZ_TITLE })
      .filter({ hasText: `${E2E_STUDENT.firstName} ${E2E_STUDENT.lastName}` })
      .first();
    await expect(submissionRow).toBeVisible();

    const scoreInput = submissionRow.locator('input[type="number"]');
    await scoreInput.fill('95');
    await expect(scoreInput).toHaveValue('95');

    const feedbackInput = submissionRow.getByPlaceholder(/optional feedback for student/i);
    await feedbackInput.fill('Strong STEAM analysis and clear reasoning.');
    await expect(feedbackInput).toHaveValue('Strong STEAM analysis and clear reasoning.');

    await Promise.all([
      page.waitForResponse((res) => res.url().includes('/api/lms/attempts') && res.request().method() === 'PATCH' && res.ok()),
      submissionRow.getByRole('button', { name: /save grade/i }).click()
    ]);

    await expect(page.getByText(/submission graded and saved/i)).toBeVisible();

    // Reload and verify persisted grade
    await page.reload();
    const persistedRow = page
      .locator('div.rounded-3.border.p-3')
      .filter({ hasText: SEEDED_QUIZ_TITLE })
      .filter({ hasText: `${E2E_STUDENT.firstName} ${E2E_STUDENT.lastName}` })
      .first();
    await expect(persistedRow.locator('input[type="number"]')).toHaveValue('95');
    await expect(persistedRow.getByPlaceholder(/optional feedback for student/i)).toHaveValue(
      'Strong STEAM analysis and clear reasoning.'
    );
  });

  test('4. Student completes course to 100%, views certificate, and verifies publicly', async ({ page }) => {
    await loginAs(page, E2E_STUDENT.email, E2E_STUDENT.password, /\/dashboard/);

    // Complete lesson steps until enrollment reaches 100% (0 -> 50 -> 75 -> 100)
    await page.goto('/dashboard/lessons');
    const lessonCard = page.locator('.card.tile').filter({ hasText: SEEDED_LESSON_TITLE }).first();
    await expect(lessonCard).toBeVisible();

    for (const expectedProgress of ['50%', '75%', '100%']) {
      await lessonCard.getByRole('button', { name: /continue lesson/i }).click();
      const lessonDialog = page.getByRole('dialog');
      await expect(lessonDialog.getByText(SEEDED_LESSON_TITLE)).toBeVisible();
      await lessonDialog.getByRole('button', { name: /mark complete/i }).click();
      await expect(page.getByText(`Course progress updated to ${expectedProgress}.`)).toBeVisible();
    }

    // Check earned certificate
    await page.goto('/dashboard/certificates');
    const certCard = page.locator('.card.tile').filter({ hasText: SEEDED_COURSE_TITLE }).first();
    await expect(certCard).toBeVisible();
    await expect(certCard.getByText(/^issued$/i)).toBeVisible();

    await certCard.getByRole('button', { name: /view certificate/i }).click();

    const certDialog = page.getByRole('dialog');
    await expect(certDialog.getByText('STEAM-CCW Academy')).toBeVisible();
    await expect(certDialog.getByText('Verified Credential')).toBeVisible();
    await expect(certDialog.getByText(`${E2E_STUDENT.firstName} ${E2E_STUDENT.lastName}`)).toBeVisible();
    await expect(certDialog.getByText(SEEDED_COURSE_TITLE)).toBeVisible();

    // Follow public verification link
    await certDialog.getByRole('link', { name: /open verification page/i }).click();
    await expect(page).toHaveURL(/\/verify\?code=/);
    await expect(page.getByText('Valid Certificate')).toBeVisible();
    await expect(page.getByText(`${E2E_STUDENT.firstName} ${E2E_STUDENT.lastName}`)).toBeVisible();
    await expect(page.getByText(SEEDED_COURSE_TITLE)).toBeVisible();
  });
});
