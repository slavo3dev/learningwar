'use client';

import { useEffect, useRef, useState } from 'react';
import {
	clearMentorMemories,
	deleteMentorMemory,
	deleteMentorThought,
	readMentorLearning,
	readMentorLinkOptions,
	readMentorMemories,
	readMentorThoughts,
	saveMentorLearningProfile,
	saveMentorMemory,
	saveMentorThought,
} from '@/app/dashboard/ai-mentor/learning-actions';
import type {
	LearningProfile,
	MentorMemory,
	MentorMemoryCategory,
	MentorThought,
	MentorThoughtCategory,
} from '@/types/ai-mentor-database';

type Workspace = Extract<Awaited<ReturnType<typeof readMentorLearning>>, { profile: unknown }>;
type LinkOptions = Extract<Awaited<ReturnType<typeof readMentorLinkOptions>>, { conversations: unknown }>;
type Tab = 'memories' | 'profile' | 'thoughts';

const memoryCategories: { value: MentorMemoryCategory; label: string }[] = [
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
];

const thoughtCategories: { value: MentorThoughtCategory; label: string }[] = [
	{ value: 'thought', label: 'Thought' },
	{ value: 'question', label: 'Question' },
	{ value: 'idea', label: 'Idea' },
	{ value: 'discovery', label: 'Discovery' },
	{ value: 'learning_interest', label: 'Learning interest' },
	{ value: 'knowledge_gap', label: 'Knowledge gap' },
	{ value: 'project_idea', label: 'Project idea' },
	{ value: 'reflection', label: 'Learning reflection' },
	{ value: 'future_topic', label: 'Future topic' },
	{ value: 'other', label: 'Other' },
];

function listValue(value: string) {
	return value.split(',').map((item) => item.trim()).filter(Boolean);
}

function profileValues(profile: LearningProfile | null): {
	primary_objective: string;
	experience_level: '' | 'beginner' | 'intermediate' | 'advanced';
	learning_interests: string;
	preferred_methods: string;
	daily_available_minutes: string;
	preferred_session_minutes: string;
	professional_ambitions: string;
	knowledge_gaps: string;
	preferred_formats: string;
	learning_constraints: string;
	desired_curriculum_duration_days: string;
	memory_context_enabled: boolean;
	memory_proposals_enabled: boolean;
} {
	return {
		primary_objective: profile?.primary_objective ?? '',
		experience_level: profile?.experience_level ?? '',
		learning_interests: profile?.learning_interests.join(', ') ?? '',
		preferred_methods: profile?.preferred_methods.join(', ') ?? '',
		daily_available_minutes: profile?.daily_available_minutes?.toString() ?? '',
		preferred_session_minutes: profile?.preferred_session_minutes?.toString() ?? '24',
		professional_ambitions: profile?.professional_ambitions ?? '',
		knowledge_gaps: profile?.knowledge_gaps ?? '',
		preferred_formats: profile?.preferred_formats.join(', ') ?? '',
		learning_constraints: profile?.learning_constraints ?? '',
		desired_curriculum_duration_days: profile?.desired_curriculum_duration_days?.toString() ?? '',
		memory_context_enabled: profile?.memory_context_enabled ?? false,
		memory_proposals_enabled: profile?.memory_proposals_enabled ?? true,
	};
}

