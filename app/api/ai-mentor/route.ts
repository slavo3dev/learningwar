import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type Anthropic from '@anthropic-ai/sdk';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { mentorProviderConfig, streamMentorResponse } from '@/lib/aiMentorProvider';
import { buildMentorContext, formatMentorContext } from '@/lib/aiMentorContext';
import type { MentorDatabase } from '@/types/ai-mentor-database';

export const runtime = 'nodejs';
export const maxDuration = 90;

const requestSchema = z.object({
	conversationId: z.uuid(),
	turnId: z.uuid(),
	message: z.string().trim().min(1).max(8000),
	currentPath: z.string().max(200).optional(),
}).strict();
const memoryProposalSchema = z.object({
	category: z.enum([
		'personal_objective', 'professional_objective', 'learning_interest', 'existing_knowledge',
		'experience_level', 'learning_method', 'availability', 'learning_constraint',
		'important_decision', 'knowledge_gap', 'long_term_ambition', 'preference',
	]),
	content: z.string().trim().min(1).max(1000),
});

async function readBody(request: Request) {
	const reader = request.body?.getReader();
	if (!reader) throw new Error('Missing request body.');
	const decoder = new TextDecoder('utf-8', { fatal: true });
	let bytes = 0;
	let result = '';
	while (true) {
		const { done, value } = await reader.read();
		if (done) break;
		bytes += value.byteLength;
		if (bytes > 36000) {
			await reader.cancel();
			throw new Error('Request body too large.');
		}
		result += decoder.decode(value, { stream: true });
	}
	return result + decoder.decode();
}

