import type { HookCallbackMatcher } from '@anthropic-ai/claude-agent-sdk';

import type { SubagentRuntimeState } from '../../../core/runtime/types';

export type SubagentHookState = SubagentRuntimeState;

const STOP_BLOCK_REASON = 'Background subagents are still running. Use `TaskOutput task_id="..." block=true` to wait for their results before ending your turn.';

// Used when `TaskOutput` is not actually exposed to the model in the current
// query (e.g. restricted via allowedTools/disallowedTools). Telling the model
// to call a tool it doesn't have access to leaves it with nothing actionable
// to do and just repeats the block every turn — so this guidance deliberately
// doesn't name a specific tool.
const STOP_BLOCK_REASON_NO_TASK_OUTPUT = 'Background subagents are still running. Do not end your turn yet — wait for them to finish, then continue.';

export function createStopSubagentHook(
  getState: () => SubagentHookState
): HookCallbackMatcher {
  return {
    hooks: [
      async () => {
        let state: SubagentHookState;
        try {
          state = getState();
        } catch {
          // Provider failed — assume subagents are running to be safe
          state = { hasRunning: true };
        }

        if (!state.hasRunning) {
          return {};
        }

        const reason = state.taskOutputAvailable === false
          ? STOP_BLOCK_REASON_NO_TASK_OUTPUT
          : STOP_BLOCK_REASON;

        return { decision: 'block' as const, reason };
      },
    ],
  };
}
