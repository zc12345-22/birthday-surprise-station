export function createFakeStorage() {
  const objects = new Map();
  return {
    objects,
    async upload(objectPath, bytes, options = {}) {
      if (objects.has(objectPath) && !options.upsert) throw new Error("object already exists");
      const buf = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
      objects.set(objectPath, buf);
      return { path: objectPath, size: buf.byteLength };
    },
    async download(objectPath) {
      if (!objects.has(objectPath)) throw new Error("object not found");
      const buf = objects.get(objectPath);
      return new Response(buf, {
        status: 200,
        headers: {
          "content-type": "application/json; charset=utf-8",
          "content-length": String(buf.byteLength),
        },
      });
    },
    async remove(paths) {
      for (const p of paths) objects.delete(p);
      return { removed: paths.length };
    },
    async list(prefix, options = {}) {
      const limit = options.limit || 100;
      const offset = options.offset || 0;
      const keys = Array.from(objects.keys()).filter((k) => k.startsWith(prefix)).sort();
      return keys.slice(offset, offset + limit).map((name) => ({ name, size: objects.get(name).byteLength }));
    },
  };
}
