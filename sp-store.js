const Store = {
  user() { return K.user },
  published() { return K.pub },
  live() { return K.pub ? K.pub.content : PICK(clone(D)) },
  draft() { return K.draft ? clone(K.draft) : clone(this.live()) },
  save(c) { K.draft = clone(c); LS.set("sublime.draft", c); pushDraft(); render.top() },
  changes() { return diff(this.live(), this.draft()) },
  async publish() {
    const c = this.draft(), ch = this.changes(), by = K.user.name, at = Date.now();
    try {
      const now = await gql(`{ shop { metafield(namespace: "${SP.ns}", key: "content") { value } } }`), cur = jparse(now.shop.metafield && now.shop.metafield.value);
      if (cur && K.pub && cur.version > K.pub.version) { toast("A newer version was published from another computer. Close and reopen Studio, then try again.", 7000); return false }
      const v = (K.pub ? K.pub.version : 0) + 1, rec = { version: v, at, by, summary: ch.list, content: c };
      const older = K.hist.filter(h => h.version !== v).slice(0, 9);
      while (older.length && new TextEncoder().encode(JSON.stringify(older)).length > 120000) older.pop(); // Shopify keeps up to 128 KB per field
      clearTimeout(draftT); await draftP;
      await setMeta([{ key: "content", value: rec }, { key: "history", value: older }, { key: "draft", value: null }]);
      K.pub = rec; K.hist = [{ ...rec }, ...older]; K.draft = null;
    } catch (e) { toast("Publishing failed: " + e.message, 6000); return false }
    try { localStorage.removeItem("sublime.draft") } catch {}
    return true;
  },
  async discard() { K.draft = null; try { localStorage.removeItem("sublime.draft") } catch {} await flushDraft() },
  history() { return K.hist },
  media() { return K.media },
  async addMedia(m) {
    const slug = (m.name || "photo").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "photo", file = `studio-${slug}-${m.id}.webp`;
    try {
      const blob = await (await fetch(m.src)).blob();
      const st = ue((await gql(`mutation($i: [StagedUploadInput!]!) { stagedUploadsCreate(input: $i) { stagedTargets { url resourceUrl parameters { name value } } userErrors { field message } } }`,
        { i: [{ filename: file, mimeType: blob.type || "image/webp", httpMethod: "POST", resource: "IMAGE", fileSize: String(blob.size) }] })).stagedUploadsCreate).stagedTargets[0];
      const fd = new FormData(); st.parameters.forEach(p => fd.append(p.name, p.value)); fd.append("file", blob, file);
      const up = await fetch(st.url, { method: "POST", body: fd }); if (!up.ok) throw new Error("the upload was refused (" + up.status + ")");
      let f = ue((await gql(`mutation($f: [FileCreateInput!]!) { fileCreate(files: $f) { files { id alt createdAt fileStatus ... on MediaImage { image { url } } } userErrors { field message } } }`,
        { f: [{ originalSource: st.resourceUrl, contentType: "IMAGE", alt: MEDIA_ALT + (m.name || slug) }] })).fileCreate).files[0];
      for (let i = 0; i < 30 && !(f.image && f.image.url); i++) { // Shopify takes a few seconds to process a new photo
        if (f.fileStatus === "FAILED") throw new Error("Shopify couldn't process this photo");
        await new Promise(r => setTimeout(r, 1000));
        f = (await gql(`query($id: ID!) { node(id: $id) { ... on MediaImage { id alt createdAt fileStatus image { url } } } }`, { id: f.id })).node || f;
      }
      if (!(f.image && f.image.url)) throw new Error("Shopify is still processing it. Try again in a minute");
      K.local[f.image.url] = m.src; // shows straight away while Shopify's CDN warms up
      Object.assign(m, toMedia(f)); K.media.unshift(m); return true;
    } catch (e) { toast("Upload failed: " + e.message, 5000); return false }
  },
  async removeMedia(id) {
    try { ue((await gql(`mutation($ids: [ID!]!) { fileDelete(fileIds: $ids) { userErrors { field message } } }`, { ids: [id] })).fileDelete); K.media = K.media.filter(x => x.id !== id) }
    catch (e) { toast("Couldn't delete: " + e.message) }
  }
};
