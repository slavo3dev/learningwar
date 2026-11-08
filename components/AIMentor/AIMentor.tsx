'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { AI_MENTOR_NAME, AI_MENTOR_STARTERS } from '@/lib/aiMentor';
import { saveMentorMemory, saveMentorThought } from '@/app/dashboard/ai-mentor/learning-actions';
import {
	createMentorConversation,
	deleteMentorConversation,
	readMentor,
	readMessages,
	renameMentorConversation,
	setMentorConsent,
} from '@/app/dashboard/ai-mentor/actions';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import type { MentorMessage } from '@/types/ai-mentor-database';

const MEMORY_CATEGORIES = [
	{ value: 'personal_objective', label: 'Personal objective' },
	{ value: 'professional_objective', label: 'Professional objective' },
	{ value: 'learning_interest', label: 'Learning interest' },
	{ value: 'existing_knowledge', label: 'Existing knowledge' },
	{ value: 'experience_level', label: 'Experience level' },
	{ value: 'learning_method', label: 'Learning method' },
	{ value: 'availability', label: 'Availability' },
	{ value: 'learning_constraint', label: 'Learning constraint' },
	{ value: 'important_decision', label: 'Important decision' },
	{ value: 'knowledge_gap', label: 'Knowledge gap' },
	{ value: 'long_term_ambition', label: 'Long-term ambition' },
	{ value: 'preference', label: 'Preference' },
] as const;

type View = Extract<Awaited<ReturnType<typeof readMentor>>, { conversations: unknown }>;
type Generation = { conversationId: string; turnId: string; question: string; text: string };
type MemoryProposal = {
	id: string;
	conversationId: string;
	category: typeof MEMORY_CATEGORIES[number]['value'];
	content: string;
};
type Context = {
	view: View | null;
	loading: boolean;
	working: boolean;
	error: string;
	generation: Generation | null;
	lastFailed: { conversationId: string; question: string } | null;
	proposals: MemoryProposal[];
	refresh: (id?: string) => Promise<void>;
	create: () => Promise<void>;
	rename: (id: string, title: string) => Promise<boolean>;
	remove: (id: string) => Promise<boolean>;
	consent: (value: boolean) => Promise<void>;
	older: () => Promise<void>;
	send: (text: string) => Promise<void>;
	stop: () => void;
	dismissProposal: (id: string) => void;
	openPanel: () => void;
	closePanel: () => void;
};

const MentorContext = createContext<Context | null>(null);

function useMentor() {
	const value = useContext(MentorContext);
	if (!value) throw new Error('AI Mentor requires its authenticated provider.');
	return value;
}

