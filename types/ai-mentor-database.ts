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
		};
		Enums: Record<string, never>;
		CompositeTypes: Record<string, never>;
	};
};

export type MentorConversation = Conversation;
export type MentorMessage = Message;
