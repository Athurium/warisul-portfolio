// Pure-JS inference for the QuickDraw CNN (no framework needed).
(function (root) {
  function b64ToBytes(b64) {
    if (typeof atob === 'function') {
      const s = atob(b64); const a = new Int8Array(s.length);
      for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) << 24 >> 24;
      return a;
    }
    return new Int8Array(Buffer.from(b64, 'base64').buffer.slice(0));
  }
  function b64ToF32(b64) {
    let buf;
    if (typeof atob === 'function') {
      const s = atob(b64); buf = new ArrayBuffer(s.length);
      const v = new Uint8Array(buf); for (let i = 0; i < s.length; i++) v[i] = s.charCodeAt(i);
    } else { const nb = Buffer.from(b64, 'base64'); buf = nb.buffer.slice(nb.byteOffset, nb.byteOffset + nb.length); }
    return new Float32Array(buf);
  }
  function loadModel(json) {
    const L = {};
    for (const name of ['c1', 'c2', 'c3', 'd1', 'd2']) {
      const l = json.layers[name];
      const q = b64ToBytes(l.w); const w = new Float32Array(q.length);
      for (let i = 0; i < q.length; i++) w[i] = q[i] * l.scale;
      L[name] = { w, b: b64ToF32(l.b), shape: l.shape };
    }
    // d1relu: whether dense layer d1 applies relu (the export determines this
    // against m.predict; depending on the version, the loaded .keras computes d1 linearly)
    return { L, cats: json.cats, d1relu: !!json.d1relu, prompts: json.prompts || null };
  }
