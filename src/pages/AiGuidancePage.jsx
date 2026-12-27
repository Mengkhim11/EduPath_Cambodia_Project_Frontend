import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bot,
  Building2,
  Check,
  Compass,
  GraduationCap,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BadgeTeal, BadgeInfo } from '../components/Badge';
import { aiService } from '../services/aiService';
import { userService } from '../services/userService';
import { AiReply } from '../components/AiReply';
import { useCatalog } from '../hooks/useCatalog';
import { universityService } from '../services/universityService';
import { findRecommendedSchool, getMajorAssessmentLanguage } from '../services/aiGuidance.js';

const loadDirectory = () => universityService.getDirectory();

const KEYWORD_CHIPS = {
  en: [
    { label: 'Computer Science & AI', prompt: 'Tell me about Computer Science & AI majors and the best universities for it in Cambodia.' },
    { label: 'RUPP vs ITC vs CADT', prompt: 'Compare RUPP, ITC, and CADT for tech and engineering students in Cambodia.' },
    { label: 'Business & FinTech', prompt: 'What are the best universities and career paths for Business, Finance, and FinTech in Cambodia?' },
    { label: 'Scholarships for BacII', prompt: 'What scholarships are available in Cambodia for BacII graduates (like Techo Digital Talent or MoEYS)?' },
    { label: 'Engineering Majors', prompt: 'Explain Civil, Electrical, and Mechanical Engineering options in Cambodia and job prospects.' },
    { label: 'Medicine & Health', prompt: 'How do I apply for Medicine or Pharmacy in Cambodia and which universities offer them?' },
  ],
  km: [
    { label: 'ជំនាញវិទ្យាសាស្ត្រកុំព្យូទ័រ & AI', prompt: 'តើសាកលវិទ្យាល័យណាខ្លះនៅកម្ពុជាល្អបំផុតសម្រាប់ជំនាញវិទ្យាសាស្ត្រកុំព្យូទ័រ និង AI?' },
    { label: 'ប្រៀបធៀប RUPP, ITC និង CADT', prompt: 'សូមប្រៀបធៀបសាកលវិទ្យាល័យ RUPP, ITC និង CADT សម្រាប់និស្សិតបច្ចេកវិទ្យា។' },
    { label: 'អាហារូបករណ៍បាក់ឌុប', prompt: 'តើមានអាហារូបករណ៍អ្វីខ្លះសម្រាប់សិស្សទើបប្រឡងបាក់ឌុបនៅកម្ពុជា?' },
    { label: 'ជំនាញធុរកិច្ច និងហិរញ្ញវត្ថុ', prompt: 'តើជំនាញធុរកិច្ច ហិរញ្ញវត្ថុ និង FinTech គួររៀននៅសាលាណា?' },
  ],
};

function normalizeAssessmentQuestions(payload, lang) {
  const sections = Array.isArray(payload) ? payload : payload?.sections || [];
  const flat = sections.flatMap((sec) =>
    (sec.questions || []).map((q) => ({
      id: q.id,
      questionNumber: q.questionNumber,
      sectionTitle:
        typeof sec.title === 'string'
          ? sec.title
          : sec.title?.[lang] || sec.title?.en || '',
      title:
        typeof q.title === 'string' ? q.title : q.title?.[lang] || q.title?.en || '',
      allowCustom: q.allowCustom ?? true,
      customPlaceholder:
        typeof q.customPlaceholder === 'string'
          ? q.customPlaceholder
          : q.customPlaceholder?.[lang] ||
            q.customPlaceholder?.en ||
            'Or write your own answer / extra details...',
      options: (q.options || []).map((opt) => ({
        id: opt.id,
        text:
          typeof opt.text === 'string'
            ? opt.text
            : opt.text?.[lang] || opt.text?.en || '',
      })),
    }))
  );
  return flat;
}

function buildRecommendationChatSummary(data) {
  if (!data) return '';
  const majors = (data.topRecommendedMajors || [])
    .map((m) => {
      const unis = (m.recommendedCambodianUniversities || [])
        .map((u) => u.name)
        .join(', ');
      return `${m.majorName} (${m.matchPercentage || 90}% match${unis ? ` at ${unis}` : ''})`;
    })
    .join('; ');
  return `Diagnostic Summary: ${data.studentSummary || ''}\nRecommended Majors & Universities: ${majors}`;
}

