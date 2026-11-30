/**
 * .agents/scripts/shadow-claw-draw-fs/read-workspace-file.js
 */

/** @import { WorkspaceFileReadResult } from "shadow-claw/utils/workspace-fs" */
/** @import { DrawFileClassification } from "../types.js" */

import {
  DEFAULT_GROUP_ID,
  readWorkspaceFile as readSharedWorkspaceFile,
} from "shadow-claw/utils/workspace-fs";
import { classifyDrawFile } from "./classify-draw-file.js";

/**
 * Reads a Draw workspace file from OPFS/mock storage with format classification.
 * @param {string | undefined} groupId
 * @param {string} filename
 * @returns {Promise<WorkspaceFileReadResult & Partial<DrawFileClassification>>}
 */
export async function readWorkspaceFile(groupId = DEFAULT_GROUP_ID, filename) {
  return await readSharedWorkspaceFile(groupId, filename, {
    classify: classifyDrawFile,
  });
}
