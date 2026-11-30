/**
 * .agents/scripts/shadow-claw-draw-fs/save-workspace-file.js
 */

/** @import { WorkspaceFileSaveResult } from "shadow-claw/utils/workspace-fs" */

import {
  DEFAULT_GROUP_ID,
  saveWorkspaceFile as saveSharedWorkspaceFile,
} from "shadow-claw/utils/workspace-fs";

/**
 * Saves a Draw file payload into the workspace OPFS store and emits `scdraw-workspace-changed`.
 * @param {string | undefined} groupId
 * @param {string} filename
 * @param {unknown} content
 * @returns {Promise<WorkspaceFileSaveResult>}
 */
export async function saveWorkspaceFile(
  groupId = DEFAULT_GROUP_ID,
  filename,
  content,
) {
  return await saveSharedWorkspaceFile(groupId, filename, content, {
    eventName: "scdraw-workspace-changed",
  });
}
