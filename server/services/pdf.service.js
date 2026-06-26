const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');

const C = {
  primary: rgb(0.388, 0.4, 0.945),
  dark: rgb(0.06, 0.06, 0.1),
  gray: rgb(0.4, 0.4, 0.5),
  light: rgb(0.96, 0.96, 0.99),
  white: rgb(1, 1, 1),
  success: rgb(0.1, 0.72, 0.4),
  warning: rgb(0.94, 0.6, 0.04),
  danger: rgb(0.88, 0.18, 0.18),
  accent: rgb(0.55, 0.12, 0.95),
  bgSection: rgb(0.97, 0.97, 1.0),
};

const W = 612, H = 792, PAD = 44;

// ── helpers ──────────────────────────────────────────────────────────────────

const scoreColor = (s) => s >= 70 ? C.success : s >= 50 ? C.warning : C.danger;

const getScoreLabel = (s) => {
  if (s >= 85) return 'Outstanding';
  if (s >= 70) return 'Proficient';
  if (s >= 55) return 'Satisfactory';
  if (s >= 40) return 'Needs Improvement';
  return 'Insufficient';
};

const wrap = (text, maxChars) => {
  if (!text) return [''];
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > maxChars) {
      if (line) lines.push(line);
      line = word;
    } else {
      line = line ? line + ' ' + word : word;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
};

// ── page factory ─────────────────────────────────────────────────────────────

const newPage = async (pdfDoc, boldFont, regularFont) => {
  const page = pdfDoc.addPage([W, H]);
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: C.light });

  // top strip
  page.drawRectangle({ x: 0, y: H - 32, width: W, height: 32, color: C.primary });
  page.drawText('InterviewVerse AI  ·  Interview Coaching Report', {
    x: PAD, y: H - 22, size: 9, font: regularFont, color: C.white,
  });

  // bottom strip
  page.drawRectangle({ x: 0, y: 0, width: W, height: 28, color: C.primary });

  return { page, y: H - 50, boldFont, regularFont };
};

const addFooter = ({ page, regularFont }, pageNum, total) => {
  page.drawText(`Page ${pageNum} of ${total}  ·  Confidential — InterviewVerse AI`, {
    x: PAD, y: 9, size: 8, font: regularFont, color: C.white,
  });
};

// ── drawing primitives ───────────────────────────────────────────────────────

const sectionHeader = ({ page, boldFont }, y, title, accent = C.primary) => {
  page.drawRectangle({ x: PAD - 6, y: y - 4, width: W - (PAD - 6) * 2, height: 22, color: rgb(0.92, 0.92, 0.98) });
  page.drawRectangle({ x: PAD - 6, y: y - 4, width: 4, height: 22, color: accent });
  page.drawText(title, { x: PAD + 4, y: y + 4, size: 11, font: boldFont, color: accent });
  return y - 28;
};

const bullet = ({ page, regularFont, boldFont }, y, symbol, symbolColor, text, maxChars = 82, size = 9) => {
  page.drawText(symbol, { x: PAD + 4, y, size: size + 1, font: boldFont, color: symbolColor });
  const lines = wrap(text, maxChars);
  lines.forEach((l, i) => {
    page.drawText(l, { x: PAD + 18, y: y - i * (size + 3), size, font: regularFont, color: C.dark });
  });
  return y - lines.length * (size + 3) - 5;
};

const scoreBar = ({ page, boldFont, regularFont }, y, label, score) => {
  const barX = PAD + 140, barW = W - PAD - 140 - PAD - 30;
  page.drawText(label, { x: PAD + 4, y, size: 9, font: regularFont, color: C.dark });
  page.drawText(String(score), { x: PAD + 118, y, size: 9, font: boldFont, color: scoreColor(score) });
  page.drawRectangle({ x: barX, y: y - 2, width: barW, height: 9, color: rgb(0.86, 0.86, 0.92) });
  page.drawRectangle({ x: barX, y: y - 2, width: (barW * Math.min(score, 100)) / 100, height: 9, color: scoreColor(score) });
  return y - 20;
};

const textBlock = ({ page, regularFont }, y, text, size = 9, maxChars = 90, color = C.dark) => {
  const lines = wrap(text, maxChars);
  lines.forEach((l, i) => {
    page.drawText(l, { x: PAD + 4, y: y - i * (size + 3), size, font: regularFont, color });
  });
  return y - lines.length * (size + 3) - 4;
};

// ── page 1: cover + overall ──────────────────────────────────────────────────