export function AIMentorProvider({ children }: { children: React.ReactNode }) {
	const [view, setView] = useState<View | null>(null);
	const [loading, setLoading] = useState(false);
	const [working, setWorking] = useState(false);
	const [error, setError] = useState('');
	const [generation, setGeneration] = useState<Generation | null>(null);
	const [lastFailed, setLastFailed] = useState<Context['lastFailed']>(null);
	const [proposals, setProposals] = useState<MemoryProposal[]>([]);
	const [panelOpen, setPanelOpen] = useState(false);
	const abort = useRef<AbortController | null>(null);
	const sequence = useRef(0);
	const selected = useRef<string | null>(null);
	const router = useRouter();
	const pathname = usePathname();

	const refresh = useCallback(async (id?: string) => {
		const current = ++sequence.current;
		setLoading(true);
		try {
			const result = await readMentor(id);
			if (current !== sequence.current) return;
			if ('error' in result) setError(result.error ?? 'Unable to load the AI Mentor.');
			else {
				selected.current = result.selected;
				setView(result);
				setError('');
			}
		} catch {
			if (current === sequence.current) setError('Unable to load the AI Mentor. Please try again.');
		} finally {
			if (current === sequence.current) setLoading(false);
		}
	}, []);

	async function create() {
		setWorking(true);
		setError('');
		try {
			const id = crypto.randomUUID();
			const result = await createMentorConversation(id);
			if ('error' in result) setError(result.error ?? 'Unable to create a conversation.');
			else await refresh(id);
		} catch {
			setError('Unable to create a conversation. Please try again.');
		} finally {
			setWorking(false);
		}
	}

	async function rename(id: string, title: string) {
		setWorking(true);
		setError('');
		try {
			const result = await renameMentorConversation(id, title);
			if ('error' in result) {
				setError(result.error ?? 'Unable to rename the conversation.');
				return false;
			}
			await refresh(view?.selected ?? undefined);
			return true;
		} catch {
			setError('Unable to rename the conversation. Please try again.');
			return false;
		} finally {
			setWorking(false);
		}
	}

	async function remove(id: string) {
		setWorking(true);
		setError('');
		try {
			if (generation?.conversationId === id) abort.current?.abort();
			const result = await deleteMentorConversation(id);
			if ('error' in result) {
				setError(result.error ?? 'Unable to delete the conversation.');
				return false;
			}
			await refresh(view?.selected === id ? undefined : view?.selected ?? undefined);
			return true;
		} catch {
			setError('Unable to delete the conversation. Please try again.');
			return false;
		} finally {
			setWorking(false);
		}
	}

	async function consent(value: boolean) {
		setWorking(true);
		setError('');
		try {
			if (!value) abort.current?.abort();
			const result = await setMentorConsent(value);
			if ('error' in result) setError(result.error ?? 'Unable to update your consent.');
			else await refresh(view?.selected ?? undefined);
		} catch {
			setError('Unable to update your consent. Please try again.');
		} finally {
			setWorking(false);
		}
	}

	async function older() {
		if (!view?.selected || !view.hasMore) return;
		setWorking(true);
		setError('');
		try {
			const selected = view.selected;
			const result = await readMessages(selected, view.messages.length);
			if ('error' in result) setError(result.error ?? 'Unable to load earlier messages.');
			else setView((current) => current?.selected === selected
				? { ...current, messages: [...result.messages, ...current.messages], hasMore: result.hasMore }
				: current);
		} catch {
			setError('Unable to load earlier messages. Please try again.');
		} finally {
			setWorking(false);
		}
	}

	async function send(value: string) {
		const question = value.trim();
		const id = view?.selected;
		if (!question || question.length > 8000 || !id || !view?.consented || view.quota.remaining <= 0 || abort.current) return;
		const request = new AbortController();
		const turnId = crypto.randomUUID();
		abort.current = request;
		setError('');
		setLastFailed(null);
		setGeneration({ conversationId: id, turnId, question, text: '' });
		let completed = false;
		let failure = '';
		try {
			const response = await fetch('/api/ai-mentor', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ conversationId: id, turnId, message: question, currentPath: pathname }),
				signal: request.signal,
			});
			if (!response.ok) {
				const result: { error?: string } = await response.json();
				throw new Error(result.error || 'Unable to start the AI Mentor request.');
			}
			if (!response.body) throw new Error('The response stream is unavailable.');
			const reader = response.body.getReader();
			const decoder = new TextDecoder();
			let buffer = '';
			while (true) {
				const { done, value: chunk } = await reader.read();
				buffer += decoder.decode(chunk, { stream: !done });
				const lines = buffer.split('\n');
				buffer = lines.pop() ?? '';
				for (const line of lines) {
					if (!line) continue;
					const event: {
						type?: string;
						text?: string;
						message?: string;
						category?: string;
						content?: string;
						sourceConversationId?: string;
					} = JSON.parse(line);
					if (event.type === 'delta' && typeof event.text === 'string') {
						const text = event.text;
						setGeneration((current) => current?.conversationId === id ? { ...current, text: current.text + text } : current);
					} else if (event.type === 'memory_proposal'
						&& typeof event.category === 'string'
						&& typeof event.content === 'string'
						&& typeof event.sourceConversationId === 'string') {
						const category = MEMORY_CATEGORIES.find((item) => item.value === event.category)?.value;
						if (category) setProposals((current) => [...current, {
							id: crypto.randomUUID(),
							conversationId: event.sourceConversationId!,
							category,
							content: event.content!,
						}]);
					} else if (event.type === 'completed') completed = true;
					else if (event.type === 'error') failure = event.message || 'The response could not be completed.';
				}
				if (done) break;
			}
			if (!completed) throw new Error(failure || 'The response was interrupted. Refresh before trying again.');
		} catch (reason) {
			failure = request.signal.aborted
				? 'Generation stopped. An attempt may count toward your daily limit.'
				: reason instanceof Error ? reason.message : 'The response could not be completed.';
			setLastFailed({ conversationId: id, question });
		} finally {
			abort.current = null;
			setGeneration(null);
			await refresh(selected.current ?? undefined);
			if (failure) setError(failure);
		}
	}

	const value: Context = {
		view, loading, working, error, generation, lastFailed, refresh, create, rename, remove, consent, older, send,
		stop: () => abort.current?.abort(),
		proposals,
		dismissProposal: (id) => setProposals((current) => current.filter((proposal) => proposal.id !== id)),
		openPanel: () => setPanelOpen(true),
		closePanel: () => setPanelOpen(false),
	};

	return (
		<MentorContext.Provider value={value}>
			{children}
			<Sheet open={panelOpen} onOpenChange={setPanelOpen}>
				<SheetContent className='ai-mentor-panel'>
					<div className='ai-mentor-panel-header'>
						<SheetTitle>{AI_MENTOR_NAME} · AI Mentor</SheetTitle>
						<SheetDescription>Learning guidance powered by AI.</SheetDescription>
						<button type='button' className='ai-mentor-link' onClick={() => { setPanelOpen(false); router.push('/dashboard/ai-mentor'); }}>
							Open full page
						</button>
					</div>
					<MentorWorkspace compact />
				</SheetContent>
			</Sheet>
		</MentorContext.Provider>
	);
}

