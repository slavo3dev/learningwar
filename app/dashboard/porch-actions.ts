'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@/lib';
import type { Database, PorchFeedPost, ReactionType } from '@/types/database';

type PorchPostInsert = Database['public']['Tables']['porch_posts']['Insert'];
type PorchPostUpdate = Database['public']['Tables']['porch_posts']['Update'];
type PorchCommentInsert =
	Database['public']['Tables']['porch_comments']['Insert'];
type PorchLikeInsert = Database['public']['Tables']['porch_likes']['Insert'];
type PorchLikeUpdate = Database['public']['Tables']['porch_likes']['Update'];

const PAGE_SIZE = 20;

const PORCH_FEED_SELECT = `
  id, user_id, what_learned, challenges, tomorrow, mood, is_public, post_date, created_at, updated_at,
  author:profiles ( username, full_name, avatar_url, role, email, show_email, streaks ( current_streak ) ),
  comments:porch_comments ( id, post_id, author_id, content, created_at, author:profiles ( username, full_name ) ),
  likes:porch_likes ( id, post_id, user_id, reaction_type )
`;

export async function createPost(formData: FormData) {
	const what_learned = (formData.get('what_learned') as string)?.trim();
	if (!what_learned) return { error: 'What you learned cannot be empty' };

	const challenges = (formData.get('challenges') as string)?.trim() || null;
	const tomorrow = (formData.get('tomorrow') as string)?.trim() || null;
	const moodRaw = formData.get('mood') as string;
	const mood = moodRaw ? Number(moodRaw) : null;
	const is_public = formData.get('is_public') === 'on';

	const supabase = await createServerSupabaseClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) return { error: 'Not authenticated' };

	const payload: PorchPostInsert = {
		user_id: user.id,
		what_learned,
		challenges,
		tomorrow,
		mood,
		is_public,
		post_date: new Date().toISOString().slice(0, 10),
	};

	const { error } = await supabase
		.from('porch_posts')
		.upsert(payload, { onConflict: 'user_id,post_date' });

	if (error) return { error: error.message };

	revalidatePath('/dashboard', 'layout');
	return { success: true };
}

export async function updatePost(postId: string, formData: FormData) {
	const what_learned = (formData.get('what_learned') as string)?.trim();
	if (!what_learned) return { error: 'What you learned cannot be empty' };

	const challenges = (formData.get('challenges') as string)?.trim() || null;
	const tomorrow = (formData.get('tomorrow') as string)?.trim() || null;

	const supabase = await createServerSupabaseClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) return { error: 'Not authenticated' };

	const { data: existing } = await supabase
		.from('porch_posts')
		.select('user_id')
		.eq('id', postId)
		.single();

	if (existing?.user_id !== user.id) {
		return { error: 'You can only edit your own posts' };
	}

	const payload: PorchPostUpdate = { what_learned, challenges, tomorrow };

	const { error } = await supabase
		.from('porch_posts')
		.update(payload)
		.eq('id', postId);

	if (error) return { error: error.message };

	revalidatePath('/dashboard', 'layout');
	return { success: true };
}

export async function deletePost(postId: string) {
	const supabase = await createServerSupabaseClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) return { error: 'Not authenticated' };

	const { data: existing } = await supabase
		.from('porch_posts')
		.select('user_id')
		.eq('id', postId)
		.single();

	if (existing?.user_id !== user.id) {
		return { error: 'You can only delete your own posts' };
	}

	const { error } = await supabase
		.from('porch_posts')
		.delete()
		.eq('id', postId);

	if (error) return { error: error.message };

	revalidatePath('/dashboard', 'layout');
	return { success: true };
}

export async function createComment(postId: string, formData: FormData) {
	const content = (formData.get('content') as string)?.trim();
	if (!content) return { error: 'Comment cannot be empty' };

	const supabase = await createServerSupabaseClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) return { error: 'Not authenticated' };

	const { data: post } = await supabase
		.from('porch_posts')
		.select('user_id')
		.eq('id', postId)
		.single();

	if (post?.user_id === user.id) {
		return { error: 'You cannot comment on your own post' };
	}

	const payload: PorchCommentInsert = {
		post_id: postId,
		author_id: user.id,
		content,
	};

	const { error } = await supabase.from('porch_comments').insert(payload);

	if (error) return { error: error.message };

	revalidatePath('/dashboard', 'layout');
	return { success: true };
}