export function AiGuidancePage() {
  const {
    currentUser,
    requireAuth,
    showToast,
    navigateTo,
    setSearchQuery,
    aiLaunchRequest,
    clearAiLaunchRequest,
    aiLang: lang,
    setAiLang: setLang,
    aiMessages: messages,
    setAiMessages: setMessages,
    aiGuidedState: guidedState,
    setAiGuidedState: setGuidedState,
    aiChatLoading: chatLoading,
    setAiChatLoading: setChatLoading,
    resetAiChat,
    aiDraft: inputText,
    setAiDraft: setInputText,
    aiImportLoading,
    aiImportError,
    retryAiImport,
  } = useApp();

  const [aiHealth, setAiHealth] = useState({ status: 'checking', chatModel: '' });
  const [studentProfile, setStudentProfile] = useState(null);
  const [guestRemaining, setGuestRemaining] = useState(null);
  const { items: universityDirectory } = useCatalog(loadDirectory, messages.some(message => message.type === 'recommendation'));
  const guestExhausted = !currentUser && guestRemaining === 0;

  useEffect(() => {
    if (currentUser) return;
    let active = true;
    aiService.guestStatus().then(({ remaining }) => {
      if (active) setGuestRemaining(previous => previous ?? remaining);
    }).catch(() => {});
    return () => { active = false; };
  }, [currentUser]);

  const chatScrollRef = useRef(null);
  const inputRef = useRef(null);
  // Tracks whether the user is reading near the bottom of the thread.
  const stickToBottomRef = useRef(true);
  const didInitialScrollRef = useRef(false);

  useEffect(() => {
    const el = chatScrollRef.current;
    if (!el) return;

    const lastMessage = messages[messages.length - 1];
    const isOwnMessage = lastMessage?.role === 'user';

    // Never auto-scroll while the user is reading older messages, unless they
    // just sent a message themselves.
    if (!stickToBottomRef.current && !isOwnMessage) return;

    // Scroll ONLY the chat thread. Using scrollIntoView() here would also scroll
    // the page, which made the whole screen jump on every message.
    if (!didInitialScrollRef.current) {
      el.scrollTop = el.scrollHeight;
      didInitialScrollRef.current = true;
    } else {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
    stickToBottomRef.current = true;
  }, [messages, chatLoading, guidedState.active, guidedState.currentIndex, guidedState.analyzing]);

  const handleChatScroll = () => {
    const el = chatScrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    stickToBottomRef.current = distanceFromBottom < 96;
  };

  // Check AI service health & load student profile if logged in as student
  useEffect(() => {
    let active = true;
    setStudentProfile(null);
    aiService
      .health()
      .then((res) => {
        if (!active) return;
        const d = res?.data || res;
        setAiHealth({
          status: d?.status || 'online',
          chatModel: d?.chatModel || 'gemini-3.5-flash-lite',
        });
      })
      .catch(() => {
        if (!active) return;
        setAiHealth({ status: 'offline', chatModel: '' });
      });

    if (currentUser?.role === 'student') {
      userService
        .getStudentProfile()
        .then((res) => {
          if (active && res?.profile) {
            setStudentProfile(res.profile);
          }
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [currentUser]);

  const buildChatHistory = (msgList) =>
    msgList
      .filter((m) => (m.role === 'user' || m.role === 'model') && m.historyText !== false)
      .map((m) => ({
        role: m.role === 'model' ? 'model' : 'user',
        text: (m.historyText || m.text || '').trim().slice(0, 9500),
      }))
      .filter((m) => m.text.length > 0)
      .slice(-24);

  const sendChatMessage = async (rawText) => {
    const text = String(rawText || '').trim();
    if (!text || chatLoading || guidedState.active || aiImportLoading) return;
    const assessmentLanguage = getMajorAssessmentLanguage(text);
    if (assessmentLanguage) return startGuidedAdvisor(assessmentLanguage, text);

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      type: 'text',
      text,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInputText('');
    setChatLoading(true);

    try {
      const history = buildChatHistory(messages);
      const res = await aiService.chat({
        message: text,
        history,
        language: lang,
        ...(currentUser?.role === 'student' && studentProfile ? { studentProfile } : {}),
      });
      if (Number.isInteger(res.remaining)) setGuestRemaining(res.remaining);
      const data = res?.data || res;
      const reply =
        data?.reply ||
        data?.content ||
        data?.message ||
        data?.text ||
        'I received your question, please ask again if you need more details.';

      setMessages((prev) => [
        ...prev,
        {
          id: `model-${Date.now()}`,
          role: 'model',
          type: 'text',
          text: reply,
          modelUsed: data?.modelUsed,
        },
      ]);
      setAiHealth((prev) => ({
        ...prev,
        status: 'online',
        chatModel: data?.modelUsed || prev.chatModel,
      }));
    } catch (err) {
      if (err.data?.code === 'AI_GUEST_LIMIT') {
        setGuestRemaining(0);
        setMessages(previous => previous.filter(message => message.id !== userMsg.id));
        setInputText(text);
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'model',
          type: 'error',
          historyText: false,
          text:
            err?.message ||
            'Unable to connect to the AI service. Please make sure the backend and AI service are running.',
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const startGuidedAdvisor = async (selectedLang = lang, prompt) => {
    if (guidedState.active || chatLoading || aiImportLoading) return;
    setLang(selectedLang);
    setInputText('');

    const introUserMsg = {
      id: `user-guide-${Date.now()}`,
      role: 'user',
      type: 'text',
      text:
        prompt || (selectedLang === 'km'
          ? 'ជួយណែនាំជំនាញ និងសាកលវិទ្យាល័យដែលស័ក្តិសមនឹងខ្ញុំ'
          : 'Help me find the best major and university for me!'),
    };
    setMessages((prev) => [...prev, introUserMsg]);

    setGuidedState({
      active: true,
      loadingQuestions: true,
      questions: [],
      currentIndex: 0,
      answers: [],
      selectedOption: null,
      customText: '',
      analyzing: false,
    });

    let loadedQuestions = [];
    try {
      const res = await aiService.getMajorAssessmentQuestions(selectedLang);
      loadedQuestions = normalizeAssessmentQuestions(res?.data, selectedLang);
    } catch {
      // Handle unavailable and empty assessments together below.
    }
    if (loadedQuestions.length !== 9) {
      setGuidedState((prev) => ({ ...prev, active: false, loadingQuestions: false }));
      showToast('Assessment questions are unavailable. Please try again later.');
      return;
    }

    const firstQ = loadedQuestions[0];
    setGuidedState({
      active: true,
      loadingQuestions: false,
      questions: loadedQuestions,
      currentIndex: 0,
      answers: [],
      selectedOption: null,
      customText: '',
      analyzing: false,
    });

    setMessages((prev) => [
      ...prev,
      {
        id: `q-${firstQ.id}-${Date.now()}`,
        role: 'model',
        type: 'guided-question',
        question: firstQ,
        questionIndex: 0,
        totalQuestions: loadedQuestions.length,
        text: `${firstQ.sectionTitle ? `**${firstQ.sectionTitle}**\n` : ''}${selectedLang === 'km' ? 'សំណួរ' : 'Question'} 1 / ${loadedQuestions.length}: ${firstQ.title}`,
      },
    ]);
  };

  // Handle prompt/quiz launch requests coming from BannerAiGuidance
  useEffect(() => {
    if (!aiLaunchRequest || aiImportLoading) return;
    const req = aiLaunchRequest;
    clearAiLaunchRequest();
    if (req.startAssessment) {
      startGuidedAdvisor(lang);
    } else if (req.prompt) {
      sendChatMessage(req.prompt);
    }
  }, [aiLaunchRequest, aiImportLoading]);

  const submitGuidedAnswer = async ({ externalCustomText = '' } = {}) => {
    if (aiImportLoading || guidedState.analyzing) return;
    const { questions, currentIndex, answers, selectedOption, customText } = guidedState;
    const currentQ = questions[currentIndex];
    const combinedCustom = (externalCustomText || customText || '').trim();
    if (currentQ && !selectedOption && !combinedCustom) return;

    let updatedAnswers = [...answers];

    if (currentQ && (selectedOption || combinedCustom)) {
      const answerEntry = {
        questionId: currentQ.id,
        ...(selectedOption
          ? {
              selectedOptionId: selectedOption.id,
              selectedOptionText: selectedOption.text,
            }
          : {}),
        ...(combinedCustom ? { customText: combinedCustom } : {}),
      };

      updatedAnswers = [...answers, answerEntry];

      const displayParts = [];
      if (selectedOption) displayParts.push(selectedOption.text);
      if (combinedCustom) displayParts.push(`Note: ${combinedCustom}`);

      setMessages((prev) => [
        ...prev,
        {
          id: `ans-${currentQ.id}-${Date.now()}`,
          role: 'user',
          type: 'text',
          text: displayParts.join('\n'),
        },
      ]);
    }

    const hasMore = currentIndex + 1 < questions.length;
    if (hasMore) {
      const nextIndex = currentIndex + 1;
      const nextQ = questions[nextIndex];
      setGuidedState((prev) => ({
        ...prev,
        answers: updatedAnswers,
        currentIndex: nextIndex,
        selectedOption: null,
        customText: '',
      }));
      setInputText('');

      setMessages((prev) => [
        ...prev,
        {
          id: `q-${nextQ.id}-${Date.now()}`,
          role: 'model',
          type: 'guided-question',
          question: nextQ,
          questionIndex: nextIndex,
          totalQuestions: questions.length,
          text: `${nextQ.sectionTitle ? `**${nextQ.sectionTitle}**\n` : ''}${lang === 'km' ? 'សំណួរ' : 'Question'} ${nextIndex + 1} / ${questions.length}: ${nextQ.title}`,
        },
      ]);
      return;
    }

    // Finish and analyze via backend AI
    if (updatedAnswers.length === 0) return;

    setGuidedState((prev) => ({
      ...prev,
      answers: updatedAnswers,
      analyzing: true,
      selectedOption: null,
      customText: '',
    }));
    setInputText('');

    let retryAnalysis = false;
    try {
      const res = await aiService.analyzeMajorAssessment({
        language: lang,
        answers: updatedAnswers,
      });
      if (Number.isInteger(res.remaining)) setGuestRemaining(res.remaining);
      const analysis = res?.data;

      setMessages((prev) => [
        ...prev,
        {
          id: `rec-${Date.now()}`,
          role: 'model',
          type: 'recommendation',
          data: analysis,
          text: analysis?.studentSummary || 'Here are your recommended majors and universities:',
          historyText: buildRecommendationChatSummary(analysis),
        },
      ]);
    } catch (err) {
      retryAnalysis = true;
      if (err.data?.code === 'AI_GUEST_LIMIT') setGuestRemaining(0);
      else setMessages(previous => [...previous, {
        id: `err-rec-${Date.now()}`, role: 'model', type: 'error', historyText: false,
        text: err.message || 'Could not analyze your answers. Please try again.',
      }]);
    } finally {
      if (retryAnalysis) {
        setGuidedState(previous => ({ ...previous, currentIndex: questions.length, pendingAnalysis: true, analyzing: false }));
      } else setGuidedState({
        active: false,
        loadingQuestions: false,
        questions: [],
        currentIndex: 0,
        answers: [],
        selectedOption: null,
        customText: '',
        analyzing: false,
      });
    }
  };

  const handleMainInputSubmit = (e) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed) return;
    if (guidedState.pendingAnalysis) return;

    if (guidedState.active && !guidedState.analyzing && !guidedState.loadingQuestions) {
      submitGuidedAnswer({ externalCustomText: trimmed });
      return;
    }

    sendChatMessage(trimmed);
  };

  const handleResetChat = () => {
    resetAiChat(lang);
    setInputText('');
  };

  const handleExploreSchool = ({ university, searchName }) => {
    if (university) {
      navigateTo('university-detail', university.id);
      return;
    }
    setSearchQuery(searchName);
    navigateTo('universities');
  };

  const currentGuidedQuestion = useMemo(
    () =>
      guidedState.active
        ? guidedState.questions[guidedState.currentIndex] || null
        : null,
    [guidedState.active, guidedState.questions, guidedState.currentIndex]
  );

  const keywords = KEYWORD_CHIPS[lang] || KEYWORD_CHIPS.en;

  return (
    <div className="flex flex-col w-full min-h-[85vh] bg-[#f8fbfe]">
      {/* Top Banner */}
      <section className="bg-gradient-to-r from-[#071b38] via-[#0e2d5c] to-[#006cf9] text-white py-7 px-6 sm:px-12 border-b border-[#1b4369]">
        <div className="max-w-[1060px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[12px] font-bold tracking-wider uppercase text-[#7ce8ff]">
                <Sparkles className="size-3.5" />
                Gemini AI Educational Counselor
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                  aiHealth.status === 'online'
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                    : aiHealth.status === 'checking'
                      ? 'bg-white/10 text-white/80'
                      : 'bg-amber-500/20 text-amber-200 border border-amber-400/30'
                }`}
              >
                <span
                  className={`size-1.5 rounded-full ${
                    aiHealth.status === 'online'
                      ? 'bg-emerald-400'
                      : aiHealth.status === 'checking'
                        ? 'bg-slate-300'
                        : 'bg-amber-400'
                  }`}
                />
                {aiHealth.status === 'online'
                  ? `Connected${aiHealth.chatModel ? ` · ${aiHealth.chatModel}` : ''}`
                  : aiHealth.status === 'checking'
                    ? 'Connecting...'
                    : 'AI Service Offline'}
              </span>
            </div>
            <h1 className="text-[26px] sm:text-[34px] font-bold leading-tight">
              EduPath AI Chat &amp; Major Advisor
            </h1>
            <p className="text-white/80 text-[14px] max-w-[680px]">
              Chat naturally, click or type keywords, or answer guided questions (select an option or write your own answer) to get personalized major and university recommendations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex bg-white/10 rounded-12 p-1 border border-white/15">
              <button
                type="button"
                onClick={() => setLang('en')}
                disabled={guidedState.active}
                className={`px-3 py-1.5 rounded-10 text-[12px] font-semibold cursor-pointer transition-colors ${
                  lang === 'en' ? 'bg-white text-[#071b38]' : 'text-white/80 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('km')}
                disabled={guidedState.active}
                className={`px-3 py-1.5 rounded-10 text-[12px] font-semibold cursor-pointer transition-colors ${
                  lang === 'km' ? 'bg-white text-[#071b38]' : 'text-white/80 hover:text-white'
                }`}
              >
                ភាសាខ្មែរ
              </button>
            </div>

            <button
              type="button"
              onClick={() => startGuidedAdvisor(lang)}
              disabled={guidedState.active || chatLoading || aiImportLoading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-12 bg-[#00a3b3] hover:bg-[#008e9c] text-white text-[13px] font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              <Compass className="size-4" />
              {lang === 'km' ? 'ស្វែងរកជំនាញ & សាលា' : 'Find My Major & School'}
            </button>

            <button
              type="button"
              onClick={handleResetChat}
              disabled={aiImportLoading || chatLoading || guidedState.analyzing}
              title="New conversation"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-12 bg-white/10 hover:bg-white/20 text-white text-[13px] font-medium border border-white/15 cursor-pointer transition-colors"
            >
              <RotateCcw className="size-3.5" />
              Reset
            </button>
          </div>
        </div>
      </section>

      {/* Main Chat Container */}
      <div className="max-w-[1060px] mx-auto px-4 sm:px-8 py-6 w-full flex-1 flex flex-col">
        <div className="bg-white rounded-20 border border-[#e2ebf3] shadow-card flex flex-col flex-1 overflow-hidden min-h-[600px]">
          {/* Clickable Keyword Bar */}
          <div className="bg-[#f8fbfe] border-b border-[#e2ebf3] px-5 py-3.5 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-bold text-[#637b97] uppercase tracking-wider flex items-center gap-1.5">
                <MessageSquare className="size-3.5 text-[#006cf9]" />
                Quick Keywords (click to ask or type your own below)
              </span>
              {guidedState.active && (
                <button
                  type="button"
                  onClick={() =>
                    setGuidedState((prev) => ({
                      ...prev,
                      active: false,
                      selectedOption: null,
                      customText: '',
                    }))
                  }
                  className="text-[12px] font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Exit Guided Mode
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => startGuidedAdvisor(lang)}
                disabled={guidedState.active || chatLoading || aiImportLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#eaf7ff] border border-[#9cc5fb] text-[#006cf9] text-[12.5px] font-semibold hover:bg-[#dceeff] transition-colors cursor-pointer"
              >
                <Sparkles className="size-3.5" />
                {lang === 'km'
                  ? 'ចាប់ផ្តើមសំណួរណែនាំជំនាញ & សាលា'
                  : 'Guided Major & School Match'}
              </button>

              {keywords.map((kw) => (
                <button
                  key={kw.label}
                  type="button"
                  onClick={() => sendChatMessage(kw.prompt)}
                  disabled={chatLoading || guidedState.active || aiImportLoading}
                  className="px-3.5 py-1.5 rounded-full bg-white border border-[#e2ebf3] text-[#071b38] text-[12.5px] font-medium hover:border-[#006cf9] hover:text-[#006cf9] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {kw.label}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Thread */}
          <div
            ref={chatScrollRef}
            onScroll={handleChatScroll}
            className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 space-y-7 max-h-[620px]"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`mx-auto flex max-w-[800px] items-start gap-3 ${
                  msg.role === 'user' ? 'justify-end' : ''
                }`}
              >
                {msg.role !== 'user' && (
                  <div aria-hidden="true" className={`mt-1 grid size-8 shrink-0 place-items-center rounded-full ${
                    msg.type === 'error' ? 'bg-rose-100 text-rose-600' : 'bg-[#eaf7ff] text-[#006cf9]'
                  }`}>
                    {msg.type === 'error' ? <AlertCircle className="size-4" /> : <Bot className="size-4" />}
                  </div>
                )}

                {/* Bubble */}
                {msg.type === 'recommendation' && msg.data ? (
                  <div className="min-w-0 flex-1 space-y-5">
                    {/* Diagnostic Header Card */}
                    <div className="space-y-2">
                      <h3 className="text-lg font-bold text-[#071b38]">
                        {lang === 'km' ? 'លទ្ធផលការវាយតម្លៃរបស់អ្នក' : 'Your assessment results'}
                      </h3>
                      {msg.data.studentSummary && <AiReply content={msg.data.studentSummary} />}
                    </div>

                    {/* Top Recommended Majors & Schools */}
                    {Array.isArray(msg.data.topRecommendedMajors) && (
                      <div className="space-y-4">
                        <h4 className="text-[15px] font-bold text-[#071b38] flex items-center gap-2">
                          <GraduationCap className="size-4 text-[#006cf9]" />
                          {lang === 'km' ? 'ជំនាញ និងសាកលវិទ្យាល័យដែលបានណែនាំ' : 'Recommended majors and universities'}
                        </h4>

                        {msg.data.topRecommendedMajors.map((major, mIdx) => (
                          <div
                            key={mIdx}
                            className="bg-white rounded-16 border border-[#e2ebf3] p-5 shadow-xs space-y-4"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <BadgeTeal
                                    label={`${major.matchPercentage || 90}% Match`}
                                  />
                                  <span className="text-[12px] font-semibold text-[#637b97]">
                                    Option #{mIdx + 1}
                                  </span>
                                </div>
                                <h5 className="mt-1.5 text-[18px] font-bold text-[#071b38]">
                                  {major.majorName}
                                </h5>
                                {major.tagline && (
                                  <p className="text-[13.5px] text-[#006cf9] font-medium mt-0.5">
                                    {major.tagline}
                                  </p>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  sendChatMessage(
                                    `Tell me more about ${major.majorName} in Cambodia: curriculum, difficulty, and entry requirements.`
                                  )
                                }
                                className="px-3 py-1.5 rounded-10 bg-[#eaf7ff] text-[#006cf9] text-[12px] font-semibold hover:bg-blue-100 cursor-pointer transition-colors"
                              >
                                Ask AI about this major
                              </button>
                            </div>

                            {/* Alignment Reasons */}
                            {major.alignmentAnalysis && (
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[12.5px]">
                                {major.alignmentAnalysis.hobbiesFit && (
                                  <div className="bg-[#f8fbfe] rounded-12 p-3 border border-[#e2ebf3]">
                                    <span className="font-bold text-[#071b38] block mb-0.5">
                                      Interests Fit
                                    </span>
                                    <p className="text-[#637b97]">
                                      {major.alignmentAnalysis.hobbiesFit}
                                    </p>
                                  </div>
                                )}
                                {major.alignmentAnalysis.academicsFit && (
                                  <div className="bg-[#f8fbfe] rounded-12 p-3 border border-[#e2ebf3]">
                                    <span className="font-bold text-[#071b38] block mb-0.5">
                                      Academics Fit
                                    </span>
                                    <p className="text-[#637b97]">
                                      {major.alignmentAnalysis.academicsFit}
                                    </p>
                                  </div>
                                )}
                                {major.alignmentAnalysis.careerFit && (
                                  <div className="bg-[#f8fbfe] rounded-12 p-3 border border-[#e2ebf3]">
                                    <span className="font-bold text-[#071b38] block mb-0.5">
                                      Career Fit
                                    </span>
                                    <p className="text-[#637b97]">
                                      {major.alignmentAnalysis.careerFit}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Recommended Cambodian Universities */}
                            {Array.isArray(major.recommendedCambodianUniversities) &&
                              major.recommendedCambodianUniversities.length > 0 && (
                                <div className="space-y-2.5">
                                  <span className="text-[12px] font-bold text-[#637b97] uppercase tracking-wider flex items-center gap-1.5">
                                    <Building2 className="size-3.5 text-[#00a3b3]" />
                                    {lang === 'km' ? 'សាកលវិទ្យាល័យដែលបានណែនាំ' : 'Suggested schools'}
                                  </span>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {major.recommendedCambodianUniversities.map(
                                      (uni, uIdx) => {
                                        const school = findRecommendedSchool(uni.name, universityDirectory);
                                        return (
                                        <div
                                          key={uIdx}
                                          className="rounded-12 border border-[#e2ebf3] bg-[#f8fbfe] p-3.5 flex flex-col justify-between gap-2.5"
                                        >
                                          <div>
                                            {school.image && <img key={school.image} src={school.image} alt={uni.name}
                                              loading="lazy" className="mb-3 aspect-video w-full rounded-lg object-cover"
                                              onError={event => { event.currentTarget.hidden = true; }} />}
                                            <h6 className="text-[14px] font-bold text-[#071b38]">
                                              {uni.name}
                                            </h6>
                                            {uni.curriculumHighlight && (
                                              <p className="text-[12.5px] text-[#637b97] mt-1">
                                                {uni.curriculumHighlight}
                                              </p>
                                            )}
                                            {uni.scholarshipOpportunities && (
                                              <p className="text-[12px] text-[#00a3b3] font-medium mt-1">
                                                Scholarship: {uni.scholarshipOpportunities}
                                              </p>
                                            )}
                                          </div>
                                          <div className="flex flex-wrap gap-2 pt-1">
                                            <button
                                              type="button"
                                              onClick={() => handleExploreSchool(school)}
                                              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#006cf9] hover:underline cursor-pointer"
                                            >
                                              {lang === 'km' ? 'មើលសាកលវិទ្យាល័យ' : 'View school'}
                                              <ArrowRight className="size-3" />
                                            </button>
                                            <span className="text-slate-300">·</span>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                sendChatMessage(
                                                  `Tell me about studying ${major.majorName} at ${uni.name}: tuition, admission steps, and scholarships.`
                                                )
                                              }
                                              className="text-[12px] font-semibold text-[#071b38] hover:text-[#006cf9] cursor-pointer"
                                            >
                                              Ask AI
                                            </button>
                                          </div>
                                        </div>
                                        );
                                      }
                                    )}
                                  </div>
                                </div>
                              )}

                            {/* Career Roles & Preparation */}
                            {(major.careerOpportunities?.length > 0 ||
                              major.preparationAdvice) && (
                              <div className="pt-2 border-t border-slate-100 flex flex-col gap-2 text-[12.5px]">
                                {major.careerOpportunities?.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-semibold text-[#071b38]">
                                      Careers:
                                    </span>
                                    {major.careerOpportunities.map((role) => (
                                      <BadgeInfo key={role} label={role} />
                                    ))}
                                  </div>
                                )}
                                {major.preparationAdvice && (
                                  <p className="text-[#637b97]">
                                    <strong className="text-[#071b38]">Prep Tip:</strong>{' '}
                                    {major.preparationAdvice}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Alternative Majors, BacII Advice, Action Plan */}
                    {(msg.data.bacIIAdvice ||
                      msg.data.actionPlan?.length > 0 ||
                      msg.data.alternativeMajors?.length > 0) && (
                      <div className="bg-[#f8fbfe] rounded-16 border border-[#e2ebf3] p-4 space-y-3 text-[13px]">
                        {msg.data.alternativeMajors?.length > 0 && (
                          <div>
                            <strong className="text-[#071b38] block mb-1">
                              Alternative Options to Consider:
                            </strong>
                            <ul className="space-y-1 text-[#637b97]">
                              {msg.data.alternativeMajors.map((alt, idx) => (
                                <li key={idx}>
                                  • <strong className="text-[#071b38]">{alt.majorName}:</strong>{' '}
                                  {alt.whyConsider}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {msg.data.bacIIAdvice && (
                          <p className="text-[#637b97]">
                            <strong className="text-[#071b38]">BacII Advice:</strong>{' '}
                            {msg.data.bacIIAdvice}
                          </p>
                        )}
                        {msg.data.actionPlan?.length > 0 && (
                          <div>
                            <strong className="text-[#071b38] block mb-1">
                              Your Next Steps:
                            </strong>
                            <ol className="list-decimal list-inside space-y-1 text-[#637b97]">
                              {msg.data.actionPlan.map((step, idx) => (
                                <li key={idx}>{step}</li>
                              ))}
                            </ol>
                          </div>
                        )}
                      </div>
                    )}

                    <p className="text-[12.5px] text-[#637b97] italic">
                      Want help deciding between these majors or universities? Ask me a follow-up question right below!
                    </p>
                  </div>
                ) : (
                  <div
                    className={`min-w-0 ${
                      msg.role === 'user'
                        ? 'max-w-[85%] rounded-2xl bg-[#edf4fb] px-4 py-2.5 text-[#071b38]'
                        : msg.type === 'error'
                          ? 'flex-1 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-rose-700'
                          : 'flex-1 pt-1'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p className="text-[14px] leading-relaxed whitespace-pre-wrap break-words">
                        {msg.text}
                      </p>
                    ) : (
                      msg.type === 'error' ? <p role="alert" className="text-sm">{msg.text}</p> : <AiReply content={msg.text} />
                    )}
                  </div>
                )}
              </div>
            ))}

            {/* Guided Question Interactive Selector inside the Chat */}
            {guidedState.active &&
              !guidedState.loadingQuestions &&
              !guidedState.analyzing &&
              currentGuidedQuestion && (
                <div className="mx-auto max-w-[800px] bg-[#f8fbfe] rounded-16 border border-[#e2ebf3] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[12px] font-bold text-[#006cf9] uppercase tracking-wider">
                      {lang === 'km' ? 'ជ្រើសរើស ឬសរសេរចម្លើយរបស់អ្នក' : 'Choose an answer or write your own'}{' '}
                      ({guidedState.currentIndex + 1} / {guidedState.questions.length})
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {currentGuidedQuestion.options.map((opt) => {
                      const isSelected = guidedState.selectedOption?.id === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setGuidedState((prev) => ({
                              ...prev,
                              selectedOption: isSelected ? null : opt,
                            }))
                          }
                          className={`text-left px-3.5 py-2.5 rounded-12 border text-[13px] transition-all cursor-pointer flex items-start gap-2.5 ${
                            isSelected
                              ? 'border-[#006cf9] bg-[#eaf7ff] text-[#071b38] font-semibold shadow-2xs'
                              : 'border-[#e2ebf3] bg-white text-[#071b38] hover:border-[#9cc5fb]'
                          }`}
                        >
                          <span
                            className={`mt-0.5 size-4 rounded-full border flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'border-[#006cf9] bg-[#006cf9] text-white'
                                : 'border-slate-300'
                            }`}
                          >
                            {isSelected && <Check className="size-2.5" />}
                          </span>
                          <span>{opt.text}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Written Answer + Submit */}
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <input
                      type="text"
                      value={guidedState.customText}
                      onChange={(e) =>
                        setGuidedState((prev) => ({ ...prev, customText: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (
                            guidedState.selectedOption ||
                            guidedState.customText.trim()
                          ) {
                            submitGuidedAnswer();
                          }
                        }
                      }}
                      placeholder={
                        currentGuidedQuestion.customPlaceholder ||
                        'Or write your own answer / add extra details...'
                      }
                      className="flex-1 bg-white border border-[#e2ebf3] rounded-12 px-3.5 py-2 text-[13.5px] text-[#071b38] focus:outline-none focus:border-[#006cf9]"
                    />
                    <button
                      type="button"
                      disabled={
                        !guidedState.selectedOption && !guidedState.customText.trim()
                      }
                      onClick={() => submitGuidedAnswer()}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-12 bg-[#006cf9] hover:bg-[#005ad4] text-white text-[13px] font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
                    >
                      <span>
                        {guidedState.currentIndex + 1 === guidedState.questions.length
                          ? (lang === 'km' ? 'មើលជំនាញដែលបានណែនាំ' : 'Get recommendations')
                          : (lang === 'km' ? 'សំណួរបន្ទាប់' : 'Next question')}
                      </span>
                      <ArrowRight className="size-3.5" />
                    </button>
                  </div>
                </div>
              )}

            {/* Loading Indicator */}
            {(chatLoading || guidedState.loadingQuestions || guidedState.analyzing) && (
              <div className="flex items-start gap-3">
                <div className="size-9 rounded-full bg-[#eaf7ff] text-[#006cf9] border border-blue-100 flex items-center justify-center shrink-0">
                  <Bot className="size-4" />
                </div>
                <div role="status" className="flex items-center gap-3 rounded-16 rounded-tl-sm border border-[#dceaf9] bg-[#f5faff] px-4 py-3 text-[13.5px] text-[#395574]">
                  <span aria-hidden="true" className="inline-flex shrink-0 gap-1">
                    <span className="thinking-dot size-1.5 rounded-full bg-blue-600" />
                    <span className="thinking-dot size-1.5 rounded-full bg-sky-500" />
                    <span className="thinking-dot size-1.5 rounded-full bg-teal-500" />
                  </span>
                  <span>
                    {guidedState.analyzing
                      ? 'Matching your answers to majors and universities…'
                      : guidedState.loadingQuestions
                        ? 'Preparing your questions…'
                        : 'EduPath AI is thinking…'}
                  </span>
                </div>
              </div>
            )}

          </div>

          {!currentUser && (
            <div className="flex flex-wrap items-center gap-3 border-t border-[#e2ebf3] px-4 py-3 text-sm" aria-live="polite">
              {guestExhausted ? <>
                <span>{lang === 'km' ? 'អ្នកបានប្រើចំនួនឥតគិតថ្លៃទាំងអស់។' : 'You’ve used your 5 free AI credits.'}</span>
                <button type="button" className="font-semibold text-[#006cf9] underline"
                  onClick={() => requireAuth('/guidance', 'Sign in to continue and save your guest chat.')}>
                  {lang === 'km' ? 'ចូលគណនីដើម្បីបន្ត' : 'Sign in to continue'}
                </button>
              </> : Number.isInteger(guestRemaining) && <span>{guestRemaining} / 5 {lang === 'km' ? 'ក្រេឌីត AI នៅសល់' : 'free AI credits left'}</span>}
            </div>
          )}
          {aiImportLoading && <p className="px-4 py-2 text-sm" role="status">Loading your saved chat…</p>}
          {aiImportError && <p className="px-4 py-2 text-sm text-red-700" role="alert">
            {aiImportError} <button type="button" onClick={retryAiImport} className="underline">Try again</button>
          </p>}
          {guidedState.pendingAnalysis && !guestExhausted && (
            <button type="button" className="self-start px-4 py-2 text-sm font-semibold text-[#006cf9]"
              disabled={aiImportLoading || guidedState.analyzing} onClick={() => submitGuidedAnswer()}>
              {lang === 'km' ? 'មើលលទ្ធផលវាយតម្លៃ' : 'Get assessment results'}
            </button>
          )}

          {/* Chat Input Bar */}
          <form
            onSubmit={handleMainInputSubmit}
            className="border-t border-[#e2ebf3] bg-white p-4 flex items-center gap-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                guidedState.active
                  ? 'Write your own answer for this question (or pick an option above)...'
                  : lang === 'km'
                    ? 'សរសេរសំណួរ ឬពាក្យគន្លឹះ (ឧ. Computer Science, ITC, អាហារូបករណ៍)...'
                    : 'Type a message or keyword (e.g. Computer Science, ITC, scholarships, BacII grade B)...'
              }
              className="flex-1 border border-[#e2ebf3] rounded-14 px-4 py-3 text-[14px] text-[#071b38] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#006cf9] focus:ring-2 focus:ring-[#006cf9]/15"
            />
            <button
              type="submit"
              disabled={
                chatLoading ||
                guidedState.analyzing ||
                guidedState.loadingQuestions ||
                aiImportLoading ||
                guidedState.pendingAnalysis ||
                !inputText.trim()
              }
              className="inline-flex items-center gap-2 px-5 py-3 rounded-14 bg-[#006cf9] hover:bg-[#005ad4] text-white text-[14px] font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
            >
              <Send className="size-4" />
              <span>Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