export function AIMentorTrigger() {
	const { openPanel } = useMentor();
	const pathname = usePathname();
	if (pathname === '/dashboard/ai-mentor') return null;
	return <button type='button' className='ai-mentor-trigger' onClick={openPanel}>AI Mentor</button>;
}

function ConsentNotice() {
	const { consent, working, closePanel } = useMentor();
	return (
		<section className='ai-mentor-consent' aria-labelledby='ai-mentor-consent-title'>
			<h2 id='ai-mentor-consent-title'>Before you begin</h2>
			<p>Your conversation messages are sent to Anthropic, an external AI provider, and stored privately in your LearningWar account. AI responses can be inaccurate; avoid sharing unnecessary sensitive information.</p>
			<p>You may withdraw consent at any time. Withdrawing consent does not delete existing conversations; delete them separately. Requests already in progress may still complete.</p>
			<div className='ai-mentor-actions'>
				<button type='button' className='academy-button' disabled={working} onClick={() => void consent(true)}>Agree and continue</button>
				<Link className='academy-button-secondary' href='/dashboard' onClick={closePanel}>Decline and return to Today</Link>
			</div>
		</section>
	);
}

function ConversationItem({ conversation }: { conversation: View['conversations'][number] }) {
	const { view, refresh, rename, remove, working } = useMentor();
	const [editing, setEditing] = useState(false);
	const [deleting, setDeleting] = useState(false);
	const [title, setTitle] = useState(conversation.title);
	return (
		<li className='ai-mentor-conversation'>
			<button type='button' className='ai-mentor-conversation-select' aria-current={view?.selected === conversation.id ? 'true' : undefined}
				onClick={() => void refresh(conversation.id)}>{conversation.title}</button>
			{editing ? (
				<form onSubmit={async (event) => {
					event.preventDefault();
					if (await rename(conversation.id, title)) setEditing(false);
				}}>
					<label className='sr-only' htmlFor={`title-${conversation.id}`}>Conversation title</label>
					<input id={`title-${conversation.id}`} value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} required />
					<button type='submit' disabled={working}>Save</button>
					<button type='button' onClick={() => { setTitle(conversation.title); setEditing(false); }}>Cancel</button>
				</form>
			) : deleting ? (
				<div>
					<p>Delete this conversation and its messages?</p>
					<button type='button' disabled={working} onClick={() => void remove(conversation.id)}>Confirm delete</button>
					<button type='button' onClick={() => setDeleting(false)}>Cancel</button>
				</div>
			) : (
				<div>
					<button type='button' onClick={() => setEditing(true)} aria-label={`Rename ${conversation.title}`}>Rename</button>
					<button type='button' onClick={() => setDeleting(true)} aria-label={`Delete ${conversation.title}`}>Delete</button>
				</div>
			)}
		</li>
	);
}

