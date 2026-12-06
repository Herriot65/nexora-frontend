import { useLanguage } from "@/i18n/useLanguage";
import { getLanguage, translate as t } from "@/i18n/language";
import "@/components/coach/coach-mobile.css";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlignLeft, AudioLines, Mic, ArrowUp, CalendarClock, Check, ChevronRight, Clock3, Download, FileText,
  Loader2, MessageSquare, MoreHorizontal, Pause, Play, Plus, RotateCcw, Search, Settings2,
  ShieldCheck, Sparkles, Square, Target, Trash2, X,
} from "lucide-react";
import { fetchTrade } from "@/api/trades.api";
import { effectiveStatus } from "@/lib/analytics";
import { getUserTimezone } from "@/lib/timezone";
import TradeDetailPanel from "@/components/journal/TradeDetailPanel";
import AppShell from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import useCoachDictation from "@/components/coach/useCoachDictation";
import CoachMessage from "@/components/coach/CoachMessage";
import CoachTradePicker from "@/components/coach/CoachTradePicker";
import CoachTaskDialog from "@/components/coach/CoachTaskDialog";
import {
  COACH_STARTERS, defaultConfiguration, apiError,
  localDate, scheduleSummary,
} from "@/components/coach/coachConfiguration.js";
import {
  askCoach, coachStatus, listCoachTasks, saveCoachTask,
  deleteCoachTask, runCoachTask, coachTaskHistory,
} from "@/api/coach.api";
import { useAuth } from "@/auth/useAuth";
import { useJournal } from "@/journals/useJournal";

const STARTER_ICONS = [FileText, Target, Search, ShieldCheck, MessageSquare, Check];

export default function Coach() {
  useLanguage();
  const { activeJournal, loading, error } = useJournal();
  const { user } = useAuth();
  return <AppShell>
    {loading ? <p role="status" className="text-muted-foreground">{t("Loading your journal…")}</p> : error ? <p role="alert" className="text-destructive">{t(error)}</p> : !activeJournal ? (
      <div className="nx-surface p-10 text-center">
        <Sparkles className="mx-auto mb-4 size-8 text-primary" />
        <h1 className="text-xl font-medium">{t("Your trading coach")}</h1>
        <p className="my-3 text-sm text-muted-foreground">{t("Create a journal to start working with your coach.")}</p>
        <Button asChild><Link to="/dashboard">{t("Go to journals")}</Link></Button>
      </div>
    ) : <CoachWorkspace key={`${user?.id}:${activeJournal.id}`} journal={activeJournal} accountTimezone={user?.timezone || getUserTimezone()} />}
  </AppShell>;
}

