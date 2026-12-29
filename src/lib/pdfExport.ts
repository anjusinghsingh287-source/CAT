import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AssessmentRecord,
  CAT_2027_ROADMAP,
  MistakeEntry,
  StrategyPlan,
  StudyTask,
  UserProfile,
} from '../types/cat';
import { calculateIimEstimates, targetPercentileToNumber } from './iimEngine';

type JsPdfWithAutoTable = jsPDF & {
  lastAutoTable?: { finalY: number };
};

export interface StudyPlanExportInput {
  profile: UserProfile;
  strategies: StrategyPlan[];
  tasks: StudyTask[];
  assessments: AssessmentRecord[];
  mistakes: MistakeEntry[];
}

const INK: [number, number, number] = [15, 23, 42]; // #0f172a
const TEAL: [number, number, number] = [15, 118, 110]; // #0f766e
const SLATE: [number, number, number] = [71, 85, 105]; // #475569
const MUTED: [number, number, number] = [100, 116, 139]; // #64748b
const BORDER: [number, number, number] = [226, 232, 240]; // #e2e8f0
const SOFT_BG: [number, number, number] = [248, 250, 252]; // #f8fafc
const TEAL_SOFT: [number, number, number] = [240, 253, 250]; // #f0fdfa

function sanitizePdfText(value: string | number | null | undefined): string {
  return String(value ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/\u2212/g, '-')
    .replace(/\u00b7/g, '|')
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, '')
    .trim();
}

function getLastY(doc: JsPdfWithAutoTable, fallback: number): number {
  return doc.lastAutoTable?.finalY ?? fallback;
}

function ensureSpace(doc: jsPDF, currentY: number, needed: number): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (currentY + needed > pageHeight - 20) {
    doc.addPage();
    return 20;
  }
  return currentY;
}

function drawSectionHeading(doc: jsPDF, y: number, kicker: string, title: string): number {
  const nextY = ensureSpace(doc, y, 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...TEAL);
  doc.text(sanitizePdfText(kicker), 14, nextY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...INK);
  doc.text(sanitizePdfText(title), 14, nextY + 6);

  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.3);
  doc.line(14, nextY + 9, doc.internal.pageSize.getWidth() - 14, nextY + 9);
  return nextY + 14;
}

function buildWeeklyMilestones(
  profile: UserProfile,
  activeStrategy: StrategyPlan | undefined,
  tasks: StudyTask[],
  mistakes: MistakeEntry[]
): Array<{ week: string; focus: string; targets: string; hours: string }> {
  const weeklyHours = Math.round(profile.dailyStudyHours * 7);
  const weakList = mistakes
    .filter((m) => !m.resolved)
    .map((m) => sanitizePdfText(m.topic))
    .slice(0, 3);
  const priorityTopics = activeStrategy?.priorityTopics?.length
    ? activeStrategy.priorityTopics.map(sanitizePdfText)
    : ['Arithmetic Core', 'Reading Comprehension', 'Arrangement Sets', 'Algebra Basics'];
  const pendingTaskTitles = tasks
    .filter((t) => t.status === 'pending')
    .slice(0, 3)
    .map((t) => sanitizePdfText(t.title));

  return [
    {
      week: 'Week 1',
      focus: activeStrategy
        ? `${sanitizePdfText(activeStrategy.phaseFocus)} - Baseline & Core`
        : 'Diagnostic & Routine Setup',
      targets:
        pendingTaskTitles.length > 0
          ? pendingTaskTitles.join('; ')
          : `Complete baseline VARC/DILR/QA diagnostic; lock daily RC reading; revise ${priorityTopics[0] || 'Arithmetic'} fundamentals.`,
      hours: `${weeklyHours} hrs`,
    },
    {
      week: 'Week 2',
      focus: 'Topic Strengthening & Timed Sets',
      targets: `Drill ${priorityTopics.slice(0, 2).join(' & ') || 'core concepts'}; solve 2 timed DILR sets every alternate day; log all errors by type.`,
      hours: `${weeklyHours} hrs`,
    },
    {
      week: 'Week 3',
      focus: 'Sectional Testing & Error Elimination',
      targets:
        weakList.length > 0
          ? `Take 1 timed sectional per section; run spaced revision on weak topics: ${weakList.join(', ')}.`
          : `Take 2 timed sectional tests; review wrong-vs-skipped decisions; build formula & inference summary notes.`,
      hours: `${weeklyHours} hrs`,
    },
    {
      week: 'Week 4',
      focus: 'Checkpoint Mock & Strategy Review',
      targets: `Attempt 1 full-length or cumulative milestone test; evaluate accuracy against ${sanitizePdfText(profile.targetPercentile)} target; recalibrate next month's strategy.`,
      hours: `${weeklyHours} hrs`,
    },
  ];
}