function errorResponse(message: string, status: number) {
	return Response.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request) {
	const origin = request.headers.get('origin');
	const host = request.headers.get('host');
	if (origin && (!host || origin !== `${new URL(request.url).protocol}//${host}`)) {
		return errorResponse('Invalid request origin.', 403);
	}
	if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
		return errorResponse('Expected JSON.', 415);
	}
	let input: unknown;
	try {
		input = JSON.parse(await readBody(request));
	} catch {
		return errorResponse('Invalid or oversized request.', 400);
	}
	const parsed = requestSchema.safeParse(input);
	if (!parsed.success) return errorResponse('Check your message and try again.', 400);
	if (!process.env.ANTHROPIC_API_KEY || !process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
		return errorResponse('The AI Mentor is not configured. Please contact the administrator.', 503);
	}
	let config: ReturnType<typeof mentorProviderConfig>;
	try {
		config = mentorProviderConfig();
	} catch {
		console.error('Invalid AI Mentor provider configuration.');
		return errorResponse('The AI Mentor is not configured. Please contact the administrator.', 503);
	}
	const supabase = await createServerSupabaseClient<MentorDatabase>();
	const { data: { user }, error: authError } = await supabase.auth.getUser();
	if (authError || !user) return errorResponse('Please sign in to use the AI Mentor.', 401);
	const { conversationId, turnId, message, currentPath = '/dashboard/ai-mentor' } = parsed.data;
	const { data: reserved, error: reserveError } = await supabase.rpc('begin_ai_mentor_turn', {
		p_conversation_id: conversationId, p_turn_id: turnId, p_message: message,
	});
	if (reserveError) {
		if (reserveError.code === 'P0001') return errorResponse('Daily mentor request limit reached. It resets at midnight UTC.', 429);
		if (reserveError.code === '42501') return errorResponse('Consent is required and the conversation must belong to you.', 403);
		console.error('AI Mentor reservation failed', { code: reserveError.code });
		return errorResponse('Unable to start your request. Please try again.', 400);
	}
	if (!reserved) return errorResponse('This request was already submitted. Refresh the conversation before retrying.', 409);

	const admin = createClient<MentorDatabase>(
		process.env.NEXT_PUBLIC_SUPABASE_URL,
		process.env.SUPABASE_SERVICE_ROLE_KEY,
		{ auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
	);
	const abortController = new AbortController();
	const onAbort = () => abortController.abort();
	if (request.signal.aborted) abortController.abort();
	else request.signal.addEventListener('abort', onAbort, { once: true });
	const encoder = new TextEncoder();
	let disconnected = false;
	const started = Date.now();
	const stream = new ReadableStream<Uint8Array>({
		async start(controller) {
			const send = (event: object) => {
				if (!disconnected) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
			};
			let status: 'completed' | 'failed' | 'cancelled' = 'failed';
			let responseText = '';
			let inputTokens: number | null = null;
			let outputTokens: number | null = null;
			let errorMessage = 'The response could not be completed. You can try again.';
			let timedOut = false;
			let memoryProposals: z.infer<typeof memoryProposalSchema>[] = [];
			const timeout = setTimeout(() => { timedOut = true; abortController.abort(); }, 60000);
			try {
				const [consent, history] = await Promise.all([
					supabase.from('ai_mentor_consents').select('accepted_at').maybeSingle(),
					supabase.from('ai_mentor_messages')
						.select('turn_id, role, content, created_at, id')
						.eq('conversation_id', conversationId)
						.order('created_at', { ascending: false }).order('id', { ascending: false }).limit(41),
				]);
				if (consent.error || history.error) throw new Error('Context retrieval failed.');
				if (!consent.data) {
					errorMessage = 'Provider consent was withdrawn. No new response was requested.';
					throw new Error('Consent withdrawn.');
				}
				if (abortController.signal.aborted) throw new Error('Request cancelled.');
				const context = await buildMentorContext({
					userId: user.id,
					currentPath,
					question: message,
				});
				const contextText = formatMentorContext(context.entries);
				const turnIds = [...new Set(history.data.map((item) => item.turn_id))];
				const turns = await supabase.from('ai_mentor_turns').select('id, status')
					.in('id', turnIds);
				if (turns.error) throw new Error('Turn retrieval failed.');
				const completed = new Set(turns.data.filter((turn) => turn.status === 'completed').map((turn) => turn.id));
				const current = history.data.find((item) => item.turn_id === turnId && item.role === 'user');
				if (!current) throw new Error('Reserved message is unavailable.');
				const messages: Anthropic.Messages.MessageParam[] = [];
				let remaining = 24000 - current.content.length - contextText.length;
				for (const item of history.data) {
					if (item.turn_id === turnId || !completed.has(item.turn_id) || item.created_at >= current.created_at) continue;
					if (remaining <= 0) break;
					const content = item.content.slice(0, remaining);
					if (!content) continue;
					messages.unshift({ role: item.role, content });
					remaining -= content.length;
				}
				while (messages[0]?.role === 'assistant') messages.shift();
				messages.push({
					role: 'user',
					content: contextText ? `${contextText}\n\nCurrent user message:\n${current.content}` : current.content,
				});
				const provider = streamMentorResponse(config.model, messages, abortController.signal, context.allowMemoryProposals);
				for await (const event of provider) {
					if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
						responseText += event.delta.text;
						if (responseText.length > 32000) {
							abortController.abort();
							throw new Error('Response exceeded the permitted length.');
						}
						send({ type: 'delta', text: event.delta.text });
					}
				}
				const final = await provider.finalMessage();
				inputTokens = final.usage.input_tokens;
				outputTokens = final.usage.output_tokens;
				memoryProposals = context.allowMemoryProposals ? final.content
					.filter((block): block is Anthropic.Messages.ToolUseBlock => block.type === 'tool_use' && block.name === 'propose_memory')
					.map((block) => memoryProposalSchema.safeParse(block.input))
					.filter((proposal): proposal is { success: true; data: z.infer<typeof memoryProposalSchema> } => proposal.success)
					.map((proposal) => proposal.data)
					.slice(0, 3) : [];
				if (!responseText.trim()) throw new Error('The provider returned an empty response.');
				status = 'completed';
			} catch {
				if (abortController.signal.aborted && !timedOut) {
					status = 'cancelled';
					errorMessage = 'Generation stopped. This attempt counts toward your daily limit.';
				} else if (timedOut) {
					errorMessage = 'The AI Mentor timed out. You can try again.';
				}
				console.error('AI Mentor generation did not complete', { status, timedOut });
			} finally {
				clearTimeout(timeout);
				request.signal.removeEventListener('abort', onAbort);
				const cost = config.prices && inputTokens !== null && outputTokens !== null
					? (inputTokens * config.prices.input + outputTokens * config.prices.output) / 1000000
					: null;
				try {
					const { data, error } = await admin.rpc('finish_ai_mentor_turn', {
						p_user_id: user.id, p_turn_id: turnId, p_status: status,
						p_content: status === 'completed' ? responseText : null,
						p_model: config.model, p_input_tokens: inputTokens, p_output_tokens: outputTokens,
						p_latency_ms: Math.max(0, Math.min(Date.now() - started, 2147483647)),
						p_estimated_cost_usd: cost,
					});
					if (error || data !== status) throw new Error('Finalization failed.');
					if (status === 'completed') {
						for (const proposal of memoryProposals) {
							send({
								type: 'memory_proposal',
								category: proposal.category,
								content: proposal.content,
								sourceConversationId: conversationId,
							});
						}
						send({ type: 'completed' });
					}
					else send({ type: 'error', message: errorMessage });
				} catch {
					console.error('AI Mentor finalization failed');
					send({ type: 'error', message: 'The response could not be saved. Refresh the conversation before trying again.' });
				}
				if (!disconnected) controller.close();
			}
		},
		cancel() {
			disconnected = true;
			abortController.abort();
		},
	});
	return new Response(stream, {
		headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no' },
	});
}
