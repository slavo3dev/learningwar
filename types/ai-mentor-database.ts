export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Conversation = {
	id: string;
	user_id: string;
	title: string;
	created_at: string;
	updated_at: string;
};

type Message = {
	id: string;
	conversation_id: string;
	user_id: string;
	turn_id: string;
	role: 'user' | 'assistant';
	content: string;
	created_at: string;
};

type Turn = {
	id: string;
	user_id: string;
	conversation_id: string;
	status: 'pending' | 'completed' | 'failed' | 'cancelled';
	model: string | null;
	input_tokens: number | null;
	output_tokens: number | null;
	latency_ms: number | null;
	estimated_cost_usd: number | null;
	created_at: string;
	finished_at: string | null;
};

export type MentorMemoryCategory =
	| 'personal_objective'
	| 'professional_objective'
	| 'learning_interest'
	| 'existing_knowledge'
	| 'experience_level'
	| 'learning_method'
	| 'availability'
	| 'learning_constraint'
	| 'important_decision'
	| 'knowledge_gap'
	| 'long_term_ambition'
	| 'preference';

export type MentorThoughtCategory =
	| 'thought'
	| 'question'
	| 'idea'
	| 'discovery'
	| 'learning_interest'
	| 'knowledge_gap'
	| 'project_idea'
	| 'reflection'
	| 'future_topic'
	| 'other';

export type LearningProfile = {
	user_id: string;
	primary_objective: string | null;
	experience_level: 'beginner' | 'intermediate' | 'advanced' | null;
	learning_interests: string[];
	preferred_methods: string[];
	daily_available_minutes: number | null;
	preferred_session_minutes: number | null;
	professional_ambitions: string | null;
	knowledge_gaps: string | null;
	preferred_formats: string[];
	learning_constraints: string | null;
	desired_curriculum_duration_days: number | null;
	memory_context_enabled: boolean;
	memory_proposals_enabled: boolean;
	updated_at: string;
};

export type MentorMemory = {
	id: string;
	user_id: string;
	category: MentorMemoryCategory;
	content: string;
	source_conversation_id: string | null;
	confirmation_status: 'confirmed';
	confirmed_at: string;
	created_at: string;
	updated_at: string;
};

export type MentorThought = {
	id: string;
	user_id: string;
	title: string;
	category: MentorThoughtCategory;
	content: string;
	tags: string[];
	source_conversation_id: string | null;
	challenge_id: string | null;
	allow_context: boolean;
	created_at: string;
	updated_at: string;
};

type ReadOnlyTable<Row> = {
	Row: Row;
	Insert: never;
	Update: never;
	Relationships: [];
};

export type MentorDatabase = {
	public: {
		Tables: {
			ai_mentor_conversations: ReadOnlyTable<Conversation>;
			ai_mentor_messages: ReadOnlyTable<Message>;
			ai_mentor_turns: ReadOnlyTable<Turn>;
			ai_mentor_consents: ReadOnlyTable<{ user_id: string; accepted_at: string }>;
			ai_mentor_learning_profiles: ReadOnlyTable<LearningProfile>;
			ai_mentor_memories: ReadOnlyTable<MentorMemory>;
			ai_mentor_thoughts: ReadOnlyTable<MentorThought>;
		};
		Views: Record<string, never>;
		Functions: {
			accept_ai_mentor_consent: { Args: Record<string, never>; Returns: undefined };
			revoke_ai_mentor_consent: { Args: Record<string, never>; Returns: undefined };
			create_ai_mentor_conversation: { Args: { p_id: string; p_title: string }; Returns: string };
			rename_ai_mentor_conversation: { Args: { p_id: string; p_title: string }; Returns: undefined };
			delete_ai_mentor_conversation: { Args: { p_id: string }; Returns: boolean };
			begin_ai_mentor_turn: {
				Args: { p_conversation_id: string; p_turn_id: string; p_message: string };
				Returns: boolean;
			};
			get_ai_mentor_quota: {
				Args: Record<string, never>;
				Returns: { daily_limit: number; used: number; remaining: number; resets_at: string }[];
			};
			finish_ai_mentor_turn: {
				Args: {
					p_user_id: string;
					p_turn_id: string;
					p_status: 'completed' | 'failed' | 'cancelled';
					p_content: string | null;
					p_model: string;
					p_input_tokens: number | null;
					p_output_tokens: number | null;
					p_latency_ms: number;
					p_estimated_cost_usd: number | null;
				};
				Returns: string;
			};
			manage_ai_mentor_data: {
				Args: { p_request_id: string; p_action: string; p_payload: Json };
				Returns: Json;
			};
		};
		Enums: Record<string, never>;
		CompositeTypes: Record<string, never>;
	};
};

export type MentorConversation = Conversation;
export type MentorMessage = Message;
