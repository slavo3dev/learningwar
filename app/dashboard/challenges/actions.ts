"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  challengeCreationSchema,
  challengeGenerationSchema,
  challengeStatusSchema,
  challengeTaskSchema,
} from "@/lib/challengeValidation";
import type { Database } from "@/types/challenge-database";
import { z } from "zod";

type Functions = Database["public"]["Functions"];
type TaskFunction = Functions["record_challenge_task"];
type ChallengeDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Functions"> & {
    Functions: Omit<Functions, "record_challenge_task"> & {
      record_challenge_task: Omit<TaskFunction, "Args"> & {
        Args: Omit<TaskFunction["Args"], "p_actual_minutes"> & {
          p_actual_minutes: number | null;
        };
      };
    };
  };
};

async function authenticatedClient() {
  const supabase = await createServerSupabaseClient<ChallengeDatabase>();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { error: "Please sign in to manage challenges." } as const;
  return { supabase } as const;
}

function operationError(operation: string, code: string) {
  console.error("Challenge operation failed", { operation, code });
  if (code === "P0002") return { error: "Challenge, routine, or task was not found." };
  if (code === "22023" || code === "23514" || code === "22007" || code === "22008") {
    return { error: "This change is invalid or conflicts with the challenge's current state." };
  }
  return { error: "Unable to update your challenge. Please check your input and try again." };
}

export async function createChallenge(input: unknown) {
  const parsed = challengeCreationSchema.safeParse(input);
  if (!parsed.success) return { error: "Check the challenge details and try again." };
  const access = await authenticatedClient();
  if ("error" in access) return { error: access.error };
  const { data, error } = await access.supabase.rpc("create_challenge", {
    p_idempotency_key: parsed.data.idempotencyKey,
    p_payload: parsed.data.payload,
  });
  if (error) return operationError("create", error.code);
  revalidatePath("/dashboard", "layout");
  return { challengeId: data };
}

export async function setChallengeStatus(input: unknown) {
  const parsed = challengeStatusSchema.safeParse(input);
  if (!parsed.success) return { error: "Check the challenge status and try again." };
  const access = await authenticatedClient();
  if ("error" in access) return { error: access.error };
  const { data, error } = await access.supabase.rpc("set_challenge_status", {
    p_challenge_id: parsed.data.challengeId,
    p_idempotency_key: parsed.data.idempotencyKey,
    p_status: parsed.data.status,
  });
  if (error) return operationError("status", error.code);
  revalidatePath("/dashboard", "layout");
  return { event: data };
}

export async function generateChallengeTasks(input: unknown) {
  const parsed = challengeGenerationSchema.safeParse(input);
  if (!parsed.success) return { error: "Check the task generation dates and try again." };
  const access = await authenticatedClient();
  if ("error" in access) return { error: access.error };
  const { data, error } = await access.supabase.rpc("generate_challenge_tasks", {
    p_routine_id: parsed.data.routineId,
    p_start_date: parsed.data.startDate,
    p_end_date: parsed.data.endDate,
  });
  if (error) return operationError("generate", error.code);
  revalidatePath("/dashboard", "layout");
  return { generated: data };
}

export async function generateChallengeSchedule(input: unknown) {
  const parsed = z.object({
    challengeId: z.uuid(),
    startDate: z.iso.date(),
    endDate: z.iso.date(),
  }).safeParse(input);
  if (!parsed.success) return { error: "Check the schedule dates and try again." };
  const { challengeId, startDate, endDate } = parsed.data;
  const window = challengeGenerationSchema.safeParse({
    routineId: challengeId, startDate, endDate,
  });
  if (!window.success) return { error: "Generate at most 366 days at a time." };
  const access = await authenticatedClient();
  if ("error" in access) return { error: access.error };
  const challenge = await access.supabase.from("challenges").select("id")
    .eq("id", challengeId).maybeSingle();
  if (challenge.error) return operationError("read", challenge.error.code);
  if (!challenge.data) return { error: "Challenge not found." };
  const routines = await access.supabase.from("challenge_routines").select("id")
    .eq("challenge_id", challengeId);
  if (routines.error) return operationError("read", routines.error.code);
  let generated = 0;
  for (const routine of routines.data) {
    const result = await access.supabase.rpc("generate_challenge_tasks", {
      p_routine_id: routine.id, p_start_date: startDate, p_end_date: endDate,
    });
    if (result.error) {
      revalidatePath("/dashboard", "layout");
      return operationError("generate", result.error.code);
    }
    generated += result.data;
  }
  revalidatePath("/dashboard", "layout");
  return { generated };
}

export async function recordChallengeTask(input: unknown) {
  const parsed = challengeTaskSchema.safeParse(input);
  if (!parsed.success) return { error: "Check the task details and try again." };
  const access = await authenticatedClient();
  if ("error" in access) return { error: access.error };
  const { data, error } = await access.supabase.rpc("record_challenge_task", {
    p_task_id: parsed.data.taskId,
    p_idempotency_key: parsed.data.idempotencyKey,
    p_status: parsed.data.status,
    p_assigned_date: parsed.data.assignedDate,
    p_actual_minutes: parsed.data.actualMinutes,
  });
  if (error) return operationError("task", error.code);
  revalidatePath("/dashboard", "layout");
  return { event: data };
}
