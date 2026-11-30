/**
 * Shared in-memory mock of the Origin Private File System (OPFS) directory tree
 * for ShadowClaw Draw unit and integration tests.
 *
 * @returns {{ root: any, files: Map<string, Uint8Array> }}
 */
export function createMockOpfsRoot() {
  const files = new Map();
  const makeDir = (prefix = "") => ({
    kind: "directory",
    name: prefix.replace(/\/$/, "").split("/").pop() || "",
    async getDirectoryHandle(name) {
      return makeDir(`${prefix}${name}/`);
    },
    async getFileHandle(name, opts) {
      const key = `${prefix}${name}`;
      if (!files.has(key) && !opts?.create) {
        throw new Error(`NotFoundError: ${key}`);
      }
      if (!files.has(key)) files.set(key, new Uint8Array(0));
      return {
        kind: "file",
        name,
        async getFile() {
          const data = files.get(key) || new Uint8Array(0);
          return new Blob([new Uint8Array(data)]);
        },
        async createWritable() {
          let buf = new Uint8Array(0);
          return {
            async write(chunk) {
              if (typeof chunk === "string") {
                buf = new TextEncoder().encode(chunk);
              } else if (chunk instanceof Blob) {
                buf = new Uint8Array(await chunk.arrayBuffer());
              } else if (chunk instanceof Uint8Array) {
                buf = new Uint8Array(chunk);
              } else if (chunk instanceof ArrayBuffer) {
                buf = new Uint8Array(chunk);
              } else if (chunk?.buffer) {
                buf = new Uint8Array(
                  chunk.buffer,
                  chunk.byteOffset || 0,
                  chunk.byteLength ?? chunk.buffer.byteLength,
                );
              }
            },
            async close() {
              files.set(key, buf);
            },
          };
        },
      };
    },
    async removeEntry(name) {
      const key = `${prefix}${name}`;
      const dirPrefix = `${key}/`;
      let removed = files.delete(key);
      for (const k of [...files.keys()]) {
        if (k.startsWith(dirPrefix)) {
          files.delete(k);
          removed = true;
        }
      }
      if (!removed) {
        throw new Error(`NotFoundError: ${key}`);
      }
    },
    async *entries() {
      const seenDirs = new Set();
      for (const key of files.keys()) {
        if (key.startsWith(prefix)) {
          const rest = key.slice(prefix.length);
          const slashIdx = rest.indexOf("/");
          if (slashIdx === -1) {
            yield [rest, { kind: "file", name: rest }];
          } else {
            const dirName = rest.slice(0, slashIdx);
            if (!seenDirs.has(dirName)) {
              seenDirs.add(dirName);
              yield [dirName, makeDir(`${prefix}${dirName}/`)];
            }
          }
        }
      }
    },
    async *values() {
      for await (const [, handle] of this.entries()) {
        yield handle;
      }
    },
  });
  return { root: makeDir(), files };
}