const buildCoverPage = async (pdfDoc, boldFont, regularFont, report) => {
  const page = pdfDoc.addPage([W, H]);
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: C.primary });

  // diagonal accent block
  page.drawRectangle({ x: 0, y: 0, width: W, height: 320, color: rgb(0.07, 0.07, 0.14) });

  page.drawText('InterviewVerse AI', { x: PAD, y: H - 80, size: 30, font: boldFont, color: C.white });
  page.drawText('INTERVIEW COACHING REPORT', { x: PAD, y: H - 112, size: 14, font: regularFont, color: rgb(0.75, 0.76, 0.95) });

  page.drawText(report.candidateName || 'Candidate', { x: PAD, y: H - 170, size: 22, font: boldFont, color: C.white });
  page.drawText(`Interview Type: ${(report.interviewType || '').toUpperCase()}`, { x: PAD, y: H - 198, size: 11, font: regularFont, color: rgb(0.8, 0.8, 0.95) });
  page.drawText(`Date: ${new Date(report.interviewDate || Date.now()).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, { x: PAD, y: H - 216, size: 11, font: regularFont, color: rgb(0.8, 0.8, 0.95) });

  // score circle area
  const s = report.scores?.overall || 0;
  const sc = scoreColor(s);
  page.drawRectangle({ x: PAD, y: 345, width: 200, height: 90, color: rgb(0.12, 0.12, 0.22), borderColor: sc, borderWidth: 2 });
  page.drawText('OVERALL SCORE', { x: PAD + 12, y: 418, size: 9, font: regularFont, color: rgb(0.7, 0.7, 0.85) });
  page.drawText(`${s} / 100`, { x: PAD + 12, y: 390, size: 26, font: boldFont, color: sc });
  page.drawText(getScoreLabel(s), { x: PAD + 12, y: 362, size: 12, font: boldFont, color: sc });

  // table of contents
  page.drawText('REPORT CONTENTS', { x: PAD, y: 300, size: 10, font: boldFont, color: C.white });
  const toc = [
    'Overall Evaluation & Skill Breakdown',
    'Strengths & Areas for Improvement',
    'Question-by-Question Coaching Analysis',
    'Ideal Professional Answers',
    'Personalized Learning Roadmap',
    'Recruiter Perspective & Practice Areas',
  ];
  toc.forEach((item, i) => {
    page.drawText(`${i + 1}.  ${item}`, { x: PAD + 8, y: 278 - i * 18, size: 9, font: regularFont, color: rgb(0.8, 0.8, 0.95) });
  });

  page.drawRectangle({ x: 0, y: 0, width: W, height: 28, color: rgb(0.07, 0.07, 0.14) });
  page.drawText('Confidential — For Candidate Use Only  ·  InterviewVerse AI', { x: PAD, y: 9, size: 8, font: regularFont, color: rgb(0.6, 0.6, 0.8) });
};

// ── page 2: scores + strengths/weaknesses/recommendations ────────────────────

const buildSummaryPage = async (pdfDoc, boldFont, regularFont, report, pageNum, totalPages) => {
  const ctx = await newPage(pdfDoc, boldFont, regularFont);
  let { page } = ctx;
  let y = ctx.y;

  page.drawText('Overall Evaluation & Skill Breakdown', { x: PAD, y, size: 16, font: boldFont, color: C.primary });
  y -= 28;

  y = sectionHeader(ctx, y, '1. Score Breakdown');
  y -= 4;

  const scoreItems = [
    ['Technical Knowledge', report.scores?.technical || 0],
    ['Communication', report.scores?.communication || 0],
    ['Confidence', report.scores?.confidence || 0],
    ['Clarity', report.scores?.clarity || 0],
    ['Problem Solving', report.scores?.problemSolving || 0],
    ['Leadership', report.scores?.leadership || 0],
    ['Overall Score', report.scores?.overall || 0],
  ];
  for (const [label, score] of scoreItems) {
    y = scoreBar(ctx, y, label, score);
  }

  y -= 8;
  y = sectionHeader(ctx, y, '2. Strengths', C.success);
  for (const s of (report.strengths || []).slice(0, 5)) {
    y = bullet(ctx, y, '✓', C.success, s);
  }

  y -= 8;
  y = sectionHeader(ctx, y, '3. Areas for Improvement', C.warning);
  for (const w of (report.weaknesses || []).slice(0, 4)) {
    y = bullet(ctx, y, '→', C.warning, w);
  }

  y -= 8;
  y = sectionHeader(ctx, y, '4. Recommendations', C.primary);
  for (const r of (report.recommendations || []).slice(0, 4)) {
    y = bullet(ctx, y, '•', C.primary, r);
  }

  addFooter(ctx, pageNum, totalPages);
};

// ── per-question coaching pages ───────────────────────────────────────────────

const buildQuestionPage = async (pdfDoc, boldFont, regularFont, qa, qIndex, pageNum, totalPages) => {
  const ctx = await newPage(pdfDoc, boldFont, regularFont);
  let { page } = ctx;
  let y = ctx.y;

  const isRefine = qa.answerMode === 'refine';
  const sc = scoreColor(qa.score || 0);
  const statusLabel = qa.answerQualityStatus || 'Needs Refinement';
  const statusColor = statusLabel === 'Strong' ? C.success
    : statusLabel === 'Needs Refinement' ? C.warning
    : C.danger;

  page.drawText(`Question ${qIndex + 1} — Coaching Analysis`, { x: PAD, y, size: 14, font: boldFont, color: C.primary });
  y -= 22;

  // Question box
  page.drawRectangle({ x: PAD - 4, y: y - 24, width: W - (PAD - 4) * 2, height: 28, color: rgb(0.22, 0.22, 0.36) });
  const qLines = wrap(qa.question || '', 85);
  page.drawText(qLines[0] || '', { x: PAD + 4, y: y - 10, size: 10, font: boldFont, color: C.white });
  if (qLines[1]) page.drawText(qLines[1], { x: PAD + 4, y: y - 22, size: 10, font: boldFont, color: C.white });
  y -= qLines.length > 1 ? 48 : 40;

  // Status + Score badges side by side
  page.drawRectangle({ x: PAD, y: y - 14, width: 110, height: 20, color: statusColor });
  page.drawText(statusLabel, { x: PAD + 6, y: y - 7, size: 8, font: boldFont, color: C.white });
  page.drawRectangle({ x: PAD + 118, y: y - 14, width: 80, height: 20, color: sc });
  page.drawText(`Score: ${qa.score || 0}/100`, { x: PAD + 124, y: y - 7, size: 8, font: boldFont, color: C.white });
  // Mode label
  const modeLabel = isRefine ? 'MODE: REFINE ANSWER' : 'MODE: CORRECT ANSWER';
  const modeColor = isRefine ? C.primary : C.accent;
  page.drawText(modeLabel, { x: PAD + 210, y: y - 7, size: 8, font: boldFont, color: modeColor });
  y -= 28;

  // Your Answer
  y = sectionHeader(ctx, y, 'YOUR ANSWER', C.gray);
  const answerLines = wrap(qa.answer || '(no answer recorded)', 88);
  for (const l of answerLines.slice(0, 5)) {
    page.drawText(l, { x: PAD + 4, y, size: 9, font: ctx.regularFont, color: C.gray });
    y -= 13;
  }
  if (answerLines.length > 5) { page.drawText('...', { x: PAD + 4, y, size: 9, font: ctx.regularFont, color: C.gray }); y -= 13; }
  y -= 4;

  // CORRECT mode: show issue + what was expected
  if (!isRefine) {
    if (qa.issueExplanation && y > 200) {
      y = sectionHeader(ctx, y, 'ISSUE IDENTIFIED', C.danger);
      y = textBlock(ctx, y, qa.issueExplanation, 9, 86);
      y -= 4;
    }
    if (qa.whatInterviewerExpected && y > 160) {
      y = sectionHeader(ctx, y, 'WHAT THE INTERVIEWER EXPECTED', rgb(0.2, 0.5, 0.9));
      y = textBlock(ctx, y, qa.whatInterviewerExpected, 9, 86);
      y -= 4;
    }
  }

  // REFINE mode: show what you did well + what was missing + mistakes
  if (isRefine) {
    if (qa.whatYouDidWell?.length && y > 200) {
      y = sectionHeader(ctx, y, 'WHAT YOU DID WELL', C.success);
      for (const item of qa.whatYouDidWell.slice(0, 3)) { y = bullet(ctx, y, '✓', C.success, item); }
      y -= 4;
    }
    if (qa.whatWasMissing?.length && y > 160) {
      y = sectionHeader(ctx, y, 'WHAT WAS MISSING', C.warning);
      for (const item of qa.whatWasMissing.slice(0, 4)) { y = bullet(ctx, y, '✗', C.warning, item); }
      y -= 4;
    }
    if (qa.mistakes?.length && y > 120) {
      y = sectionHeader(ctx, y, 'MISTAKES IDENTIFIED', C.danger);
      for (const item of qa.mistakes.slice(0, 3)) { y = bullet(ctx, y, '!', C.danger, item); }
    }
  }

  // Reasoning
  if (qa.reasoning && y > 90) {
    page.drawText('Coaching Logic: ' + (qa.reasoning || '').slice(0, 90), { x: PAD + 4, y: y > 60 ? y : 60, size: 8, font: regularFont, color: C.gray });
  }

  addFooter(ctx, pageNum, totalPages);
};

const buildIdealAnswerPage = async (pdfDoc, boldFont, regularFont, qa, qIndex, pageNum, totalPages) => {
  const ctx = await newPage(pdfDoc, boldFont, regularFont);
  let { page } = ctx;
  let y = ctx.y;

  const isRefine = qa.answerMode === 'refine';
  const outputAnswer = isRefine ? qa.refinedAnswer : qa.idealAnswer;
  const answerTitle = isRefine ? 'REFINED INTERVIEW-READY ANSWER' : 'CORRECT INTERVIEW-READY ANSWER';
  const answerSubtitle = isRefine ? 'Your answer, professionally improved' : 'Authoritative answer with full explanation';
  const titleColor = isRefine ? C.primary : C.accent;

  page.drawText(`Question ${qIndex + 1} — ${isRefine ? 'Refined' : 'Correct'} Answer`, { x: PAD, y, size: 14, font: boldFont, color: titleColor });
  y -= 28;

  if (outputAnswer) {
    y = sectionHeader(ctx, y, answerTitle, titleColor);
    page.drawText(answerSubtitle, { x: PAD + 4, y, size: 8, font: regularFont, color: C.gray }); y -= 16;
    const lines = wrap(outputAnswer, 88);
    for (const l of lines.slice(0, 34)) {
      if (y < 120) break;
      page.drawText(l, { x: PAD + 4, y, size: 9, font: ctx.regularFont, color: C.dark });
      y -= 13;
    }
    y -= 8;
  }

  if (qa.whyIdealIsBetter?.length && y > 160) {
    y = sectionHeader(ctx, y, 'WHY THIS ANSWER IS BETTER', C.success);
    for (const item of qa.whyIdealIsBetter.slice(0, 5)) { if (y < 120) break; y = bullet(ctx, y, '✓', C.success, item); }
    y -= 4;
  }

  if (qa.improvementSuggestions?.length && y > 120) {
    y = sectionHeader(ctx, y, 'HOW TO IMPROVE', C.primary);
    for (const item of qa.improvementSuggestions.slice(0, 5)) { if (y < 80) break; y = bullet(ctx, y, '→', C.primary, item); }
  }

  addFooter(ctx, pageNum, totalPages);
};

// ── final page: roadmap + recruiter ──────────────────────────────────────────

const buildRoadmapPage = async (pdfDoc, boldFont, regularFont, report, pageNum, totalPages) => {
  const ctx = await newPage(pdfDoc, boldFont, regularFont);
  let { page } = ctx;
  let y = ctx.y;

  page.drawText('Coaching Roadmap & Recruiter Perspective', { x: PAD, y, size: 14, font: boldFont, color: C.primary });
  y -= 28;

  y = sectionHeader(ctx, y, '8. Personalized Learning Roadmap', C.accent);
  for (const item of (report.learningRoadmap || []).slice(0, 5)) {
    y = bullet(ctx, y, '▶', C.accent, item, 84);
    y -= 2;
  }

  y -= 8;
  y = sectionHeader(ctx, y, '9. Recruiter Perspective', C.primary);
  y -= 2;
  y = textBlock(ctx, y, report.recruiterPerspective || '', 9, 88);

  y -= 8;
  y = sectionHeader(ctx, y, '10. Recommended Practice Areas', C.warning);
  for (const item of (report.practiceAreas || []).slice(0, 5)) {
    y = bullet(ctx, y, '★', C.warning, item, 84);
    y -= 2;
  }

  y -= 12;
  page.drawRectangle({ x: PAD - 4, y: y - 26, width: W - (PAD - 4) * 2, height: 30, color: rgb(0.22, 0.22, 0.36) });
  page.drawText('Keep practicing. Every expert was once a beginner.  — InterviewVerse AI', {
    x: PAD + 8, y: y - 12, size: 10, font: boldFont, color: C.white,
  });

  addFooter(ctx, pageNum, totalPages);
};

// ── main export ───────────────────────────────────────────────────────────────

const generateReportPDF = async (report) => {
  try {
    const pdfDoc = await PDFDocument.create();
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

    const questions = (report.questionsAnalysis || []).filter(q => q.answer);

    // estimate total pages: cover + summary + (2 per question) + roadmap
    const totalPages = 2 + questions.length * 2 + 1;
    let pageNum = 1;

    await buildCoverPage(pdfDoc, boldFont, regularFont, report);
    await buildSummaryPage(pdfDoc, boldFont, regularFont, report, ++pageNum, totalPages);

    for (let i = 0; i < questions.length; i++) {
      await buildQuestionPage(pdfDoc, boldFont, regularFont, questions[i], i, ++pageNum, totalPages);
      await buildIdealAnswerPage(pdfDoc, boldFont, regularFont, questions[i], i, ++pageNum, totalPages);
    }

    await buildRoadmapPage(pdfDoc, boldFont, regularFont, report, ++pageNum, totalPages);

    return await pdfDoc.save();
  } catch (err) {
    console.error('generateReportPDF error:', err);
    throw err;
  }
};

module.exports = { generateReportPDF };