export function MentorLearningWorkspace() {
	const [tab, setTab] = useState<Tab>('memories');
	const [workspace, setWorkspace] = useState<Workspace | null>(null);
	const [links, setLinks] = useState<LinkOptions | null>(null);
	const [error, setError] = useState('');
	const [loading, setLoading] = useState(true);

	async function load() {
		setLoading(true);
		setError('');
		try {
			const [data, options] = await Promise.all([readMentorLearning(), readMentorLinkOptions()]);
			if ('error' in data) setError(data.error ?? 'Unable to load your learning data.');
			else setWorkspace(data);
			if ('error' in options) setError(options.error ?? 'Unable to load link options.');
			else setLinks(options);
		} catch {
			setError('Unable to load your private learning workspace. Please try again.');
		} finally {
			setLoading(false);
		}
	}

	useEffect(() => {
		let cancelled = false;
		async function initialize() {
			try {
				const [data, options] = await Promise.all([readMentorLearning(), readMentorLinkOptions()]);
				if (cancelled) return;
				if ('error' in data) setError(data.error ?? 'Unable to load your learning data.');
				else setWorkspace(data);
				if ('error' in options) setError(options.error ?? 'Unable to load link options.');
				else setLinks(options);
			} catch {
				if (!cancelled) setError('Unable to load your private learning workspace. Please try again.');
			} finally {
				if (!cancelled) setLoading(false);
			}
		}
		void initialize();
		return () => { cancelled = true; };
	}, []);

	if (loading && !workspace) return <p className='ai-mentor-learning-loading'>Loading your private learning workspace…</p>;
	if (!workspace) return <div className='ai-mentor-learning-loading'><p role='alert'>{error || 'Unable to load your learning workspace.'}</p><button className='academy-button' onClick={() => void load()}>Try again</button></div>;

	return (
		<section className='ai-mentor-learning' aria-label='Socrates learning workspace'>
			<nav className='ai-mentor-learning-tabs' aria-label='Socrates workspace sections'>
				<button type='button' aria-current={tab === 'memories' ? 'page' : undefined} onClick={() => setTab('memories')}>What Socrates Remembers</button>
				<button type='button' aria-current={tab === 'profile' ? 'page' : undefined} onClick={() => setTab('profile')}>Learning Profile</button>
				<button type='button' aria-current={tab === 'thoughts' ? 'page' : undefined} onClick={() => setTab('thoughts')}>My Thoughts</button>
			</nav>
			{error && <p role='alert' className='ai-mentor-error'>{error}</p>}
			{tab === 'memories' && <MemoryManager initial={workspace.memories} hasMore={workspace.memoriesHaveMore} profile={workspace.profile} />}
			{tab === 'profile' && <LearningProfileForm profile={workspace.profile} onSaved={(profile) => setWorkspace((current) => current ? { ...current, profile } : current)} />}
			{tab === 'thoughts' && <ThoughtManager initial={workspace.thoughts} hasMore={workspace.thoughtsHaveMore} links={links} />}
		</section>
	);
}