function addFooters(doc: jsPDF, generatedDate: string): void {
  const totalPages = doc.getNumberOfPages();
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.25);
    doc.line(14, height - 13, width - 14, height - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(
      `CAT Strategy AI 2027 | Generated ${generatedDate} | Reference: CAT 2026 pattern`,
      14,
      height - 8
    );
    doc.text(`Page ${i} of ${totalPages}`, width - 14, height - 8, { align: 'right' });
  }
}

export function exportStudyPlanPdf({
  profile,
  strategies,
  tasks,
  assessments,
  mistakes,
}: StudyPlanExportInput): string {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' }) as JsPdfWithAutoTable;
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - 28;
  const today = new Date().toISOString().slice(0, 10);

  const activeStrategy =
    strategies.find((s) => s.status === 'approved') ??
    strategies.find((s) => s.status === 'proposed');

  // --- Executive Header Banner ---
  doc.setFillColor(...INK);
  doc.rect(0, 0, pageWidth, 42, 'F');

  doc.setFillColor(...TEAL);
  doc.rect(0, 42, pageWidth, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(153, 246, 228); // soft teal accent
  doc.text('CAT 2027 PREPARATION & IIM ADMISSION STRATEGY', 14, 15);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255);
  doc.text('Personalized Study Plan', 14, 25);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text(
    sanitizePdfText(
      `Prepared for ${profile.displayName}  |  Target: ${profile.targetPercentile} Percentile  |  Exported ${today}`
    ),
    14,
    34
  );

  // --- 4-Column KPI Summary Strip ---
  let y = 52;
  const cardGap = 4;
  const cardW = (contentWidth - cardGap * 3) / 4;
  const latestPct = assessments[0]?.estimatedPercentile;

  const kpis = [
    { label: 'Target Percentile', value: profile.targetPercentile },
    { label: 'Progress', value: `${Math.round(profile.preparationProgress)}%` },
    { label: 'Daily Pace', value: `${profile.dailyStudyHours} hrs/day` },
    {
      label: latestPct ? 'Latest Est. %ile' : 'Study Streak',
      value: latestPct ? `${latestPct}%ile` : `${profile.studyStreak} days`,
    },
  ];

  kpis.forEach((k, idx) => {
    const x = 14 + idx * (cardW + cardGap);
    doc.setFillColor(...SOFT_BG);
    doc.setDrawColor(...BORDER);
    doc.roundedRect(x, y, cardW, 18, 2, 2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(sanitizePdfText(k.label), x + 4, y + 6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...INK);
    doc.text(sanitizePdfText(k.value), x + 4, y + 13.5);
  });

  y += 25;

  // --- Aspirant Profile Summary ---
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(14, y, contentWidth, 16, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...SLATE);
  doc.text('ASPIRANT PROFILE:', 18, y + 6.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...INK);
  const profileLine = sanitizePdfText(
    `10th: ${profile.tenthPercent}% | 12th: ${profile.twelfthPercent}% | UG: ${profile.graduationPercent}% (${profile.graduationStream}) | Work Ex: ${profile.workExMonths} months | Category: ${profile.category.replace('_', '-').toUpperCase()} | Gender: ${profile.gender}`
  );
  doc.text(profileLine, 18, y + 12);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  doc.text(
    sanitizePdfText(
      `Operating mode: ${profile.operatingMode.replace(/_/g, ' ')}  |  Depth: ${profile.preparationDepth}  |  Note: Uses CAT 2026 pattern & admission policies as reference until CAT 2027 releases.`
    ),
    14,
    y + 21
  );

  y += 29;

  // --- Section 1: Active Strategy Overview ---
  y = drawSectionHeading(
    doc,
    y,
    'SECTION 01  |  ADAPTIVE STRATEGY',
    activeStrategy ? sanitizePdfText(activeStrategy.title) : 'Baseline Strategy Framework'
  );

  if (activeStrategy) {
    doc.setFillColor(...TEAL_SOFT);
    doc.setDrawColor(153, 246, 228);
    const rationaleLines = doc.splitTextToSize(
      sanitizePdfText(activeStrategy.rationale || 'Personalized preparation roadmap aligned to your current performance.'),
      contentWidth - 8
    );
    const boxHeight = Math.max(24, 18 + rationaleLines.length * 4.2);
    y = ensureSpace(doc, y, boxHeight + 6);
    doc.roundedRect(14, y, contentWidth, boxHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...TEAL);
    doc.text(
      sanitizePdfText(
        `${activeStrategy.phaseFocus}  |  Status: ${activeStrategy.status.toUpperCase()}  |  Weekly Split: ${activeStrategy.weeklyHoursSplit}`
      ),
      18,
      y + 6.5
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(...INK);
    doc.text(rationaleLines, 18, y + 12.5);

    const metaY = y + 13.5 + rationaleLines.length * 4.2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...SLATE);
    doc.text(
      sanitizePdfText(
        `Sectional Raw Benchmarks:  VARC ${activeStrategy.varcTarget}   |   DILR ${activeStrategy.dilrTarget}   |   QA ${activeStrategy.qaTarget}`
      ),
      18,
      metaY
    );
    y += boxHeight + 5;

    if (activeStrategy.priorityTopics.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...INK);
      doc.text('Priority Topics: ', 14, y + 2);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...SLATE);
      const prioLines = doc.splitTextToSize(
        sanitizePdfText(activeStrategy.priorityTopics.join(', ')),
        contentWidth - 28
      );
      doc.text(prioLines, 42, y + 2);
      y += prioLines.length * 4.2 + 3;
    }

    if (activeStrategy.nextBestAction) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...TEAL);
      const nextLines = doc.splitTextToSize(
        sanitizePdfText(`Next Best Action: ${activeStrategy.nextBestAction}`),
        contentWidth
      );
      doc.text(nextLines, 14, y + 2);
      y += nextLines.length * 4.2 + 5;
    }
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...SLATE);
    const intro = doc.splitTextToSize(
      'No custom AI strategy plan has been generated yet. The weekly milestones and seven-phase roadmap below are calibrated to your configured target percentile and daily study commitment. Use "Generate Adaptive Plan" inside the dashboard to personalize further after your baseline diagnostic.',
      contentWidth
    );
    doc.text(intro, 14, y);
    y += intro.length * 4.5 + 5;
  }

  // --- Section 2: 4-Week Milestone Action Plan ---
  y = drawSectionHeading(
    doc,
    y + 2,
    'SECTION 02  |  WEEKLY EXECUTION',
    'Four-Week Milestone Plan'
  );

  const weeklyRows = buildWeeklyMilestones(profile, activeStrategy, tasks, mistakes);
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    head: [['Week', 'Primary Focus', 'Weekly Milestones & Deliverables', 'Budget']],
    body: weeklyRows.map((w) => [w.week, w.focus, `[ ] ${w.targets}`, w.hours]),
    theme: 'grid',
    headStyles: {
      fillColor: INK,
      textColor: [255, 255, 255],
      fontSize: 8.5,
      fontStyle: 'bold',
      cellPadding: 3,
    },
    bodyStyles: {
      fontSize: 8.2,
      textColor: INK,
      cellPadding: 3.2,
      valign: 'top',
    },
    alternateRowStyles: { fillColor: SOFT_BG },
    columnStyles: {
      0: { cellWidth: 18, fontStyle: 'bold' },
      1: { cellWidth: 42 },
      2: { cellWidth: 102 },
      3: { cellWidth: 20, halign: 'right', fontStyle: 'bold' },
    },
  });
  y = getLastY(doc, y + 40) + 10;

  // --- Section 3: Scheduled AI Tasks ---
  if (tasks.length > 0) {
    y = drawSectionHeading(
      doc,
      y,
      'SECTION 03  |  DAILY TASK QUEUE',
      `Scheduled Study Tasks (${tasks.length})`
    );
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['Done', 'Task', 'Section', 'Topic', 'Time', 'Priority', 'Agent']],
      body: tasks.slice(0, 30).map((t) => [
        t.status === 'completed' ? '[x]' : '[ ]',
        sanitizePdfText(t.title),
        t.section,
        sanitizePdfText(t.topic),
        `${t.estimatedMinutes}m`,
        t.priority,
        sanitizePdfText(t.sourceAgent),
      ]),
      theme: 'striped',
      headStyles: {
        fillColor: TEAL,
        textColor: [255, 255, 255],
        fontSize: 8,
        fontStyle: 'bold',
        cellPadding: 2.5,
      },
      bodyStyles: {
        fontSize: 7.8,
        textColor: INK,
        cellPadding: 2.4,
      },
      columnStyles: {
        0: { cellWidth: 11, halign: 'center' },
        1: { cellWidth: 64 },
        2: { cellWidth: 16 },
        3: { cellWidth: 30 },
        4: { cellWidth: 14, halign: 'right' },
        5: { cellWidth: 16 },
        6: { cellWidth: 31 },
      },
    });
    y = getLastY(doc, y + 30) + 10;
  }

  // --- Section 4: Seven-Phase CAT 2027 Roadmap ---
  doc.addPage();
  y = 20;
  y = drawSectionHeading(
    doc,
    y,
    'SECTION 04  |  ANNUAL TIMELINE',
    'CAT 2027 Seven-Phase Preparation Roadmap'
  );

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    head: [['Phase', 'Window', 'Objective', 'Key Weekly & Phase Milestones']],
    body: CAT_2027_ROADMAP.map((phase, idx) => [
      `${String(idx + 1).padStart(2, '0')}. ${sanitizePdfText(phase.phase)}`,
      sanitizePdfText(phase.period),
      sanitizePdfText(phase.summary),
      phase.milestones.map((m) => `- ${sanitizePdfText(m)}`).join('\n'),
    ]),
    theme: 'grid',
    headStyles: {
      fillColor: INK,
      textColor: [255, 255, 255],
      fontSize: 8.5,
      fontStyle: 'bold',
      cellPadding: 3,
    },
    bodyStyles: {
      fontSize: 8,
      textColor: INK,
      cellPadding: 3.2,
      valign: 'top',
    },
    alternateRowStyles: { fillColor: SOFT_BG },
    columnStyles: {
      0: { cellWidth: 34, fontStyle: 'bold' },
      1: { cellWidth: 26 },
      2: { cellWidth: 46 },
      3: { cellWidth: 76 },
    },
  });
  y = getLastY(doc, y + 80) + 10;

  // --- Section 5: IIM Shortlist Outlook Snapshot ---
  const targetNum = targetPercentileToNumber(profile.targetPercentile);
  const estimates = calculateIimEstimates(profile, targetNum);

  y = drawSectionHeading(
    doc,
    y,
    'SECTION 05  |  IIM ADMISSION INTELLIGENCE',
    `Shortlist Snapshot at ${profile.targetPercentile} Target (CAT 2026 Ref.)`
  );

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    head: [['Institute', 'Weights (C/A/W/D)', 'Sectional Ref.', 'Est. Cutoff', 'Composite', 'Outlook']],
    body: estimates.map((e) => [
      sanitizePdfText(e.name),
      `${e.catWeight}/${e.academicsWeight}/${e.workExWeight}/${e.diversityWeight}`,
      sanitizePdfText(e.sectionalCutoff),
      `${e.requiredPercentile.toFixed(1)}%`,
      String(e.compositeScore),
      e.likelihood,
    ]),
    theme: 'striped',
    headStyles: {
      fillColor: TEAL,
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
      cellPadding: 2.5,
    },
    bodyStyles: {
      fontSize: 8,
      textColor: INK,
      cellPadding: 2.5,
    },
    columnStyles: {
      0: { cellWidth: 44, fontStyle: 'bold' },
      1: { cellWidth: 32 },
      2: { cellWidth: 36 },
      3: { cellWidth: 22, halign: 'right' },
      4: { cellWidth: 24, halign: 'right' },
      5: { cellWidth: 24, halign: 'right', fontStyle: 'bold' },
    },
  });
  y = getLastY(doc, y + 40) + 8;

  // --- Optional Recent Assessments Snapshot ---
  if (assessments.length > 0) {
    y = drawSectionHeading(
      doc,
      y,
      'SECTION 06  |  PERFORMANCE LOG',
      `Recent Diagnostics & Practice Results (${Math.min(10, assessments.length)})`
    );
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['Assessment', 'Type', 'Raw', 'Accuracy', 'Est. %ile', 'Weak Topics']],
      body: assessments.slice(0, 10).map((a) => [
        sanitizePdfText(a.title),
        a.type,
        String(a.rawScore),
        `${a.accuracyPercent}%`,
        String(a.estimatedPercentile),
        sanitizePdfText(a.weakTopics.slice(0, 3).join(', ') || 'None'),
      ]),
      theme: 'grid',
      headStyles: {
        fillColor: INK,
        textColor: [255, 255, 255],
        fontSize: 8,
        fontStyle: 'bold',
        cellPadding: 2.5,
      },
      bodyStyles: {
        fontSize: 7.8,
        textColor: INK,
        cellPadding: 2.5,
      },
    });
  }

  addFooters(doc, today);

  const slugName = sanitizePdfText(profile.displayName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'aspirant';
  const filename = `cat-2027-study-plan-${slugName}-${today}.pdf`;
  doc.save(filename);
  return filename;
}