function MessageContent({ message }: { message: Pick<MentorMessage, 'role' | 'content'> }) {
	return (
		<article className={`ai-mentor-message ai-mentor-message-${message.role}`}>
			<strong>{message.role === 'user' ? 'You' : AI_MENTOR_NAME}</strong>
			<div className='ai-mentor-markdown'>
				<ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml components={{
					table: ({ children }) => <div className='ai-mentor-table-scroll'><table>{children}</table></div>,
					img: ({ alt }) => <span>[Image: {alt || 'not loaded'}]</span>,
					a: ({ children, href }) => <a href={href} target='_blank' rel='noopener noreferrer'>{children}</a>,
				}}>{message.content}</ReactMarkdown>
			</div>
		</article>
	);
}

function SaveMessageToThought({ message, conversationId }: {
	message: Pick<MentorMessage, 'content'>;
	conversationId: string;
}) {
	const [saved, setSaved] = useState(false);
	const [error, setError] = useState('');
	const [pending, setPending] = useState(false);
	const operation = useRef<{ signature: string; requestId: string; thoughtId: string } | null>(null);
	if (saved) return <p className='ai-mentor-learning-notice' role='status'>Saved privately to My Thoughts.</p>;
	if (message.content.length > 10000) return <p className='ai-mentor-learning-meta'>This message is too long to save as one notebook entry.</p>;
	return (
		<div className='ai-mentor-save-excerpt'>
			<button type='button' className='ai-mentor-link' disabled={pending} onClick={async () => {
				setPending(true);
				setError('');
				const input = {
					title: message.content.trim().slice(0, 80) || 'Saved conversation excerpt',
					category: 'thought' as const,
					content: message.content,
					tags: [],
					sourceConversationId: conversationId,
					challengeId: null,
					allowContext: false,
				};
				const signature = JSON.stringify(input);
				if (!operation.current || operation.current.signature !== signature) {
					operation.current = { signature, requestId: crypto.randomUUID(), thoughtId: crypto.randomUUID() };
				}
				const result = await saveMentorThought(operation.current.requestId, operation.current.thoughtId, 'thought_create', input);
				setPending(false);
				if ('error' in result) setError(result.error ?? 'Unable to save this excerpt.');
				else { operation.current = null; setSaved(true); }
			}}>{pending ? 'Saving privately…' : 'Save to My Thoughts'}</button>
			{error && <p role='alert'>{error}</p>}
		</div>
	);
}