function MemoryManager({
	initial,
	hasMore: initiallyHasMore,
	profile,
}: {
	initial: MentorMemory[];
	hasMore: boolean;
	profile: LearningProfile | null;
}) {
	const [memories, setMemories] = useState(initial);
	const [hasMore, setHasMore] = useState(initiallyHasMore);
	const [category, setCategory] = useState<MentorMemoryCategory | 'all'>('all');
	const [search, setSearch] = useState('');
	const [form, setForm] = useState<{ id: string | null; category: MentorMemoryCategory; content: string; sourceConversationId: string | null }>({
		id: null, category: 'preference', content: '', sourceConversationId: null,
	});
	const [pending, setPending] = useState(false);
	const [error, setError] = useState('');
	const [notice, setNotice] = useState('');
	const saveOperation = useRef<{ signature: string; requestId: string; memoryId: string } | null>(null);

	useEffect(() => {
		let cancelled = false;
		const timeout = setTimeout(async () => {
			const result = await readMentorMemories({ offset: 0, category, search });
			if (cancelled) return;
			if ('error' in result) setError(result.error ?? 'Unable to search memories.');
			else {
				setMemories(result.memories);
				setHasMore(result.hasMore);
				setError('');
			}
		}, 180);
		return () => { cancelled = true; clearTimeout(timeout); };
	}, [category, search]);

	async function saveMemory(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setPending(true);
		setError('');
		const mode = form.id ? 'memory_update' : 'memory_create';
		const input = { category: form.category, content: form.content, sourceConversationId: form.sourceConversationId };
		const signature = JSON.stringify([mode, form.id, input]);
		if (!saveOperation.current || saveOperation.current.signature !== signature) {
			saveOperation.current = { signature, requestId: crypto.randomUUID(), memoryId: form.id ?? crypto.randomUUID() };
		}
		const operation = saveOperation.current;
		const result = await saveMentorMemory(operation.requestId, operation.memoryId, mode, input);
		setPending(false);
		if ('error' in result) { setError(result.error ?? 'Unable to save this memory.'); return; }
		saveOperation.current = null;
		setForm({ id: null, category: 'preference', content: '', sourceConversationId: null });
		setNotice(form.id ? 'Memory updated.' : 'Memory saved.');
		const refreshed = await readMentorMemories({ offset: 0, category, search });
		if ('error' in refreshed) setError(refreshed.error ?? 'Memory saved, but the list could not be refreshed.');
		else { setMemories(refreshed.memories); setHasMore(refreshed.hasMore); }
	}

	async function removeMemory(id: string) {
		if (!window.confirm('Delete this memory? Socrates will no longer retrieve it. Its original conversation, if any, is not deleted.')) return;
		setPending(true);
		const result = await deleteMentorMemory(crypto.randomUUID(), id);
		setPending(false);
		if ('error' in result) { setError(result.error ?? 'Unable to delete this memory.'); return; }
		setMemories((current) => current.filter((memory) => memory.id !== id));
		setNotice('Memory deleted.');
	}

	async function clearAll() {
		if (!window.confirm('Clear every confirmed memory? This cannot be undone. Original conversations will remain.')) return;
		setPending(true);
		const result = await clearMentorMemories(crypto.randomUUID());
		setPending(false);
		if ('error' in result) { setError(result.error ?? 'Unable to clear memories.'); return; }
		setMemories([]);
		setHasMore(false);
		setNotice('All durable memories were deleted.');
	}

	async function loadMore() {
		const result = await readMentorMemories({ offset: memories.length, category, search });
		if ('error' in result) setError(result.error ?? 'Unable to load more memories.');
		else { setMemories((current) => [...current, ...result.memories]); setHasMore(result.hasMore); }
	}

	return (
		<div className='ai-mentor-learning-content'>
			<header>
				<h2>What Socrates Remembers</h2>
				<p>Only facts you approve or add manually appear here. Deleting a memory does not delete its source conversation, and Socrates will not rebuild memories from old conversations.</p>
			</header>
			{error && <p role='alert' className='ai-mentor-error'>{error}</p>}
			{notice && <p role='status' className='ai-mentor-learning-notice'>{notice}</p>}
			<p className='ai-mentor-learning-privacy'>Memory context is currently {profile?.memory_context_enabled ? 'enabled' : 'disabled'}. Change this in Learning Profile. Proposal generation is {profile?.memory_proposals_enabled === false ? 'disabled' : 'enabled'}.</p>
			<form className='ai-mentor-learning-form' onSubmit={saveMemory}>
				<h3>{form.id ? 'Edit memory' : 'Add a memory'}</h3>
				<label>Category
					<select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value as MentorMemoryCategory }))}>
						{memoryCategories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
					</select>
				</label>
				<label>Memory
					<textarea value={form.content} maxLength={1000} required onChange={(event) => setForm((current) => ({ ...current, content: event.target.value }))} />
				</label>
				<div className='ai-mentor-actions'>
					<button className='academy-button' type='submit' disabled={pending || !form.content.trim()}>{pending ? 'Saving…' : form.id ? 'Save changes' : 'Add memory'}</button>
					{form.id && <button className='academy-button-secondary' type='button' onClick={() => setForm({ id: null, category: 'preference', content: '', sourceConversationId: null })}>Cancel edit</button>}
					<button className='academy-button-secondary' type='button' disabled={pending || memories.length === 0} onClick={() => void clearAll()}>Clear all memories</button>
				</div>
			</form>
			<div className='ai-mentor-learning-filters'>
				<label>Filter category
					<select value={category} onChange={(event) => setCategory(event.target.value as MentorMemoryCategory | 'all')}>
						<option value='all'>All categories</option>
						{memoryCategories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
					</select>
				</label>
				<label>Search memories
					<input type='search' value={search} maxLength={100} onChange={(event) => setSearch(event.target.value)} />
				</label>
			</div>
			<ul className='ai-mentor-learning-list'>
				{memories.map((memory) => (
					<li key={memory.id}>
						<strong>{memoryCategories.find((item) => item.value === memory.category)?.label ?? memory.category}</strong>
						<p>{memory.content}</p>
						<div className='ai-mentor-actions'>
							<button type='button' className='ai-mentor-link' onClick={() => { setForm({ id: memory.id, category: memory.category, content: memory.content, sourceConversationId: memory.source_conversation_id }); setNotice(''); }}>Edit</button>
							<button type='button' className='ai-mentor-link' disabled={pending} onClick={() => void removeMemory(memory.id)}>Delete</button>
						</div>
					</li>
				))}
			</ul>
			{memories.length === 0 && <p className='ai-mentor-learning-empty'>No memories match this view. Add one manually or approve a proposal in a conversation.</p>}
			{hasMore && <button type='button' className='academy-button-secondary' onClick={() => void loadMore()}>Load more memories</button>}
		</div>
	);
}

