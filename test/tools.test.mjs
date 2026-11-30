import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { TOOLS } from "../bin/tool-manifest.mjs";
const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const TOOLS_DIR = resolve(ROOT, ".agents/tools");

test("Tools: all 36 declarative tools exist on disk, match manifest, and start with scdraw_", () => {
  const expectedTools = [
    "scdraw_get_status",
    "scdraw_new_vector",
    "scdraw_get_vector",
    "scdraw_import_svg",
    "scdraw_export_svg",
    "scdraw_add_shape",
    "scdraw_update_element",
    "scdraw_delete_elements",
    "scdraw_manage_layer",
    "scdraw_transform_elements",
    "scdraw_undo",
    "scdraw_redo",
    "scdraw_save_file",
    "scdraw_load_file",
    "scdraw_list_files",
    "scdraw_new_bitmap",
    "scdraw_get_bitmap_status",
    "scdraw_bitmap_draw_stroke",
    "scdraw_bitmap_fill",
    "scdraw_bitmap_set_filter",
    "scdraw_bitmap_transform",
    "scdraw_bitmap_manage_layer",
    "scdraw_bitmap_selection",
    "scdraw_export_png",
    "scdraw_rasterize_vector_to_bitmap",
    "scdraw_embed_bitmap_in_vector",
    "scdraw_new_animation",
    "scdraw_get_animation_status",
    "scdraw_animation_manage_frame",
    "scdraw_animation_tween",
    "scdraw_animation_trim",
    "scdraw_animation_playback",
    "scdraw_animation_capture_studio",
    "scdraw_animation_rasterize_to_bitmap",
    "scdraw_export_animated_svg",
    "scdraw_export_animation",
  ];

  for (const name of expectedTools) {
    assert.ok(
      TOOLS.some((t) => t.name === name),
      `TOOLS manifest must include ${name}`,
    );
  }

  for (const tool of TOOLS) {
    const filePath = resolve(TOOLS_DIR, `${tool.name}.json`);
    assert.ok(existsSync(filePath), `Tool file must exist: ${tool.name}.json`);

    const content = JSON.parse(readFileSync(filePath, "utf8"));
    assert.equal(content.name, tool.name);
    assert.ok(tool.name.startsWith("scdraw_"));
    assert.equal(content.description, tool.description);
    assert.deepEqual(content.input_schema, tool.input_schema);
    assert.deepEqual(content.annotations, tool.annotations);
    assert.ok(content.execution?.code.includes("scdraw-commands"));
  }
});

test("Tools: execution code parses cleanly inside sandboxed-eval scope", () => {
  for (const tool of TOOLS) {
    const wrapper = `
      (async function() {
        const $PIPE_DATA = "{}";
        const data = $PIPE_DATA;
        let input;
        try {
          input = typeof data === "string" && data ? JSON.parse(data) : (data ?? {});
        } catch (_) {
          input = data ?? {};
        }

        ${tool.execution.code}
      });
    `;

    assert.doesNotThrow(
      () => new Function(wrapper),
      `Tool ${tool.name} failed sandboxed-eval syntax check`,
    );
  }
});
