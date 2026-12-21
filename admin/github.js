/* BOLD admin — GitHub REST API client.
   Fine-grained token needs: Contents → Read and write on this one repository.
   The token is kept in localStorage only; it is never logged and never sent anywhere but api.github.com. */

const API = 'https://api.github.com';

export class GitHub {
  constructor({ owner, repo, branch = 'main', token }) {
    this.owner = owner;
    this.repo = repo;
    this.branch = branch || 'main';
    this.token = token;
  }

  get ready() {
    return Boolean(this.owner && this.repo && this.token);
  }

  headers() {
    return {
      Authorization: `Bearer ${this.token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json'
    };
  }

  async request(path, options = {}) {
    const res = await fetch(`${API}${path}`, Object.assign({}, options, { headers: this.headers() }));
    const text = await res.text();
    let body = null;
    try { body = text ? JSON.parse(text) : null; } catch (err) { body = { raw: text }; }
    if (!res.ok) {
      const error = new Error(`${res.status} ${body && body.message ? body.message : res.statusText}`);
      error.status = res.status;
      error.body = body;
      throw error;
    }
    return body;
  }

  async test() {
    const repo = await this.request(`/repos/${this.owner}/${this.repo}`);
    const branch = await this.request(`/repos/${this.owner}/${this.repo}/branches/${encodeURIComponent(this.branch)}`);
    return {
      repo: repo.full_name,
      private: repo.private,
      defaultBranch: repo.default_branch,
      branch: branch.name,
      commit: branch.commit && branch.commit.sha
    };
  }

  /** Read a file: returns { content, sha, text }. Missing files come back as { content: null }. */
  async getFile(path) {
    try {
      const data = await this.request(
        `/repos/${this.owner}/${this.repo}/contents/${encodeURI(path)}?ref=${encodeURIComponent(this.branch)}`
      );
      if (Array.isArray(data)) throw new Error(`${path} is a folder, not a file`);
      const raw = atob(String(data.content || '').replace(/\n/g, ''));
      const bytes = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
      const text = new TextDecoder().decode(bytes);
      return { content: data, sha: data.sha, text };
    } catch (err) {
      if (err.status === 404) return { content: null, sha: null, text: null };
      throw err;
    }
  }

  async getJSON(path) {
    const file = await this.getFile(path);
    if (!file.text) return { data: null, sha: null };
    return { data: JSON.parse(file.text), sha: file.sha };
  }

  /** Write text with the current SHA. On 409/422 (stale SHA) re-read and retry once. */
  async putFile(path, text, message, sha) {
    const body = {
      message: message || `BOLD admin: update ${path}`,
      content: b64EncodeUnicode(text),
      branch: this.branch
    };
    if (sha) body.sha = sha;
    try {
      return await this.request(`/repos/${this.owner}/${this.repo}/contents/${encodeURI(path)}`, {
        method: 'PUT',
        body: JSON.stringify(body)
      });
    } catch (err) {
      if (err.status === 409 || err.status === 422) {
        const fresh = await this.getFile(path);
        if (!fresh.sha) throw err;
        body.sha = fresh.sha;
        return this.request(`/repos/${this.owner}/${this.repo}/contents/${encodeURI(path)}`, {
          method: 'PUT',
          body: JSON.stringify(body)
        });
      }
      throw err;
    }
  }

  async putJSON(path, data, message, sha) {
    return this.putFile(path, `${JSON.stringify(data, null, 2)}\n`, message, sha);
  }

  /** Upload a binary (already compressed) as base64. */
  async putBinary(path, base64, message) {
    const existing = await this.getFile(path);
    const body = {
      message: message || `BOLD admin: upload ${path}`,
      content: base64,
      branch: this.branch
    };
    if (existing.sha) body.sha = existing.sha;
    const url = `/repos/${this.owner}/${this.repo}/contents/${encodeURI(path)}`;
    try {
      return await this.request(url, { method: 'PUT', body: JSON.stringify(body) });
    } catch (err) {
      if (err.status === 409 || err.status === 422) {
        const fresh = await this.getFile(path);
        if (!fresh.sha) throw err;
        body.sha = fresh.sha;
        return this.request(url, { method: 'PUT', body: JSON.stringify(body) });
      }
      throw err;
    }
  }
}

/** base64 that survives Arabic text (GitHub expects UTF-8). */
export function b64EncodeUnicode(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}