function LearningProfileForm({
	profile,
	onSaved,
}: {
	profile: LearningProfile | null;
	onSaved: (profile: LearningProfile | null) => void;
}) {
	const [form, setForm] = useState(() => profileValues(profile));
	const [pending, setPending] = useState(false);
	const [error, setError] = useState('');
	const [notice, setNotice] = useState('');
	const saveOperation = useRef<{ signature: string; requestId: string } | null>(null);
	function field<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
		setForm((current) => ({ ...current, [key]: value }));
	}

	async function save(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setPending(true);
		setError('');
		setNotice('');
		const input = {
			...form,
			learning_interests: listValue(form.learning_interests),
			preferred_methods: listValue(form.preferred_methods),
			preferred_formats: listValue(form.preferred_formats),
			daily_available_minutes: form.daily_available_minutes === '' ? null : Number(form.daily_available_minutes),
			preferred_session_minutes: form.preferred_session_minutes === '' ? null : Number(form.preferred_session_minutes),
			desired_curriculum_duration_days: form.desired_curriculum_duration_days === '' ? null : Number(form.desired_curriculum_duration_days),
		};
		const signature = JSON.stringify(input);
		if (!saveOperation.current || saveOperation.current.signature !== signature) {
			saveOperation.current = { signature, requestId: crypto.randomUUID() };
		}
		const result = await saveMentorLearningProfile(saveOperation.current.requestId, input);
		setPending(false);
		if ('error' in result) { setError(result.error ?? 'Unable to save your profile.'); return; }
		if (!('profile' in result)) { setError('Unable to reload your learning profile.'); return; }
		saveOperation.current = null;
		onSaved(result.profile);
		setNotice('Learning profile saved.');
	}

	return (
		<div className='ai-mentor-learning-content'>
			<header>
				<h2>Learning Profile</h2>
				<p>Information you enter here is your confirmed learning profile. It is separate from conversations and is not inferred automatically.</p>
			</header>
			{error && <p role='alert' className='ai-mentor-error'>{error}</p>}
			{notice && <p role='status' className='ai-mentor-learning-notice'>{notice}</p>}
			<form className='ai-mentor-learning-form' onSubmit={save}>
				<label>Primary learning objective
					<textarea value={form.primary_objective} maxLength={1000} onChange={(event) => field('primary_objective', event.target.value)} />
				</label>
				<div className='ai-mentor-learning-grid'>
					<label>Current experience level
						<select value={form.experience_level} onChange={(event) => {
							const value = event.target.value;
							field('experience_level', value === 'beginner' || value === 'intermediate' || value === 'advanced' ? value : '');
						}}>
							<option value=''>Not specified</option>
							<option value='beginner'>Beginner</option>
							<option value='intermediate'>Intermediate</option>
							<option value='advanced'>Advanced</option>
						</select>
					</label>
					<label>Daily available study time (minutes)
						<input type='number' min='0' max='1440' value={form.daily_available_minutes} onChange={(event) => field('daily_available_minutes', event.target.value)} />
					</label>
					<label>Preferred learning session
						<select value={['15', '24'].includes(form.preferred_session_minutes) ? form.preferred_session_minutes : 'custom'} onChange={(event) => {
							if (event.target.value !== 'custom') field('preferred_session_minutes', event.target.value);
							else field('preferred_session_minutes', '');
						}}>
							<option value='15'>15 minutes</option>
							<option value='24'>24 minutes</option>
							<option value='custom'>Custom duration</option>
						</select>
						<input aria-label='Custom session duration in minutes' type='number' min='1' max='1440' value={form.preferred_session_minutes} onChange={(event) => field('preferred_session_minutes', event.target.value)} />
					</label>
					<label>Desired curriculum duration (days)
						<input type='number' min='1' max='3650' value={form.desired_curriculum_duration_days} onChange={(event) => field('desired_curriculum_duration_days', event.target.value)} />
					</label>
				</div>
				<label>Learning interests (comma-separated)
					<input value={form.learning_interests} maxLength={2000} onChange={(event) => field('learning_interests', event.target.value)} />
				</label>
				<label>Preferred learning methods (comma-separated)
					<input value={form.preferred_methods} maxLength={2000} placeholder='Projects, exercises, deliberate practice' onChange={(event) => field('preferred_methods', event.target.value)} />
				</label>
				<label>Preferred formats (comma-separated)
					<input value={form.preferred_formats} maxLength={2000} placeholder='Reading, practical projects, concept explanations, video, assessments' onChange={(event) => field('preferred_formats', event.target.value)} />
				</label>
				<label>Professional ambitions
					<textarea value={form.professional_ambitions} maxLength={2000} onChange={(event) => field('professional_ambitions', event.target.value)} />
				</label>
				<label>Current knowledge gaps
					<textarea value={form.knowledge_gaps} maxLength={2000} onChange={(event) => field('knowledge_gaps', event.target.value)} />
				</label>
				<label>Learning constraints
					<textarea value={form.learning_constraints} maxLength={2000} onChange={(event) => field('learning_constraints', event.target.value)} />
				</label>
				<div className='ai-mentor-learning-controls'>
					<label><input type='checkbox' checked={form.memory_context_enabled} onChange={(event) => field('memory_context_enabled', event.target.checked)} /> Use approved memories in Socrates conversations</label>
					<label><input type='checkbox' checked={form.memory_proposals_enabled} onChange={(event) => field('memory_proposals_enabled', event.target.checked)} /> Allow Socrates to propose memories for my approval</label>
				</div>
				<p>These controls do not change provider consent. Withdrawing provider consent still blocks new AI requests.</p>
				<button className='academy-button' type='submit' disabled={pending}>{pending ? 'Saving…' : 'Save learning profile'}</button>
			</form>
		</div>
	);
}

