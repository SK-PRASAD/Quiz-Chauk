
(() => {
  'use strict';

  const MAKE_WEBHOOK_URL = 'https://hook.eu1.make.com/n9e607y9n9q8fsg2qlmhqelwp5cvyjsd';

  const questionElement = document.getElementById('questionText');
  const counterElement = document.getElementById('qCounter');

  if (!questionElement || !counterElement) {
    console.warn('Quiz Chauk: Question elements not found.');
    return;
  }

  // Prevent duplicate initialization
  if (document.querySelector('.quiz-report')) return;

  // ---------------- STYLES ----------------

  const styles = document.createElement('style');
  styles.textContent = `
    .quiz-report {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 12px;
      margin-bottom: 12px;
    }

    .quiz-report button {
      min-height: 40px;
      padding: 8px 16px;
      border: 1px solid var(--glass-border, rgba(255,255,255,.6));
      border-radius: 12px;
      background: var(--glass-bg, rgba(255,255,255,.35));
      color: var(--text, #1e293b);
      font: inherit;
      font-size: .9rem;
      font-weight: 600;
      cursor: pointer;
      transition: transform .2s ease, border-color .2s ease, opacity .2s ease;
    }

    .quiz-report button:hover:not(:disabled) {
      transform: translateY(-2px);
      border-color: var(--accent, #6366f1);
    }

    .quiz-report button:disabled {
      opacity: .65;
      cursor: wait;
    }

    .quiz-report-status {
      color: var(--text-soft, #475569);
      font-size: .875rem;
    }

    .quiz-report-status[data-state="error"] {
      color: var(--danger, #ef4444);
    }

    .quiz-report-status[data-state="success"] {
      color: var(--success, #10b981);
    }

    @media (max-width: 480px) {
      .quiz-report {
        justify-content: space-between;
        align-items: flex-start;
        flex-wrap: wrap;
      }
    }
  `;

  document.head.appendChild(styles);

  // ---------------- REPORT BUTTON ----------------

  const reportBar = document.createElement('div');
  reportBar.className = 'quiz-report';

  const reportButton = document.createElement('button');
  reportButton.type = 'button';
  reportButton.textContent = '⚑ Report';
  reportButton.setAttribute('aria-label', 'Report this question');

  const status = document.createElement('span');
  status.className = 'quiz-report-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  reportBar.append(reportButton, status);
  questionElement.parentNode.insertBefore(reportBar, questionElement);

  // ---------------- SUBJECT NAMES ----------------

  const subjectNames = {
    aapdaprabandhan: 'Disaster Management',
    political: 'Political Science',
    politicalscience: 'Political Science',
    vyakaran: 'Hindi Grammar',
    chemistry: 'Chemistry',
    biology: 'Biology',
    physics: 'Physics',
    history: 'History',
    geography: 'Geography',
    economics: 'Economics',
    mathematics: 'Mathematics',
    maths: 'Mathematics',
    english: 'English',
    hindi: 'Hindi'
  };

  const knownChapterNames = {
    chemistry: {
      '02': 'अम्ल, क्षारक एवं लवण',
      '2': 'अम्ल, क्षारक एवं लवण'
    }
  };

  // ---------------- HELPERS ----------------

  function decodeSegment(segment) {
    try {
      return decodeURIComponent(segment);
    } catch {
      return segment;
    }
  }

  function getPathSegments() {
    return window.location.pathname
      .split('/')
      .filter(Boolean)
      .map(decodeSegment);
  }

  function normalizeClass(value) {
    const match = String(value || '')
      .trim()
      .match(/^(?:class\s*)?(10|12)(?:th)?$/i);

    return match ? `${match[1]}th` : '';
  }

  function normalizeSubject(value) {
    let cleaned = String(value || '')
      .replace(/^Class(?:10|12)_/i, '')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/[_-]+/g, ' ')
      .trim();

    const key = cleaned.toLowerCase().replace(/[\s-]+/g, '');

    if (subjectNames[key]) return subjectNames[key];

    return cleaned.replace(/\b[a-z]/g, letter =>
      letter.toUpperCase()
    );
  }

  function normalizePart(value) {
    const match = String(value || '')
      .trim()
      .match(/^(?:part[\s_-]*)?(i{1,3}|[1-3])$/i);

    if (!match) return '';

    const parts = {
      i: 'I',
      ii: 'II',
      iii: 'III',
      '1': 'I',
      '2': 'II',
      '3': 'III'
    };

    return `Part ${parts[match[1].toLowerCase()]}`;
  }

  function readMetadata(key) {
    const roots = [
      document.documentElement,
      document.body
    ];

    for (const root of roots) {
      const value = root?.dataset?.[key];

      if (value && String(value).trim()) {
        return String(value).trim();
      }
    }

    const metaName = 'quiz-' + key.replace(
      /[A-Z]/g,
      letter => '-' + letter.toLowerCase()
    );

    const meta = document.querySelector(
      `meta[name="${metaName}"]`
    );

    return meta?.content?.trim() || '';
  }

  function getFileDetails() {
    const segments = getPathSegments();
    const filename = segments[segments.length - 1] || '';
    const stem = filename.replace(/\.html?$/i, '');

    // Detect class from folder, not Windows drive name.
    const classFolder = segments.find(segment =>
      Boolean(normalizeClass(segment))
    );

    const className =
      normalizeClass(readMetadata('class')) ||
      normalizeClass(classFolder);

    const isPreviousYear = segments.some(segment =>
      /^previous[\s_-]*year[\s_-]*quiz$/i.test(segment)
    );

    // Subject is normally the folder immediately after 10th/12th.
    const classIndex = segments.findIndex(segment =>
      Boolean(normalizeClass(segment))
    );

    let subjectFolder =
      classIndex >= 0 ? segments[classIndex + 1] || '' : '';

    if (/^Class(?:10|12)_/i.test(subjectFolder)) {
      subjectFolder = subjectFolder.replace(
        /^Class(?:10|12)_/i,
        ''
      );
    }

    if (isPreviousYear && !subjectFolder) {
      subjectFolder = stem.replace(/^new[_-]?/i, '');
    }

    const subject = normalizeSubject(
      readMetadata('subject') || subjectFolder
    );

    // Part can be in metadata, folder or filename.
    const partFolder = segments.find(segment =>
      /^part[\s_-]*(?:i{1,3}|[1-3])$/i.test(segment)
    );

    const filenamePart = stem.match(
      /[_-](i{1,3}|[1-3])$/i
    );

    const part = normalizePart(
      readMetadata('part') ||
      partFolder ||
      (filenamePart ? filenamePart[1] : '')
    );

    // Extract chapter number from common filename patterns.
    const numberMatch = stem.match(
      /^(?:new[_-]?(?:ch(?:apter)?[_-]?)?)?(\d+)(?=[_. -]|$)/i
    );

    const chapterNumber =
      readMetadata('chapterNumber') ||
      (numberMatch ? numberMatch[1] : '');

    // Prefer explicit metadata, then meaningful filename, then title.
    let chapterName = readMetadata('chapterName');

    const isGenericFilename =
      /^(?:new[_-]?)?(?:ch(?:apter)?[_-]?)?\d+(?:[_-](?:i{1,3}|prose|kavy|purak|hindi))?$/i
        .test(stem);

    if (!chapterName && !isGenericFilename && !isPreviousYear) {
      chapterName = stem
        .replace(/^new[_-]?/i, '')
        .replace(/^(?:ch(?:apter)?[_-]?)?\d+[_\s.-]*/i, '')
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }

    const title = (document.title || '').trim();

    if (
      !chapterName &&
      title &&
      !/^quiz chauk$/i.test(title)
    ) {
      chapterName = title.replace(/^quiz chauk\s*[-:|]\s*/i, '').trim();
    }

    const subjectKey = subject.toLowerCase().replace(/[\s-]+/g, '');
    const chapterMap = knownChapterNames[subjectKey];

    if (
      !chapterName &&
      chapterMap &&
      chapterNumber &&
      chapterMap[chapterNumber]
    ) {
      chapterName = chapterMap[chapterNumber];
    }

    return {
      className,
      subject,
      chapterNumber,
      chapterName,
      part,
      isPreviousYear
    };
  }

  function getQuestionNumber() {
    const text = (counterElement.textContent || '').trim();

    const match = text.match(
      /^(?:question\s*|q\.?\s*)?(\d+)(?:\s+of\s+\d+)?$/i
    );

    return match ? match[1] : '';
  }

  function getReportDetails() {
    const page = getFileDetails();

    const questionNumber = getQuestionNumber();
    const questionText = (questionElement.textContent || '')
      .trim();

    if (!questionNumber || !questionText) {
      throw new Error('Current question details nahi mil paayi.');
    }

    return {
      class: page.className,
      subject: page.subject,
      chapter_number: page.chapterNumber,
      chapter_name: page.chapterName,
      part: page.part,
      question_number: questionNumber,
      question_text: questionText,
      page_url: window.location.href
    };
  }

  // ---------------- SEND REPORT ----------------

  let isSubmitting = false;

  reportButton.addEventListener('click', async () => {
    if (isSubmitting) return;

    if (
      !MAKE_WEBHOOK_URL ||
      MAKE_WEBHOOK_URL === 'YOUR_NEW_MAKE_WEBHOOK_URL'
    ) {
      status.dataset.state = 'error';
      status.textContent = 'Make webhook URL configure karein.';
      return;
    }

    let details;

    try {
      details = getReportDetails();
    } catch (error) {
      status.dataset.state = 'error';
      status.textContent =
        error.message || 'Question details available nahi hain.';
      return;
    }

    isSubmitting = true;
    reportButton.disabled = true;
    reportButton.textContent = 'Sending...';

    status.dataset.state = '';
    status.textContent = '';

    try {
      const response = await fetch(MAKE_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(details)
      });

      if (!response.ok) {
        throw new Error(`Webhook error: ${response.status}`);
      }

      status.dataset.state = 'success';
      status.textContent = 'Report bhej diya gaya. Dhanyavaad!';

    } catch (error) {
      console.error('Quiz Chauk report error:', error);

      status.dataset.state = 'error';
      status.textContent =
        'Report nahi bheja ja saka. Dobara try karein.';

    } finally {
      isSubmitting = false;
      reportButton.disabled = false;
      reportButton.textContent = '⚑ Report';
    }
  });

})();