export async function updateComment(commentId: string, content: string) {
	const trimmed = content.trim();
	if (!trimmed) return { error: 'Comment cannot be empty' };
	if (trimmed.length > 300) return { error: 'Comment too long (max 300 characters)' };

	const supabase = await createServerSupabaseClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) return { error: 'Not authenticated' };

	const { data: existing } = await supabase
		.from('porch_comments')
		.select('author_id')
		.eq('id', commentId)
		.single();

	if (!existing) return { error: 'Comment not found' };
	if (existing.author_id !== user.id)
		return { error: 'You can only edit your own comments' };

	const { error } = await supabase
		.from('porch_comments')
		.update({ content: trimmed })
		.eq('id', commentId);

	if (error) return { error: error.message };

	revalidatePath('/dashboard', 'layout');
	return { success: true };
}

export async function deleteComment(commentId: string) {
	const supabase = await createServerSupabaseClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) return { error: 'Not authenticated' };

	const { data: existing } = await supabase
		.from('porch_comments')
		.select('author_id')
		.eq('id', commentId)
		.single();

	if (!existing) return { error: 'Comment not found' };
	if (existing.author_id !== user.id)
		return { error: 'You can only delete your own comments' };

	const { error } = await supabase
		.from('porch_comments')
		.delete()
		.eq('id', commentId);

	if (error) return { error: error.message };

	revalidatePath('/dashboard', 'layout');
	return { success: true };
}

export async function toggleLike(postId: string, reaction: ReactionType) {
	const supabase = await createServerSupabaseClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) return { error: 'Not authenticated' };

	const { data: post } = await supabase
		.from('porch_posts')
		.select('user_id')
		.eq('id', postId)
		.single();

	if (post?.user_id === user.id) {
		return { error: 'You cannot react to your own post' };
	}

	const { data: existing } = await supabase
		.from('porch_likes')
		.select('id, reaction_type')
		.eq('post_id', postId)
		.eq('user_id', user.id)
		.maybeSingle();

	if (existing && existing.reaction_type === reaction) {
		await supabase.from('porch_likes').delete().eq('id', existing.id);
	} else if (existing) {
		const update: PorchLikeUpdate = { reaction_type: reaction };
		await supabase.from('porch_likes').update(update).eq('id', existing.id);
	} else {
		const payload: PorchLikeInsert = {
			post_id: postId,
			user_id: user.id,
			reaction_type: reaction,
		};
		await supabase.from('porch_likes').insert(payload);
	}

	revalidatePath('/dashboard', 'layout');
	return { success: true };
}

export async function getPost(postId: string): Promise<PorchFeedPost | null> {
	const supabase = await createServerSupabaseClient();
	const { data, error } = await supabase
		.from('porch_posts')
		.select(PORCH_FEED_SELECT)
		.eq('id', postId)
		.single();

	if (error || !data) return null;
	return data as unknown as PorchFeedPost;
}

export async function getMorePosts(offset: number) {
	const supabase = await createServerSupabaseClient();

	const { data, error } = await supabase
		.from('porch_posts')
		.select(PORCH_FEED_SELECT)
		.eq('is_public', true)
		.order('created_at', { ascending: false })
		.range(offset, offset + PAGE_SIZE - 1);

	if (error) return { posts: [] as PorchFeedPost[], hasMore: false };

	return {
		posts: (data ?? []) as unknown as PorchFeedPost[],
		hasMore: (data?.length ?? 0) === PAGE_SIZE,
	};
}

export async function getFilteredPosts({
	offset,
	filter,
	search,
}: {
	offset: number;
	filter: 'all' | 'mine';
	search: string;
}) {
	const supabase = await createServerSupabaseClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) return { posts: [] as PorchFeedPost[], hasMore: false };

	let query = supabase
		.from('porch_posts')
		.select(PORCH_FEED_SELECT)
		.order('created_at', { ascending: false })
		.range(offset, offset + PAGE_SIZE - 1);

	query =
		filter === 'mine'
			? query.eq('user_id', user.id)
			: query.eq('is_public', true);

	if (search.trim()) {
		const { data: matchedProfiles } = await supabase
			.from('profiles')
			.select('id')
			.or(`username.ilike.%${search}%,full_name.ilike.%${search}%`);

		const ids = (matchedProfiles ?? []).map((p) => p.id);
		if (ids.length === 0)
			return { posts: [] as PorchFeedPost[], hasMore: false };
		query = query.in('user_id', ids);
	}

	const { data, error } = await query;
	if (error) return { posts: [] as PorchFeedPost[], hasMore: false };

	return {
		posts: (data ?? []) as unknown as PorchFeedPost[],
		hasMore: (data?.length ?? 0) === PAGE_SIZE,
	};
}
