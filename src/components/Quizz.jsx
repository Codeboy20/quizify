import React, { useEffect, useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  CodeBracketSquareIcon,
  CpuChipIcon,
  DevicePhoneMobileIcon,
  PencilSquareIcon,
  PlusIcon,
  RocketLaunchIcon,
  SparklesIcon,
  TrashIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline';
import {
  buildCustomQuizCategory,
  CUSTOM_QUIZ_STORAGE_KEY,
  defaultQuizCatalog,
} from '../data/quizCatalog';
import { downloadQuizReportPdf } from '../utils/pdfReport';

const PASS_MARK = 60;

const iconMap = {
  code: CodeBracketSquareIcon,
  sparkles: SparklesIcon,
  cpu: CpuChipIcon,
  mobile: DevicePhoneMobileIcon,
  pencil: PencilSquareIcon,
};

const createEmptyDraftQuestion = () => ({
  question: '',
  options: ['', '', '', ''],
  correctOptionIndex: 0,
  description: '',
});

const createEmptyCustomQuiz = () => ({
  title: '',
  description: '',
  questions: [],
});

const formatTime = (seconds) => {
  const safeValue = Math.max(seconds, 0);
  const minutes = Math.floor(safeValue / 60);
  const remaining = safeValue % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`;
};

const getQuizDuration = (questionCount) => Math.max(questionCount * 45, 90);

const buildQuizResult = (quiz, answers, timeSpent) => {
  const questionResults = quiz.questions.map((question) => {
    const selectedAnswer = answers[question.id];
    return {
      ...question,
      isCorrect: selectedAnswer === question.answer,
      selectedAnswer,
    };
  });

  const correctCount = questionResults.filter((question) => question.isCorrect).length;
  const percentage = Math.round((correctCount / quiz.questions.length) * 100);
  let summary = 'Needs another pass';

  if (percentage >= 85) {
    summary = 'Excellent command';
  } else if (percentage >= PASS_MARK) {
    summary = 'Strong progress';
  } else if (percentage >= 40) {
    summary = 'Growing momentum';
  }

  return {
    correctCount,
    totalQuestions: quiz.questions.length,
    percentage,
    summary,
    timeSpent,
    questionResults,
  };
};

const LoadingState = () => (
  <div className="glass-panel reveal-up rounded-[2rem] border border-white/60 p-8 text-center shadow-[0_25px_100px_rgba(15,23,42,0.18)]">
    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-950 text-white">
      <RocketLaunchIcon className="h-8 w-8 animate-pulse" />
    </div>
    <h3 className="mt-5 font-heading text-2xl font-semibold text-slate-900">Building your report</h3>
    <p className="mt-2 text-sm leading-6 text-slate-600">
      Scoring answers, preparing insights, and getting everything ready for export.
    </p>
  </div>
);

function Quizz() {
  const { user } = useAuth0();
  const [customQuiz, setCustomQuiz] = useState(null);
  const [selectedQuizId, setSelectedQuizId] = useState(defaultQuizCatalog[0].id);
  const [answers, setAnswers] = useState({});
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(getQuizDuration(defaultQuizCatalog[0].questions.length));
  const [isQuizStarted, setIsQuizStarted] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [result, setResult] = useState(null);
  const [pendingSubmission, setPendingSubmission] = useState(null);
  const [isCreatorOpen, setIsCreatorOpen] = useState(false);
  const [customQuizDraft, setCustomQuizDraft] = useState(createEmptyCustomQuiz());
  const [draftQuestion, setDraftQuestion] = useState(createEmptyDraftQuestion());
  const [creatorError, setCreatorError] = useState('');
  const [creatorNotice, setCreatorNotice] = useState('');

  const availableQuizzes = customQuiz ? [...defaultQuizCatalog, customQuiz] : defaultQuizCatalog;
  const activeQuiz =
    availableQuizzes.find((quiz) => quiz.id === selectedQuizId) || availableQuizzes[0];
  const activeQuestion = activeQuiz.questions[activeQuestionIndex];
  const answeredCount = Object.keys(answers).length;
  const progressPercent = Math.round(((activeQuestionIndex + 1) / activeQuiz.questions.length) * 100);
  const answerProgress = Math.round((answeredCount / activeQuiz.questions.length) * 100);
  const quizDuration = getQuizDuration(activeQuiz.questions.length);

  useEffect(() => {
    const storedQuiz = window.localStorage.getItem(CUSTOM_QUIZ_STORAGE_KEY);

    if (!storedQuiz) {
      return;
    }

    try {
      const parsedQuiz = JSON.parse(storedQuiz);
      setCustomQuiz(buildCustomQuizCategory(parsedQuiz));
      setCustomQuizDraft(parsedQuiz);
    } catch (error) {
      console.error('Could not parse custom quiz', error);
    }
  }, []);

  useEffect(() => {
    const validQuizIds = [...defaultQuizCatalog, ...(customQuiz ? [customQuiz] : [])].map(
      (quiz) => quiz.id,
    );

    if (!validQuizIds.includes(selectedQuizId)) {
      setSelectedQuizId(defaultQuizCatalog[0].id);
    }
  }, [customQuiz, selectedQuizId]);

  useEffect(() => {
    setAnswers({});
    setActiveQuestionIndex(0);
    setTimeLeft(getQuizDuration(activeQuiz.questions.length));
    setIsQuizStarted(false);
    setShowResult(false);
    setResult(null);
    setPendingSubmission(null);
  }, [selectedQuizId, activeQuiz.questions.length]);

  useEffect(() => {
    if (!isQuizStarted || showResult || pendingSubmission) {
      return undefined;
    }

    if (timeLeft === 0) {
      setPendingSubmission({
        reason: 'timeout',
        timeSpent: quizDuration,
      });
      return undefined;
    }

    const timerId = window.setTimeout(() => {
      setTimeLeft((currentTime) => currentTime - 1);
    }, 1000);

    return () => window.clearTimeout(timerId);
  }, [isQuizStarted, pendingSubmission, quizDuration, showResult, timeLeft]);

  useEffect(() => {
    if (!pendingSubmission) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => {
      const nextResult = buildQuizResult(activeQuiz, answers, pendingSubmission.timeSpent);
      setResult(nextResult);
      setShowResult(true);
      setPendingSubmission(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 900);

    return () => window.clearTimeout(timeoutId);
  }, [activeQuiz, answers, pendingSubmission]);

  const handleAnswerSelect = (option) => {
    if (!isQuizStarted) {
      return;
    }

    setAnswers((currentAnswers) => ({
      ...currentAnswers,
      [activeQuestion.id]: option,
    }));
  };

  const handleStartQuiz = () => {
    setAnswers({});
    setActiveQuestionIndex(0);
    setTimeLeft(getQuizDuration(activeQuiz.questions.length));
    setShowResult(false);
    setResult(null);
    setPendingSubmission(null);
    setIsQuizStarted(true);
  };

  const handleSubmit = () => {
    if (!isQuizStarted || pendingSubmission || showResult) {
      return;
    }

    setPendingSubmission({
      reason: 'manual',
      timeSpent: quizDuration - timeLeft,
    });
  };

  const handleRestart = () => {
    setAnswers({});
    setActiveQuestionIndex(0);
    setTimeLeft(getQuizDuration(activeQuiz.questions.length));
    setIsQuizStarted(false);
    setShowResult(false);
    setResult(null);
    setPendingSubmission(null);
  };

  const handleDraftOptionChange = (index, value) => {
    setDraftQuestion((currentQuestion) => {
      const nextOptions = [...currentQuestion.options];
      nextOptions[index] = value;
      return {
        ...currentQuestion,
        options: nextOptions,
      };
    });
  };

  const handleAddDraftQuestion = () => {
    const cleanQuestion = draftQuestion.question.trim();
    const cleanOptions = draftQuestion.options.map((option) => option.trim());
    const cleanDescription = draftQuestion.description.trim();

    if (!cleanQuestion || cleanOptions.some((option) => !option)) {
      setCreatorError('Add a question and all four options before saving it to your custom quiz.');
      setCreatorNotice('');
      return;
    }

    const nextQuestion = {
      question: cleanQuestion,
      options: cleanOptions,
      answer: cleanOptions[draftQuestion.correctOptionIndex],
      description: cleanDescription || 'Custom question created by you.',
    };

    setCustomQuizDraft((currentQuiz) => ({
      ...currentQuiz,
      questions: [...currentQuiz.questions, nextQuestion],
    }));
    setDraftQuestion(createEmptyDraftQuestion());
    setCreatorError('');
    setCreatorNotice(`Question ${customQuizDraft.questions.length + 1} added to your custom quiz.`);
  };

  const handleRemoveDraftQuestion = (questionIndex) => {
    setCustomQuizDraft((currentQuiz) => ({
      ...currentQuiz,
      questions: currentQuiz.questions.filter((_, index) => index !== questionIndex),
    }));
    setCreatorNotice('Removed that custom question.');
    setCreatorError('');
  };

  const handleSaveCustomQuiz = () => {
    const cleanTitle = customQuizDraft.title.trim();
    const cleanDescription = customQuizDraft.description.trim();

    if (!cleanTitle) {
      setCreatorError('Give your custom quiz a title before saving it.');
      setCreatorNotice('');
      return;
    }

    if (!customQuizDraft.questions.length) {
      setCreatorError('Add at least one question before saving your custom quiz.');
      setCreatorNotice('');
      return;
    }

    const normalizedQuiz = {
      title: cleanTitle,
      description: cleanDescription,
      questions: customQuizDraft.questions.map((question, index) => ({
        ...question,
        id: index + 1,
      })),
    };

    window.localStorage.setItem(CUSTOM_QUIZ_STORAGE_KEY, JSON.stringify(normalizedQuiz));
    const builtQuiz = buildCustomQuizCategory(normalizedQuiz);

    setCustomQuiz(builtQuiz);
    setCustomQuizDraft(normalizedQuiz);
    setSelectedQuizId(builtQuiz.id);
    setCreatorNotice('Custom quiz saved. It is now available in your quiz type cards.');
    setCreatorError('');
    setIsCreatorOpen(false);
  };

  const handleClearCustomQuiz = () => {
    window.localStorage.removeItem(CUSTOM_QUIZ_STORAGE_KEY);
    setCustomQuiz(null);
    setCustomQuizDraft(createEmptyCustomQuiz());
    setDraftQuestion(createEmptyDraftQuestion());
    setCreatorNotice('Removed the saved custom quiz from this browser.');
    setCreatorError('');

    if (selectedQuizId === 'custom-creator') {
      setSelectedQuizId(defaultQuizCatalog[0].id);
    }
  };

  const handleDownloadPdf = () => {
    if (!result) {
      return;
    }

    const reportLines = [
      'Quizify Tech Quiz Report',
      `Candidate: ${user?.name || 'Authenticated user'}`,
      `Email: ${user?.email || 'No public email shared'}`,
      `Quiz type: ${activeQuiz.title}`,
      `Completed at: ${new Date().toLocaleString()}`,
      `Score: ${result.correctCount}/${result.totalQuestions}`,
      `Percentage: ${result.percentage}%`,
      `Summary: ${result.summary}`,
      `Time spent: ${formatTime(result.timeSpent)}`,
      ' ',
      'Question review',
      ...result.questionResults.flatMap((question, index) => [
        `Q${index + 1}: ${question.question}`,
        `Selected answer: ${question.selectedAnswer || 'Not answered'}`,
        `Correct answer: ${question.answer}`,
        `Result: ${question.isCorrect ? 'Correct' : 'Incorrect'}`,
        `Note: ${question.description}`,
        ' ',
      ]),
    ];

    downloadQuizReportPdf({
      fileName: `${activeQuiz.title.toLowerCase().replace(/\s+/g, '-')}-report.pdf`,
      lines: reportLines,
    });
  };

  const ActiveQuizIcon = iconMap[activeQuiz.icon] || RocketLaunchIcon;

  return (
    <section className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 pb-8 pt-8 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-slate-950/70 p-6 shadow-[0_40px_140px_rgba(8,15,31,0.55)] sm:p-8">
        <div className="floating-orb absolute -left-12 top-10 h-32 w-32 rounded-full bg-cyan-400/25 blur-3xl" />
        <div className="floating-orb absolute right-6 top-8 h-36 w-36 rounded-full bg-orange-400/25 blur-3xl" />

        <div className="relative grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="reveal-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-cyan-300/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-cyan-100">
              <SparklesIcon className="h-4 w-4" />
              Secure quiz arena
            </span>
            <h1 className="mt-6 text-3xl font-semibold leading-tight text-white sm:text-4xl lg:text-5xl">
              Pick a quiz type, answer in a sharper interface, and export your score report.
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
              You are signed in as {user?.name || 'your account'}, so the quiz is now unlocked.
              Choose a tech track or build your own custom quiz right here.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Timer</p>
                <p className="mt-2 flex items-center gap-2 text-lg font-semibold text-white">
                  <ClockIcon className="h-5 w-5 text-cyan-300" />
                  {formatTime(timeLeft)}
                </p>
                <p className="mt-2 text-xs uppercase tracking-[0.2em] text-slate-400">
                  {isQuizStarted ? 'Running' : 'Waiting to start'}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Answered</p>
                <p className="mt-2 text-lg font-semibold text-white">
                  {answeredCount}/{activeQuiz.questions.length}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Quiz type</p>
                <p className="mt-2 text-lg font-semibold text-white">{activeQuiz.title}</p>
              </div>
            </div>
          </div>

          <div className="reveal-up glass-panel rounded-[2rem] border border-white/60 p-6 shadow-[0_25px_100px_rgba(15,23,42,0.18)]">
            <div className={`inline-flex rounded-2xl bg-gradient-to-br p-3 text-white shadow-lg ${activeQuiz.gradient}`}>
              <ActiveQuizIcon className="h-8 w-8" />
            </div>
            <h2 className="mt-5 font-heading text-2xl font-semibold text-slate-900">{activeQuiz.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{activeQuiz.description}</p>
            <div className="mt-5 rounded-2xl bg-slate-950 p-4 text-white">
              <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Focus</p>
              <p className="mt-2 text-lg font-semibold">{activeQuiz.focus}</p>
              <p className="mt-2 text-sm text-slate-300">{activeQuiz.strapline}</p>
            </div>
            <button
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition duration-300 hover:-translate-y-0.5 hover:bg-slate-100"
              onClick={() => setIsCreatorOpen((currentState) => !currentState)}
            >
              <PencilSquareIcon className="h-5 w-5" />
              {isCreatorOpen ? 'Close creator' : 'Create your own quiz'}
            </button>
            {!showResult && (
              <button
                className="mt-3 inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition duration-300 hover:-translate-y-0.5 hover:bg-slate-800"
                onClick={handleStartQuiz}
              >
                <RocketLaunchIcon className="h-4 w-4" />
                {isQuizStarted ? 'Restart and start again' : 'Start quiz'}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {availableQuizzes.map((quiz) => {
          const QuizIcon = iconMap[quiz.icon] || RocketLaunchIcon;
          const isSelected = quiz.id === selectedQuizId;

          return (
            <button
              key={quiz.id}
              className={`group reveal-up rounded-[1.75rem] border p-5 text-left transition duration-300 hover:-translate-y-1 hover:shadow-[0_25px_100px_rgba(15,23,42,0.18)] ${
                isSelected
                  ? 'glass-panel border-white/70 shadow-[0_25px_100px_rgba(15,23,42,0.18)]'
                  : 'border-white/10 bg-white/5 text-white'
              }`}
              onClick={() => setSelectedQuizId(quiz.id)}
            >
              <div className={`inline-flex rounded-2xl bg-gradient-to-br p-3 text-white shadow-lg ${quiz.gradient}`}>
                <QuizIcon className="h-6 w-6" />
              </div>
              <div className="mt-4 flex items-start justify-between gap-4">
                <div>
                  <h3 className={`font-heading text-xl font-semibold ${isSelected ? 'text-slate-900' : 'text-white'}`}>
                    {quiz.title}
                  </h3>
                  <p className={`mt-2 text-sm leading-6 ${isSelected ? 'text-slate-600' : 'text-slate-300'}`}>
                    {quiz.description}
                  </p>
                </div>
                {isSelected && <CheckCircleIcon className="h-6 w-6 shrink-0 text-emerald-500" />}
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] ${
                    isSelected
                      ? 'bg-slate-950 text-white'
                      : 'border border-white/15 bg-white/5 text-slate-200'
                  }`}
                >
                  {quiz.focus}
                </span>
                <span className={`text-xs ${isSelected ? 'text-slate-500' : 'text-slate-400'}`}>
                  {quiz.questions.length} questions
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {isCreatorOpen && (
        <div className="glass-panel reveal-up rounded-[2rem] border border-white/60 p-5 shadow-[0_25px_100px_rgba(15,23,42,0.18)] sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-heading text-2xl font-semibold text-slate-900">Create a custom tech quiz</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                Add your own title, questions, and answers. Once saved, your custom quiz becomes another selectable quiz type.
              </p>
            </div>
            {customQuiz && (
              <button
                className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 transition duration-300 hover:bg-rose-100"
                onClick={handleClearCustomQuiz}
              >
                <TrashIcon className="h-4 w-4" />
                Remove saved custom quiz
              </button>
            )}
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="quiz-title">
                  Custom quiz title
                </label>
                <input
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-cyan-400"
                  id="quiz-title"
                  onChange={(event) =>
                    setCustomQuizDraft((currentQuiz) => ({
                      ...currentQuiz,
                      title: event.target.value,
                    }))
                  }
                  placeholder="Example: Full Stack Sprint"
                  type="text"
                  value={customQuizDraft.title}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="quiz-description">
                  Description
                </label>
                <textarea
                  className="min-h-[120px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-cyan-400"
                  id="quiz-description"
                  onChange={(event) =>
                    setCustomQuizDraft((currentQuiz) => ({
                      ...currentQuiz,
                      description: event.target.value,
                    }))
                  }
                  placeholder="Tell users what this custom quiz is about."
                  value={customQuizDraft.description}
                />
              </div>

              <div className="rounded-[1.75rem] bg-slate-950 p-5 text-white">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Question bank</p>
                    <p className="mt-2 text-2xl font-semibold">{customQuizDraft.questions.length}</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 px-4 py-3 text-sm text-slate-200">
                    Saved in this browser
                  </div>
                </div>
                <button
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition duration-300 hover:-translate-y-0.5 hover:bg-cyan-100"
                  onClick={handleSaveCustomQuiz}
                >
                  <ArrowDownTrayIcon className="h-4 w-4" />
                  Save custom quiz
                </button>
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50 p-5">
              <h3 className="font-heading text-xl font-semibold text-slate-900">Add a question</h3>
              <div className="mt-4 space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="draft-question">
                    Question
                  </label>
                  <textarea
                    className="min-h-[110px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-cyan-400"
                    id="draft-question"
                    onChange={(event) =>
                      setDraftQuestion((currentQuestion) => ({
                        ...currentQuestion,
                        question: event.target.value,
                      }))
                    }
                    placeholder="Write your question here..."
                    value={draftQuestion.question}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {draftQuestion.options.map((option, index) => (
                    <div key={`draft-option-${index + 1}`}>
                      <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor={`option-${index + 1}`}>
                        Option {index + 1}
                      </label>
                      <input
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-cyan-400"
                        id={`option-${index + 1}`}
                        onChange={(event) => handleDraftOptionChange(index, event.target.value)}
                        placeholder={`Option ${index + 1}`}
                        type="text"
                        value={option}
                      />
                    </div>
                  ))}
                </div>

                <div className="grid gap-4 sm:grid-cols-[0.8fr_1.2fr]">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="correct-answer">
                      Correct answer
                    </label>
                    <select
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-cyan-400"
                      id="correct-answer"
                      onChange={(event) =>
                        setDraftQuestion((currentQuestion) => ({
                          ...currentQuestion,
                          correctOptionIndex: Number(event.target.value),
                        }))
                      }
                      value={draftQuestion.correctOptionIndex}
                    >
                      {draftQuestion.options.map((_, index) => (
                        <option key={`correct-option-${index + 1}`} value={index}>
                          Option {index + 1}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="question-note">
                      Explanation
                    </label>
                    <input
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-cyan-400"
                      id="question-note"
                      onChange={(event) =>
                        setDraftQuestion((currentQuestion) => ({
                          ...currentQuestion,
                          description: event.target.value,
                        }))
                      }
                      placeholder="Add a short explanation for the report."
                      type="text"
                      value={draftQuestion.description}
                    />
                  </div>
                </div>

                {creatorError && (
                  <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    {creatorError}
                  </p>
                )}

                {creatorNotice && (
                  <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                    {creatorNotice}
                  </p>
                )}

                <button
                  className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition duration-300 hover:-translate-y-0.5 hover:bg-slate-800"
                  onClick={handleAddDraftQuestion}
                >
                  <PlusIcon className="h-4 w-4" />
                  Add question to custom quiz
                </button>
              </div>
            </div>
          </div>

          {customQuizDraft.questions.length > 0 && (
            <div className="mt-6">
              <h3 className="font-heading text-xl font-semibold text-slate-900">Current custom questions</h3>
              <div className="mt-4 grid gap-4">
                {customQuizDraft.questions.map((question, index) => (
                  <div
                    key={`${question.question}-${index + 1}`}
                    className="rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Question {index + 1}</p>
                        <p className="mt-2 text-base font-semibold text-slate-900">{question.question}</p>
                        <p className="mt-2 text-sm text-slate-600">Answer: {question.answer}</p>
                      </div>
                      <button
                        className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition duration-300 hover:bg-rose-100"
                        onClick={() => handleRemoveDraftQuestion(index)}
                      >
                        <TrashIcon className="h-4 w-4" />
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="glass-panel reveal-up rounded-[2rem] border border-white/60 p-5 shadow-[0_25px_100px_rgba(15,23,42,0.18)] sm:p-6">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-600">
                Question {activeQuestionIndex + 1} of {activeQuiz.questions.length}
              </p>
              <h2 className="mt-2 font-heading text-2xl font-semibold leading-tight text-slate-900">
                {activeQuestion.question}
              </h2>
            </div>
            <div className="rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white">
              {progressPercent}% through this quiz
            </div>
          </div>

          {!isQuizStarted && !showResult ? (
            <div className="mt-6 rounded-[1.75rem] border border-dashed border-slate-300 bg-slate-50 p-6 text-center sm:p-8">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-950 text-white">
                <RocketLaunchIcon className="h-8 w-8" />
              </div>
              <h3 className="mt-5 font-heading text-2xl font-semibold text-slate-900">Start when you are ready</h3>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-600">
                The timer is paused right now. Press start to begin this quiz and unlock the questions.
              </p>
              <button
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition duration-300 hover:-translate-y-0.5 hover:bg-slate-800"
                onClick={handleStartQuiz}
              >
                <RocketLaunchIcon className="h-4 w-4" />
                Start quiz now
              </button>
            </div>
          ) : (
            <div className="mt-6 grid gap-4">
              {activeQuestion.options.map((option, index) => {
                const isSelected = answers[activeQuestion.id] === option;

                return (
                  <button
                    key={`${option}-${index + 1}`}
                    className={`group rounded-[1.5rem] border p-4 text-left transition duration-300 hover:-translate-y-0.5 ${
                      isSelected
                        ? 'border-cyan-300 bg-gradient-to-r from-cyan-50 to-blue-50 shadow-[0_18px_60px_rgba(14,165,233,0.18)]'
                        : 'border-slate-200 bg-white hover:border-cyan-200 hover:bg-cyan-50/40'
                    }`}
                    onClick={() => handleAnswerSelect(option)}
                  >
                    <div className="flex items-start gap-4">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-2xl text-sm font-semibold ${
                          isSelected ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Option {index + 1}</p>
                        <p className="mt-2 text-base font-medium text-slate-900">{option}</p>
                      </div>
                      {isSelected && <CheckCircleIcon className="h-6 w-6 text-emerald-500" />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-3">
              <button
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition duration-300 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!isQuizStarted || activeQuestionIndex === 0}
                onClick={() => setActiveQuestionIndex((currentIndex) => currentIndex - 1)}
              >
                <ChevronLeftIcon className="h-4 w-4" />
                Previous
              </button>
              <button
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition duration-300 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!isQuizStarted || activeQuestionIndex === activeQuiz.questions.length - 1}
                onClick={() => setActiveQuestionIndex((currentIndex) => currentIndex + 1)}
              >
                Next
                <ChevronRightIcon className="h-4 w-4" />
              </button>
            </div>

            <button
              className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition duration-300 ${
                isQuizStarted
                  ? 'bg-slate-950 text-white hover:-translate-y-0.5 hover:bg-slate-800'
                  : 'cursor-not-allowed bg-slate-200 text-slate-500'
              }`}
              disabled={!isQuizStarted}
              onClick={handleSubmit}
            >
              <RocketLaunchIcon className="h-4 w-4" />
              Submit quiz
            </button>
          </div>
        </div>

        <div className="space-y-6">
          <div className="dark-panel reveal-up rounded-[2rem] border border-white/10 p-5 text-white shadow-[0_25px_100px_rgba(8,15,31,0.45)] sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Live status</p>
                <h3 className="mt-2 font-heading text-2xl font-semibold">Keep the rhythm</h3>
              </div>
              <div className="rounded-2xl bg-white/10 px-4 py-3 text-right">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Time left</p>
                <p className="mt-1 text-xl font-semibold text-cyan-200">
                  {isQuizStarted ? formatTime(timeLeft) : 'Paused'}
                </p>
              </div>
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between text-sm text-slate-300">
                <span>Answer completion</span>
                <span>{answerProgress}%</span>
              </div>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all duration-500"
                  style={{ width: `${answerProgress}%` }}
                />
              </div>
            </div>

            <div className="mt-6 grid grid-cols-5 gap-3 sm:grid-cols-6">
              {activeQuiz.questions.map((question, index) => {
                const isActive = index === activeQuestionIndex;
                const isAnswered = Boolean(answers[question.id]);

                return (
                  <button
                    key={`navigator-${question.id}`}
                    className={`flex h-11 items-center justify-center rounded-2xl text-sm font-semibold transition duration-300 ${
                      isActive
                        ? 'bg-white text-slate-950'
                        : isAnswered
                          ? 'bg-cyan-400/20 text-cyan-100'
                          : 'bg-white/8 text-slate-300'
                    }`}
                    disabled={!isQuizStarted}
                    onClick={() => setActiveQuestionIndex(index)}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {pendingSubmission ? (
            <LoadingState />
          ) : showResult && result ? (
            <div className="glass-panel reveal-up rounded-[2rem] border border-white/60 p-5 shadow-[0_25px_100px_rgba(15,23,42,0.18)] sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-600">Result summary</p>
              <h3 className="mt-2 font-heading text-3xl font-semibold text-slate-900">
                {result.correctCount}/{result.totalQuestions}
              </h3>
              <p className="mt-2 text-sm text-slate-600">{result.summary}</p>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-slate-950 p-4 text-white">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Percentage</p>
                  <p className="mt-2 text-2xl font-semibold">{result.percentage}%</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Time spent</p>
                  <p className="mt-2 text-2xl font-semibold text-slate-900">{formatTime(result.timeSpent)}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Status</p>
                  <p className={`mt-2 text-xl font-semibold ${result.percentage >= PASS_MARK ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {result.percentage >= PASS_MARK ? 'Passed' : 'Needs retry'}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-3">
                <button
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition duration-300 hover:-translate-y-0.5 hover:bg-slate-800"
                  onClick={handleDownloadPdf}
                >
                  <ArrowDownTrayIcon className="h-4 w-4" />
                  Download PDF report
                </button>
                <button
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition duration-300 hover:bg-slate-100"
                  onClick={handleRestart}
                >
                  <ArrowPathIcon className="h-4 w-4" />
                  Restart this quiz
                </button>
              </div>
            </div>
          ) : (
            <div className="glass-panel reveal-up rounded-[2rem] border border-white/60 p-5 shadow-[0_25px_100px_rgba(15,23,42,0.18)] sm:p-6">
              <p className="text-xs uppercase tracking-[0.25em] text-cyan-600">Result panel</p>
              <h3 className="mt-2 font-heading text-2xl font-semibold text-slate-900">
                {isQuizStarted ? 'Submit when you are ready' : 'Press start to begin'}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {isQuizStarted
                  ? 'You can submit at any time. Unanswered questions will simply count as not answered in the final report.'
                  : 'Your timer is paused and the questions are locked until you press the start button.'}
              </p>
            </div>
          )}
        </div>
      </div>

      {showResult && result && (
        <div className="glass-panel reveal-up rounded-[2rem] border border-white/60 p-5 shadow-[0_25px_100px_rgba(15,23,42,0.18)] sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-cyan-600">Answer review</p>
              <h2 className="mt-2 font-heading text-2xl font-semibold text-slate-900">See how each answer landed</h2>
            </div>
            <p className="text-sm text-slate-500">
              {result.questionResults.filter((question) => question.isCorrect).length} correct answers out of {result.totalQuestions}
            </p>
          </div>

          <div className="mt-6 grid gap-4">
            {result.questionResults.map((question, index) => (
              <div
                key={`review-${question.id}`}
                className={`rounded-[1.5rem] border p-4 ${
                  question.isCorrect
                    ? 'border-emerald-200 bg-emerald-50'
                    : 'border-rose-200 bg-rose-50'
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Question {index + 1}</p>
                    <h3 className="mt-2 text-lg font-semibold text-slate-900">{question.question}</h3>
                  </div>
                  <div className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700">
                    {question.isCorrect ? (
                      <CheckCircleIcon className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <XCircleIcon className="h-5 w-5 text-rose-500" />
                    )}
                    {question.isCorrect ? 'Correct' : 'Incorrect'}
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-white p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Your answer</p>
                    <p className="mt-2 text-sm font-medium text-slate-900">
                      {question.selectedAnswer || 'Not answered'}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Correct answer</p>
                    <p className="mt-2 text-sm font-medium text-slate-900">{question.answer}</p>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-6 text-slate-600">{question.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export default Quizz;