function ThoughtManager({
	initial,
	hasMore: initiallyHasMore,
	links,
}: {
	initial: MentorThought[];
	hasMore: boolean;
	links: LinkOptions | null;
}) {
	const [thoughts, setThoughts] = useState(initial);
	const [hasMore, setHasMore] = useState(initiallyHasMore);
	const [categoryFilter, setCategoryFilter] = useState<MentorThoughtCategory | 'all'>('all');
	const [search, setSearch] = useState('');
	const [form, setForm] = useState({
		id: null as string | null,
		title: '',
		category: 'thought' as MentorThoughtCategory,
		content: '',
		tags: '',
		sourceConversationId: '',
		challengeId: '',
		allowContext: false,
	});
	const [pending, setPending] = useState(false);
	const [error, setError] = useState('');
	const [notice, setNotice] = useState('');
	const saveOperation = useRef<{ signature: string; requestId: string; thoughtId: string } | null>(null);

	useEffect(() => {
		let cancelled = false;
		const timeout = setTimeout(async () => {
			const result = await readMentorThoughts({ offset: 0, category: categoryFilter, search });
			if (cancelled) return;
			if ('error' in result) setError(result.error ?? 'Unable to search My Thoughts.');
			else { setThoughts(result.thoughts); setHasMore(result.hasMore); setError(''); }
		}, 180);
		return () => { cancelled = true; clearTimeout(timeout); };
	}, [categoryFilter, search]);

	async function save(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setPending(true);
		setError('');
		const mode = form.id ? 'thought_update' : 'thought_create';
		const input = {
			title: form.title,
			category: form.category,
			content: form.content,
			tags: listValue(form.tags),
			sourceConversationId: form.sourceConversationId || null,
			challengeId: form.challengeId || null,
			allowContext: form.allowContext,
		};
		const signature = JSON.stringify([mode, form.id, input]);
		if (!saveOperation.current || saveOperation.current.signature !== signature) {
			saveOperation.current = { signature, requestId: crypto.randomUUID(), thoughtId: form.id ?? crypto.randomUUID() };
		}
		const operation = saveOperation.current;
		const result = await saveMentorThought(operation.requestId, operation.thoughtId, mode, input);
		setPending(false);
		if ('error' in result) { setError(result.error ?? 'Unable to save this thought.'); return; }
		saveOperation.current = null;
		setForm({ id: null, title: '', category: 'thought', content: '', tags: '', sourceConversationId: '', challengeId: '', allowContext: false });
		setNotice('Private notebook entry saved.');
		const refreshed = await readMentorThoughts({ offset: 0, category: categoryFilter, search });
		if (!('error' in refreshed)) { setThoughts(refreshed.thoughts); setHasMore(refreshed.hasMore); }
	}

	async function remove(id: string) {
		if (!window.confirm('Delete this private notebook entry?')) return;
		setPending(true);
		const result = await deleteMentorThought(crypto.randomUUID(), id);
		setPending(false);
		if ('error' in result) { setError(result.error ?? 'Unable to delete this entry.'); return; }
		setThoughts((current) => current.filter((item) => item.id !== id));
		setNotice('Notebook entry deleted.');
	}

	async function loadMore() {
		const result = await readMentorThoughts({ offset: thoughts.length, category: categoryFilter, search });
		if ('error' in result) setError(result.error ?? 'Unable to load more entries.');
		else { setThoughts((current) => [...current, ...result.thoughts]); setHasMore(result.hasMore); }
	}

	return (
		<div className='ai-mentor-learning-content'>
			<header>
				<h2>My Thoughts</h2>
				<p>A private notebook for ideas, questions and learning reflections. Entries are never published to Daily Porch. Context retrieval is off unless you enable it for an entry.</p>
			</header>
			{error && <p role='alert' className='ai-mentor-error'>{error}</p>}
			{notice && <p role='status' className='ai-mentor-learning-notice'>{notice}</p>}
			<form className='ai-mentor-learning-form' onSubmit={save}>
				<h3>{form.id ? 'Edit entry' : 'Add a private entry'}</h3>
				<label>Title
					<input value={form.title} maxLength={160} required onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
				</label>
				<label>Category
					<select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value as MentorThoughtCategory }))}>
						{thoughtCategories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
					</select>
				</label>
				<label>Thought or note
					<textarea value={form.content} maxLength={10000} required rows={5} onChange={(event) => setForm((current) => ({ ...current, content: event.target.value }))} />
				</label>
				<label>Tags (comma-separated, optional)
					<input value={form.tags} maxLength={400} onChange={(event) => setForm((current) => ({ ...current, tags: event.target.value }))} />
				</label>
				<div className='ai-mentor-learning-grid'>
					<label>Conversation link (optional)
						<select value={form.sourceConversationId} onChange={(event) => setForm((current) => ({ ...current, sourceConversationId: event.target.value }))}>
							<option value=''>No conversation</option>
							{links?.conversations.map((conversation) => <option key={conversation.id} value={conversation.id}>{conversation.title}</option>)}
						</select>
					</label>
					<label>Challenge link (optional)
						<select value={form.challengeId} onChange={(event) => setForm((current) => ({ ...current, challengeId: event.target.value }))}>
							<option value=''>No challenge</option>
							{links?.challenges.map((challenge) => <option key={challenge.id} value={challenge.id}>{challenge.name}</option>)}
						</select>
					</label>
				</div>
				<label className='ai-mentor-learning-check'>
					<input type='checkbox' checked={form.allowContext} onChange={(event) => setForm((current) => ({ ...current, allowContext: event.target.checked }))} />
					Allow Socrates to retrieve this entry as conversation context
				</label>
				<div className='ai-mentor-actions'>
					<button className='academy-button' type='submit' disabled={pending}>{pending ? 'Saving…' : form.id ? 'Save changes' : 'Save private entry'}</button>
					{form.id && <button className='academy-button-secondary' type='button' onClick={() => setForm({ id: null, title: '', category: 'thought', content: '', tags: '', sourceConversationId: '', challengeId: '', allowContext: false })}>Cancel edit</button>}
				</div>
			</form>
			<div className='ai-mentor-learning-filters'>
				<label>Filter category
					<select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value as MentorThoughtCategory | 'all')}>
						<option value='all'>All categories</option>
						{thoughtCategories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
					</select>
				</label>
				<label>Search My Thoughts
					<input type='search' value={search} maxLength={100} onChange={(event) => setSearch(event.target.value)} />
				</label>
			</div>
			<ul className='ai-mentor-learning-list'>
				{thoughts.map((thought) => (
					<li key={thought.id}>
						<strong>{thought.title}</strong>
						<p className='ai-mentor-learning-meta'>{thoughtCategories.find((item) => item.value === thought.category)?.label} · {thought.allow_context ? 'Socrates context enabled' : 'Private; context disabled'}</p>
						<p className='ai-mentor-learning-thought'>{thought.content}</p>
						{thought.tags.length > 0 && <p className='ai-mentor-learning-meta'>Tags: {thought.tags.join(', ')}</p>}
						<div className='ai-mentor-actions'>
							<button type='button' className='ai-mentor-link' onClick={() => setForm({
								id: thought.id, title: thought.title, category: thought.category,
								content: thought.content, tags: thought.tags.join(', '),
								sourceConversationId: thought.source_conversation_id ?? '',
								challengeId: thought.challenge_id ?? '', allowContext: thought.allow_context,
							})}>Edit</button>
							<button type='button' className='ai-mentor-link' disabled={pending} onClick={() => void remove(thought.id)}>Delete</button>
						</div>
					</li>
				))}
			</ul>
			{thoughts.length === 0 && <p className='ai-mentor-learning-empty'>No entries match this view.</p>}
			{hasMore && <button type='button' className='academy-button-secondary' onClick={() => void loadMore()}>Load more entries</button>}
		</div>
	);
}
