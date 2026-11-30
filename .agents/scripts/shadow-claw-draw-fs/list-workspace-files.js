/**
 * .agents/scripts/shadow-claw-draw-fs/list-workspace-files.js
 */

/** @import { WorkspaceFileEntry } from "shadow-claw/utils/workspace-fs" */
/** @import { DrawFileClassification } from "../types.js" */

import {
  DEFAULT_GROUP_ID,
  listWorkspaceFiles as listSharedWorkspaceFiles,
} from "shadow-claw/utils/workspace-fs";
import { classifyDrawFile } from "./classify-draw-file.js";

/**
 * Lists Draw workspace files for a conversation group with classification metadata.
 * @param {string} [groupId=DEFAULT_GROUP_ID]
 * @returns {Promise<Array<WorkspaceFileEntry & Partial<DrawFileClassification>>>}
 */
export async function listWorkspaceFiles(groupId = DEFAULT_GROUP_ID) {
  return await listSharedWorkspaceFiles(groupId, {
    classify: classifyDrawFile,
  });
}