function CoachWorkspace({ journal, accountTimezone }) {
  useLanguage();
  const formatDate = (value, zone = accountTimezone) => value ? new Date(value).toLocaleString(getLanguage(), { dateStyle: "medium", timeStyle: "short", timeZone: zone }) : t("No upcoming run");
  const [tab, setTab] = useState("chat");
  const [outputConfiguration, setConfiguration] = useState(() => defaultConfiguration(accountTimezone));
  const configuration = { ...outputConfiguration, timezone: accountTimezone };
  const [moreStarters, setMoreStarters] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedTrade, setSelectedTrade] = useState(null);
  const [taskDialog, setTaskDialog] = useState(null);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [editingIndex, setEditingIndex] = useState(null);
  const [streamOutput, setStreamOutput] = useState("");
  const [input, setInput] = useState("");
  const [pendingPrompt, setPendingPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);
  const [statusError, setStatusError] = useState("");
  const [statusLoading, setStatusLoading] = useState(true);
  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [taskError, setTaskError] = useState("");
  const [taskBusy, setTaskBusy] = useState(null);
  const [history, setHistory] = useState(null);
  const [evidenceTrade, setEvidenceTrade] = useState(null);
  const bottom = useRef(null);
  const promptRef = useRef(null);
  const controller = useRef(null);
  const mounted = useRef(true);
  const requestBusy = useRef(false);
  const dictation = useCoachDictation({ value: input, onChange: setInput, disabled: busy || tab !== "chat", onFinish: () => promptRef.current?.focus() });

  useEffect(() => {
    mounted.current = true;
    let cancelled = false;
    coachStatus(journal.id).then(value => { if (!cancelled) setStatus(value); }).catch(err => { if (!cancelled) setStatusError(apiError(err)); }).finally(() => { if (!cancelled) setStatusLoading(false); });
    const refreshConnection = () => coachStatus(journal.id).then(value => { if (!cancelled) { setStatus(value); setStatusError(""); } }).catch(err => { if (!cancelled) setStatusError(apiError(err)); });
    window.addEventListener("coach:settings-changed", refreshConnection);
    listCoachTasks(journal.id).then(value => { if (!cancelled) setTasks(value); }).catch(err => { if (!cancelled) setTaskError(apiError(err)); }).finally(() => { if (!cancelled) setTasksLoading(false); });
    return () => { mounted.current = false; cancelled = true; controller.current?.abort(); window.removeEventListener("coach:settings-changed", refreshConnection); };
  }, [journal.id]);
  useEffect(() => {
    if (messages.length || busy) bottom.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, busy]);

  useEffect(() => {
    const field = promptRef.current;
    if (!field) return;
    field.style.height = "auto";
    field.style.height = `${Math.min(field.scrollHeight, 160)}px`;
  }, [input, tab]);

  async function retryConnection() {
    setStatusError(""); setStatusLoading(true);
    try { const value = await coachStatus(journal.id); if (mounted.current) setStatus(value); }
    catch (err) { if (mounted.current) setStatusError(apiError(err)); }
    finally { if (mounted.current) setStatusLoading(false); }
  }
  async function reloadTasks() {
    try { const value = await listCoachTasks(journal.id); if (mounted.current) { setTasks(value); setTaskError(""); } }
    catch (err) { if (mounted.current) setTaskError(apiError(err)); }
  }
  function clearTrade() {
    setSelectedTrade(null);
    setConfiguration(previous => { const next = { ...previous }; delete next.trade_id; return next; });
  }
  function chooseStarter(starter) {
    clearTrade();
    setInput(t(starter.prompt)); setError(""); setNotice("");
    promptRef.current?.focus();
  }
  function chooseTrade(trade) {
    setConfiguration(previous => ({ ...previous, trade_id: trade.id }));
    setSelectedTrade(trade); setPickerOpen(false);
    setInput(`Help me understand this ${trade.asset?.symbol || trade.asset} ${trade.side} trade. Use my journal notes and distinguish my decision quality from the outcome. What did I do well and what is one thing to improve?`);
    setError(""); promptRef.current?.focus();
  }
  async function send(prompt = input) {
    if (!prompt.trim() || requestBusy.current || dictation.listening) return;
    requestBusy.current = true;
    const request = new AbortController(); controller.current = request;
    const instruction = prompt.trim();
    const editingMessage = editingIndex === null ? null : messages[editingIndex];
    const sentConfiguration = editingMessage?.configuration || { timezone: accountTimezone, detail: configuration.detail, screenshots: configuration.screenshots, ...(configuration.trade_id ? { trade_id: configuration.trade_id } : {}) };
    const contextMessages = editingIndex === null ? messages : messages.slice(0, editingIndex);
    setStreamOutput("");
    setInput(instruction); setPendingPrompt(instruction); setError(""); setNotice(""); setBusy(true);
    try {
      const response = await askCoach(journal.id, { instructions: instruction, configuration: sentConfiguration, previous_scope: contextMessages.findLast(message => message.scope)?.scope || null, history: contextMessages.slice(-12).map(({ role, content }) => ({ role, content: content.slice(0, 8000) })) }, request.signal, chunk => {
        if (mounted.current && !request.signal.aborted && controller.current === request) setStreamOutput(previous => chunk === "\u0000RESET\u0000" ? "" : previous + chunk);
      });
      if (!mounted.current || request.signal.aborted || controller.current !== request) return;
      setStatus(previous => ({ ...previous, configured: true }));
      setStatusError("");
      const replacement = [{ role: "user", content: instruction, configuration: sentConfiguration }, { role: "assistant", content: response.output, evidence: response.evidence, screenshots: response.screenshots_analyzed, scope: response.scope }];
      setMessages(previous => editingIndex === null ? [...previous, ...replacement] : [...previous.slice(0, editingIndex), ...replacement]);
      setEditingIndex(null);
      setInput("");
    } catch (err) { if (mounted.current && !request.signal.aborted) setError(apiError(err)); }
    finally {
      if (controller.current === request) {
        requestBusy.current = false;
        if (mounted.current) { setBusy(false); setPendingPrompt(""); setStreamOutput(""); }
      }
    }
  }
  function stopWaiting(event) {
    // This button becomes the submit button after the state update. Suppress
    // the click default so stopping never submits the question a second time.
    event.preventDefault();
    controller.current?.abort();
    controller.current = null;
    requestBusy.current = false;
    setBusy(false); setInput(pendingPrompt); setPendingPrompt(""); setStreamOutput("");
    setNotice(t("Stopped waiting. Your question is still here. The current request may still finish on the server."));
  }
  function downloadChat() {
    const text = [`Nexora Coach — ${journal.name}`, `Downloaded ${formatDate(new Date())} (${accountTimezone})`, "", ...messages.flatMap(message => [message.role === "user" ? "You" : t("Nexora Coach"), message.content, message.scope?.label || "", ""])].join("\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = `coaching-conversation-${localDate(accountTimezone)}.txt`;
    link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice(t("Conversation downloaded. Keep the file somewhere private."));
  }
  async function taskAction(id, action) {
    setTaskBusy(id); setTaskError("");
    try { await action(); await reloadTasks(); }
    catch (err) { if (mounted.current) { await reloadTasks(); if (mounted.current) setTaskError(err.response ? apiError(err) : err.message || apiError(err)); } }
    finally { if (mounted.current) setTaskBusy(null); }
  }
  async function showHistory(task) {
    setTaskBusy(task.id);
    try { const runs = await coachTaskHistory(journal.id, task.id); if (mounted.current) setHistory({ task, runs }); }
    catch (err) { if (mounted.current) setTaskError(apiError(err)); }
    finally { if (mounted.current) setTaskBusy(null); }
  }
  async function openEvidence(trade) {
    setEvidenceTrade({ loading: true, id: trade.id });
    try {
      const data = await fetchTrade(journal.id, trade.id);
      const detail = { ...data, _derivedStatus: effectiveStatus(data), emotion: (data.emotions || []).map(item => item.label).join(", "), mistake: (data.mistakes || []).map(item => item.label).join(", ") };
      if (mounted.current) setEvidenceTrade(previous => previous?.id === trade.id ? detail : previous);
    } catch (err) { if (mounted.current) setEvidenceTrade(previous => previous?.id === trade.id ? { error: apiError(err), id: trade.id } : previous); }
  }
  const lastUser = [...messages].reverse().find(item => item.role === "user");
  const scheduleCurrent = () => setTaskDialog({ seed: { instructions: input || lastUser?.content || "", configuration } });

  return <div className="coach-workspace mx-auto max-w-4xl space-y-4">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-medium tracking-tight">{t("AI Coach")}<span className="text-primary">.</span></h1>
        <span role="status" className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span aria-hidden="true" className={`size-1.5 rounded-full ${status?.configured && !statusError ? "bg-primary" : "bg-muted-foreground"}`} />
          {statusLoading ? t("Connecting…") : statusError ? "Unavailable" : status?.configured ? t("Coach ready") : t("Setup in progress")}
        </span>
      </div>
      <div className="flex gap-1" aria-label={t("Coach views")}>{[["chat", "Conversation", MessageSquare], ["tasks", t("Scheduled tasks"), CalendarClock]].map(([key, label, Icon]) => <Button key={key} size="sm" variant={tab === key ? "secondary" : "ghost"} onClick={() => setTab(key)} aria-pressed={tab === key}><Icon />{t(label)}{key === "tasks" && tasks.length > 0 && <span className="rounded bg-primary/10 px-1.5 text-xs text-primary">{tasks.length}</span>}</Button>)}</div>
    </header>
    {statusError && <div role="alert" className="nx-surface p-4"><p className="text-sm">{t("We couldn't connect to your coach.")}</p><p className="mt-1 text-xs text-muted-foreground">{statusError}</p><Button className="mt-3" variant="outline" disabled={statusLoading} onClick={retryConnection}>{t("Try connection again")}</Button></div>}
    {status && !status.configured && <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4"><p className="text-sm font-medium">{t("Your coach is being set up")}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{t("Choose a provider, model and API key in Settings → AI Coach to start conversations and run coaching tasks.")}</p></div>}

    {tab === "chat" ? <section data-conversation={messages.length > 0 || busy} className="coach-chat nx-surface flex h-[calc(100dvh-210px)] min-h-[520px] min-w-0 flex-col overflow-hidden">
        {messages.length > 0 && <div className="flex justify-end border-b border-border/60 px-4 py-2">
          {messages.length > 0 && <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={t("Conversation actions")} disabled={dictation.listening}><MoreHorizontal /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={downloadChat}><Download className="size-4" />{t("Save chat")}</DropdownMenuItem>
              <DropdownMenuItem disabled={busy} onSelect={() => setNewChatOpen(true)}><RotateCcw className="size-4" />{t("New chat")}</DropdownMenuItem>
              <DropdownMenuItem onSelect={scheduleCurrent}><CalendarClock className="size-4" />{t("Schedule this")}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>}
        </div>}
        <div className="coach-messages min-h-0 flex-1 space-y-6 overflow-y-auto px-4 py-6 sm:px-8" aria-live="polite" aria-busy={busy}>
          {!messages.length && !busy && <div className="coach-welcome mx-auto flex min-h-full max-w-xl flex-col items-center justify-center py-6 text-center">
            <span className="mb-5 flex size-11 items-center justify-center rounded-2xl bg-primary/10"><Sparkles className="size-5 text-primary" /></span>
            <h2 className="text-2xl font-medium tracking-tight">{t("What would you like to work on?")}</h2>
            <p className="mb-7 mt-2 text-sm leading-6 text-muted-foreground">{t("Ask a question about your trading, or start here.")}</p>
            <div className="coach-ideas flex flex-col items-center gap-2 sm:flex-row sm:flex-wrap sm:justify-center">{COACH_STARTERS.slice(0, moreStarters ? undefined : 3).map((starter, index) => { const Icon = STARTER_ICONS[index]; return <button key={starter.id} className={`${index >= 3 ? "hidden sm:flex" : "flex"} items-center gap-2 rounded-xl border border-border px-3 py-2.5 text-xs transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`} disabled={dictation.listening} onClick={() => chooseStarter(starter)}><Icon className="size-3.5 shrink-0 text-muted-foreground" />{t(starter.title)}</button>; })}</div>
            <Button variant="ghost" size="sm" className="mt-3 hidden text-xs text-muted-foreground sm:inline-flex" aria-expanded={moreStarters} onClick={() => setMoreStarters(value => !value)}>{moreStarters ? t("Fewer ideas") : t("More ideas")}</Button>
          </div>}
          {messages.map((message, index) => <CoachMessage key={index} message={message} onEvidence={openEvidence} disabled={busy || dictation.listening} onEdit={message.role === "user" && !busy ? () => { setEditingIndex(index); setInput(message.content); setError(""); setNotice(""); promptRef.current?.focus(); } : undefined} />)}
          {busy && <><CoachMessage message={{ role: "user", content: pendingPrompt, configuration }} onEvidence={openEvidence} />{streamOutput ? <div aria-live="off"><CoachMessage message={{ role: "assistant", content: streamOutput }} onEvidence={openEvidence} /></div> : <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />{t("Your coach is working with your request…")}</p>}</>}
          <div ref={bottom} />
        </div>
        <div className="coach-composer p-3 sm:p-4">
          {editingIndex !== null && !busy && <div className="mb-2 flex items-center justify-between gap-2 rounded-lg bg-primary/5 px-3 py-2 text-xs text-muted-foreground"><span>{t("Editing a message · the reply and later messages will be replaced after regeneration.")}</span><Button type="button" size="sm" variant="ghost" onClick={() => { setEditingIndex(null); setInput(""); setError(""); }}>{t("Cancel edit")}</Button></div>}
          {selectedTrade && <div className="mb-2 flex"><button type="button" disabled={busy} className="flex min-w-0 items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-xs text-primary" onClick={clearTrade} aria-label={t("Clear selected trade")}><span className="truncate">{selectedTrade.asset?.symbol || selectedTrade.asset} {t("· Trade #")}{selectedTrade.id}</span><X className="size-3.5 shrink-0" /></button></div>}
          <form onSubmit={event => { event.preventDefault(); send(); }}>
            <label className="sr-only" htmlFor="coach-prompt">{t("Ask your coach")}</label>
            <div className="coach-input-bar" data-recording={dictation.listening}>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon-sm" className="coach-input-action" aria-label={t("Add context")} title={t("Add context")} disabled={busy || dictation.listening}><Plus /></Button></DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuItem onSelect={() => setPickerOpen(true)}><Search className="size-4" />{selectedTrade ? t("Change trade") : t("Choose a trade")}</DropdownMenuItem>
                    <DropdownMenuItem role="menuitemcheckbox" aria-checked={configuration.screenshots} onSelect={() => setConfiguration(previous => ({ ...previous, screenshots: !previous.screenshots }))}><Check className={`size-4 ${configuration.screenshots ? "text-primary" : "opacity-0"}`} />{t("Include attached screenshots")}</DropdownMenuItem>
                    <DropdownMenuLabel>{t("Response length")}</DropdownMenuLabel>
                    {[["brief", t("Brief")], ["detailed", t("Detailed")]].map(([value, label]) => <DropdownMenuItem key={value} role="menuitemradio" aria-checked={configuration.detail === value} onSelect={() => setConfiguration(previous => ({ ...previous, detail: value }))}><AlignLeft className="size-4" />{t(label)}{configuration.detail === value && <Check className="ml-auto size-3.5" />}</DropdownMenuItem>)}
                  </DropdownMenuContent>
                </DropdownMenu>
            <textarea ref={promptRef} id="coach-prompt" className="coach-prompt-field" rows={1} maxLength={4000} disabled={busy} readOnly={dictation.listening} placeholder={dictation.listening ? t("Listening…") : t("Message…")} value={input} onChange={event => setInput(event.target.value)} onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send(); } }} />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon-sm" className="coach-input-action hidden sm:inline-flex" aria-label={t("Response length")} title={`Response length: ${configuration.detail === "brief" ? t("Brief") : t("Detailed")}`} disabled={busy || dictation.listening}><AlignLeft /></Button></DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    {[["brief", t("Brief")], ["detailed", t("Detailed")]].map(([value, label]) => <DropdownMenuItem key={value} role="menuitemradio" aria-checked={configuration.detail === value} onSelect={() => setConfiguration(previous => ({ ...previous, detail: value }))}><Check className={`size-4 ${configuration.detail === value ? "text-primary" : "opacity-0"}`} />{t(label)}</DropdownMenuItem>)}
                  </DropdownMenuContent>
                </DropdownMenu>
              {busy ? <Button type="button" variant="ghost" size="icon-sm" className="coach-input-primary" aria-label={t("Stop waiting")} title={t("Stop waiting")} onClick={stopWaiting}><Square /></Button>
                : dictation.listening ? <Button type="button" variant="ghost" size="icon-sm" className="coach-input-primary" aria-label={dictation.finishing ? t("Transcribing recording") : t("Stop recording and transcribe")} title={t("Stop recording and transcribe")} disabled={dictation.finishing} onClick={dictation.stop}>{dictation.finishing ? <Loader2 className="animate-spin" /> : <Square className="fill-current" />}</Button>
                : <>
                  <Button type="button" variant="ghost" size="icon-sm" className="coach-input-action" aria-label={t("Dictate message")} title={t("Dictate message")} onClick={dictation.start}><Mic /></Button>
                  {input.trim() ? <Button type="submit" variant="ghost" size="icon-sm" className="coach-input-primary" aria-label={editingIndex !== null ? t("Regenerate answer") : t("Send message")} title={editingIndex !== null ? t("Regenerate answer") : t("Send message")}><ArrowUp /></Button>
                    : <span className="shrink-0" title={t("Voice mode — coming soon")}><Button type="button" variant="ghost" size="icon-sm" className="coach-input-primary" aria-label={t("Voice mode — coming soon")} disabled><AudioLines /></Button></span>}
                </>}
            </div>
            {dictation.listening && <p role="status" className="mt-2 text-xs text-muted-foreground">{dictation.finishing ? t("Transcribing your recording…") : t("Recording… Stop to transcribe your message.")}</p>}
            {dictation.error && <p role="status" className="mt-2 text-xs text-muted-foreground">{dictation.error}</p>}
          </form>
          {error && <div role="alert" className="mt-3 rounded-lg border border-destructive/20 bg-destructive/5 p-3"><p className="text-xs leading-5 text-destructive">{t(error)}</p><Button className="mt-2" size="sm" variant="outline" disabled={busy || dictation.listening || !input.trim()} onClick={() => send()}>{t("Try again")}</Button></div>}
          {notice && <p role="status" className="mt-3 text-xs leading-5 text-muted-foreground">{notice}</p>}
          {messages.length > 0 && <p className="mt-2 text-center text-[11px] leading-5 text-muted-foreground">{t("Chats aren't saved. Download a copy from the conversation menu.")}</p>}
        </div>
      </section>
    : <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-medium">{t("Your coaching tasks")}</h2><div className="flex gap-2"><Button variant="ghost" size="icon-sm" aria-label={t("Refresh tasks")} disabled={taskBusy !== null} onClick={reloadTasks}><RotateCcw /></Button><Button size="sm" onClick={() => setTaskDialog({})}><Plus />{t("Create a task")}</Button></div></div>
      {taskError && <p role="alert" className="text-sm text-destructive">{t(taskError)}</p>}
      {tasksLoading ? <p role="status" className="text-sm text-muted-foreground">{t("Loading tasks…")}</p> : !tasks.length ? <div className="nx-surface px-5 py-12 text-center"><CalendarClock className="mx-auto mb-4 size-8 text-primary" /><h3 className="text-lg font-medium">{t("Make coaching a habit")}</h3><p className="mx-auto mb-5 mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{t("Choose a template or create your own task.")}</p><Button onClick={() => setTaskDialog({})}><Plus />{t("Create your first task")}</Button></div> : tasks.map(task => {
        const completed = !task.enabled && task.frequency === "once" && task.latest_run?.status === "completed";
        return <article key={task.id} className="nx-surface p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="break-words text-sm font-medium">{task.title}</h3><span className={`rounded-full px-2 py-1 text-[10px] ${task.enabled ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground"}`}>{t(completed ? "Completed" : task.enabled ? "Scheduled" : "Paused")}</span></div><details className="mt-2 text-xs text-muted-foreground"><summary className="cursor-pointer py-2">{t("Task details")}</summary><p className="mt-1 whitespace-pre-wrap break-words leading-6">{task.instructions}</p></details><p className="mt-3 flex items-start gap-2 text-xs leading-5 text-muted-foreground"><Clock3 className="mt-0.5 size-3.5 shrink-0" /><span className="break-words">{scheduleSummary(task)}</span></p><p className="mt-1 text-xs leading-5 text-muted-foreground">{t("Next:")} {formatDate(task.next_run_at, task.timezone)}{task.next_run_at ? ` (${task.timezone})` : ""}</p></div>
          <div className="flex flex-wrap gap-1"><Button size="sm" variant="outline" disabled={taskBusy !== null || !status?.configured} onClick={() => taskAction(task.id, async () => { const run = await runCoachTask(journal.id, task.id); if (mounted.current) setHistory({ task, runs: [run] }); })}>{taskBusy === task.id ? <Loader2 className="animate-spin" /> : <Play />}{t("Run now")}</Button>{!completed && <Button size="icon-sm" variant="ghost" aria-label={`${t(task.enabled ? "Pause" : "Resume")} ${task.title}`} disabled={taskBusy !== null} onClick={() => taskAction(task.id, () => saveCoachTask(journal.id, { enabled: !task.enabled }, task.id))}>{task.enabled ? <Pause /> : <Play />}</Button>}<Button size="icon-sm" variant="ghost" aria-label={`${t("Edit")} ${task.title}`} disabled={taskBusy !== null} onClick={() => setTaskDialog({ task })}><Settings2 /></Button><Button size="icon-sm" variant="ghost" aria-label={`${t("Delete")} ${task.title}`} disabled={taskBusy !== null} onClick={() => setTaskDialog({ deleting: task })}><Trash2 /></Button></div>
        </div><div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3"><p className={`text-xs ${task.latest_run?.status === "failed" ? "text-destructive" : "text-muted-foreground"}`}>{task.latest_run ? `${t("Last run:")} ${t(task.latest_run.status)} · ${formatDate(task.latest_run.created_at)}` : t("No runs yet")}</p><Button variant="ghost" size="sm" disabled={taskBusy !== null} onClick={() => showHistory(task)}>{t("View history")}<ChevronRight /></Button></div></article>;
      })}
    </section>}

    {pickerOpen && <CoachTradePicker journalId={journal.id} timezone={accountTimezone} onSelect={chooseTrade} onClose={() => setPickerOpen(false)} />}
    {evidenceTrade && (evidenceTrade.loading || evidenceTrade.error ? <Dialog open onOpenChange={() => setEvidenceTrade(null)}><DialogContent><DialogHeader><DialogTitle>{t("Trade #")}{evidenceTrade.id}</DialogTitle><DialogDescription>{t("Recorded evidence from")} {journal.name}</DialogDescription></DialogHeader>{evidenceTrade.loading ? <p role="status">{t("Loading trade…")}</p> : <div><p role="alert" className="text-destructive">{evidenceTrade.error}</p><Button className="mt-3" variant="outline" onClick={() => openEvidence(evidenceTrade)}>{t("Try again")}</Button></div>}</DialogContent></Dialog> : <TradeDetailPanel trade={evidenceTrade} open onClose={() => setEvidenceTrade(null)} />)}
    {taskDialog && !taskDialog.deleting && <CoachTaskDialog journalId={journal.id} {...taskDialog} seed={taskDialog.seed || { configuration }} onClose={() => setTaskDialog(null)} onSaved={() => { reloadTasks(); setTab("tasks"); }} />}
    {taskDialog?.deleting && <Dialog open onOpenChange={() => setTaskDialog(null)}><DialogContent><DialogHeader><DialogTitle>{t("Delete this task?")}</DialogTitle><DialogDescription>“{taskDialog.deleting.title}{t("” and its results will be permanently removed.")}</DialogDescription></DialogHeader><div className="flex justify-end gap-2"><Button variant="outline" disabled={taskBusy !== null} onClick={() => setTaskDialog(null)}>{t("Keep task")}</Button><Button variant="destructive" disabled={taskBusy !== null} onClick={() => taskAction(taskDialog.deleting.id, async () => { await deleteCoachTask(journal.id, taskDialog.deleting.id); setTaskDialog(null); })}>{t("Delete task")}</Button></div>{taskError && <p role="alert" className="text-xs text-destructive">{t(taskError)}</p>}</DialogContent></Dialog>}
    {newChatOpen && <Dialog open onOpenChange={setNewChatOpen}><DialogContent><DialogHeader><DialogTitle>{t("Start a fresh conversation?")}</DialogTitle><DialogDescription>{t("This will clear the current chat. Download a copy first if you want to keep it.")}</DialogDescription></DialogHeader><div className="flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={downloadChat}><Download />{t("Save chat")}</Button><Button onClick={() => { setMessages([]); setEditingIndex(null); setStreamOutput(""); setInput(""); setError(""); setNotice(""); setNewChatOpen(false); }}>{t("Start new chat")}</Button></div></DialogContent></Dialog>}
    {history && <Dialog open onOpenChange={() => setHistory(null)}><DialogContent className="coach-dialog sm:max-w-2xl"><DialogHeader><DialogTitle>{history.task.title}</DialogTitle><DialogDescription>{t("Recent task results ·")} {accountTimezone}</DialogDescription></DialogHeader>{!history.runs.length ? <p className="text-sm text-muted-foreground">{t("No results yet. Run this task now or wait for its scheduled time.")}</p> : history.runs.map(run => <article key={run.id} className="rounded-xl border border-border p-4"><p className="mb-3 text-xs text-muted-foreground">{formatDate(run.created_at)} · {t(run.status)}</p>{run.output ? <CoachMessage message={{ role: "assistant", content: run.output, evidence: run.evidence }} onEvidence={openEvidence} /> : <p className={`text-sm leading-6 ${run.error ? "text-destructive" : "text-muted-foreground"}`}>{run.error ? t("This run didn't finish. Your task is saved; close this window and use Run now to try again.") : t("Your coach is still working. Close and reopen history to check for a result.")}</p>}</article>)}</DialogContent></Dialog>}
  </div>;
}