function MemoryProposalCard({ proposal }: { proposal: MemoryProposal }) {
	const { dismissProposal } = useMentor();
	const [editing, setEditing] = useState(false);
	const [category, setCategory] = useState<MemoryProposal['category']>(proposal.category);
	const [content, setContent] = useState(proposal.content);
	const [pending, setPending] = useState(false);
	const [error, setError] = useState('');
	const [saved, setSaved] = useState(false);
	const operation = useRef<{ signature: string; requestId: string; memoryId: string } | null>(null);

	async function save() {
		setPending(true);
		setError('');
		const input = { category, content, sourceConversationId: proposal.conversationId };
		const signature = JSON.stringify(input);
		if (!operation.current || operation.current.signature !== signature) {
			operation.current = { signature, requestId: crypto.randomUUID(), memoryId: crypto.randomUUID() };
		}
		const current = operation.current;
		const result = await saveMentorMemory(
			current.requestId,
			current.memoryId,
			'memory_create',
			input,
		);
		setPending(false);
		if ('error' in result) {
			setError(result.error ?? 'Unable to save this memory.');
			return;
		}
		operation.current = null;
		setSaved(true);
	}

	if (saved) return <p className='ai-mentor-memory-saved' role='status'>Saved to What Socrates Remembers.</p>;
	return (
		<aside className='ai-mentor-memory-proposal' aria-label='Proposed memory'>
			<strong>Socrates suggests remembering</strong>
			{editing ? (
				<>
					<label>
						Category
						<select value={category} onChange={(event) => {
							const selected = MEMORY_CATEGORIES.find((item) => item.value === event.target.value)?.value;
							if (selected) setCategory(selected);
						}}>
							{MEMORY_CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
						</select>
					</label>
					<label>
						Memory
						<textarea value={content} maxLength={1000} onChange={(event) => setContent(event.target.value)} />
					</label>
				</>
			) : <p>{proposal.content}</p>}
			{error && <p role='alert' className='ai-mentor-error'>{error}</p>}
			<div className='ai-mentor-actions'>
				{editing ? (
					<>
						<button type='button' className='academy-button' disabled={pending || !content.trim()} onClick={() => void save()}>Save memory</button>
						<button type='button' className='academy-button-secondary' disabled={pending} onClick={() => setEditing(false)}>Cancel edit</button>
					</>
				) : (
					<>
						<button type='button' className='academy-button' disabled={pending} onClick={() => void save()}>Remember</button>
						<button type='button' className='academy-button-secondary' onClick={() => setEditing(true)}>Edit and remember</button>
						<button type='button' className='ai-mentor-link' onClick={() => dismissProposal(proposal.id)}>Dismiss</button>
					</>
				)}
			</div>
		</aside>
	);
}

export function MentorWorkspace({ compact = false }: { compact?: boolean }) {
	const { view, loading, working, error, generation, lastFailed, proposals, refresh, create, consent, older, send, stop } = useMentor();
	const [draft, setDraft] = useState('');
	const end = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (!view && !loading && !error) void refresh();
	}, [view, loading, error, refresh]);
	useEffect(() => {
		if (generation?.conversationId === view?.selected) end.current?.scrollIntoView({ block: 'end' });
	}, [generation, view?.selected]);

	if (!view) return <div className='ai-mentor-loading'>{error ? <><p role='alert'>{error}</p><button type='button' onClick={() => void refresh()}>Try again</button></> : 'Loading AI Mentor…'}</div>;
	const currentGeneration = generation?.conversationId === view.selected ? generation : null;
	const currentProposals = proposals.filter((proposal) => proposal.conversationId === view.selected);
	const busy = !!generation;
	return (
		<div className={`ai-mentor-workspace${compact ? ' ai-mentor-compact' : ''}`}>
			<aside className='ai-mentor-conversations' aria-label='Conversations'>
				<div className='ai-mentor-heading'>
					<h2>Conversations</h2>
					<button type='button' className='academy-button-secondary' disabled={working} onClick={() => void create()}>New conversation</button>
				</div>
				<ul>{view.conversations.map((conversation) => <ConversationItem key={conversation.id} conversation={conversation} />)}</ul>
				{view.conversationsLimited && <p>Showing the 200 most recently updated conversations.</p>}
				<p className='ai-mentor-quota'>{view.quota.remaining} of {view.quota.daily_limit} attempts remaining. Resets {new Date(view.quota.resets_at).toLocaleString()} (midnight UTC).</p>
				{view.consented && <button type='button' className='ai-mentor-link' disabled={working} onClick={() => void consent(false)}>Withdraw AI provider consent</button>}
			</aside>
			<section className='ai-mentor-chat' aria-label={`${AI_MENTOR_NAME} conversation`}>
				{error && <p role='alert' className='ai-mentor-error'>{error}</p>}
				{!view.consented ? <ConsentNotice /> : !view.selected ? (
					<div className='ai-mentor-empty'>
						<h2>Talk with {AI_MENTOR_NAME}</h2>
						<p>Start a conversation to explore a topic or improve your study habits.</p>
						<button type='button' className='academy-button' disabled={working} onClick={() => void create()}>New conversation</button>
					</div>
				) : (
					<>
						<div className='ai-mentor-messages' aria-label='Conversation messages'>
							{view.hasMore && <button type='button' className='ai-mentor-link' disabled={working || loading} onClick={() => void older()}>Load earlier messages</button>}
							{view.messages.map((message) => (
								<div key={message.id}>
									<MessageContent message={message} />
									{!compact && view.selected && <SaveMessageToThought message={message} conversationId={view.selected} />}
									{message.role === 'user' && message.turnStatus !== 'completed'
										&& currentGeneration?.turnId !== message.turn_id && (
										<div className='ai-mentor-attempt-status'>
											<p>{message.turnStatus === 'pending'
												? 'This response may still be processing or was interrupted.'
												: message.turnStatus === 'cancelled' ? 'Generation was stopped.' : 'Generation failed.'}</p>
											<button type='button' className='ai-mentor-link' disabled={busy || loading || working || view.quota.remaining <= 0}
												onClick={() => void send(message.content)}>Retry as a new attempt</button>
										</div>
									)}
								</div>
							))}
							{currentGeneration && <>
								{!view.messages.some((message) => message.turn_id === currentGeneration.turnId && message.role === 'user')
									&& <MessageContent message={{ role: 'user', content: currentGeneration.question }} />}
								{currentGeneration.text && <MessageContent message={{ role: 'assistant', content: currentGeneration.text }} />}
								<p role='status'>Generating response…</p>
							</>}
							{currentProposals.map((proposal) => <MemoryProposalCard key={proposal.id} proposal={proposal} />)}
							{view.messages.length === 0 && !currentGeneration && (
								<div className='ai-mentor-starters'>
									<p>Choose a starting point or write your own message:</p>
									{AI_MENTOR_STARTERS.map((starter) => <button type='button' key={starter} onClick={() => setDraft(starter)}>{starter}</button>)}
								</div>
							)}
							<div ref={end} />
						</div>
						<form className='ai-mentor-composer' onSubmit={(event) => {
							event.preventDefault();
							const text = draft;
							setDraft('');
							void send(text);
						}}>
							<label htmlFor={compact ? 'mentor-message-panel' : 'mentor-message-page'}>Message {AI_MENTOR_NAME}</label>
							<textarea id={compact ? 'mentor-message-panel' : 'mentor-message-page'} value={draft} onChange={(event) => setDraft(event.target.value)}
								maxLength={8000} rows={3} disabled={busy || loading || working || view.quota.remaining <= 0} placeholder='Ask about a learning goal or concept…' />
							<div className='ai-mentor-actions'>
								<button type='submit' className='academy-button' disabled={!draft.trim() || busy || loading || working || view.quota.remaining <= 0}>Send message</button>
								{busy && <button type='button' className='academy-button-secondary' onClick={stop}>Stop generation</button>}
								{lastFailed?.conversationId === view.selected && !busy && <button type='button' className='academy-button-secondary' disabled={view.quota.remaining <= 0} onClick={() => void send(lastFailed.question)}>Retry last message</button>}
							</div>
							{view.quota.remaining <= 0 && <p>Daily limit reached. You can continue after midnight UTC.</p>}
							<p>AI responses may be inaccurate. Do not share unnecessary sensitive information.</p>
						</form>
					</>
				)}
			</section>
		</div>
	);
}
