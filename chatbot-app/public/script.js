(() => {
  const params = new URLSearchParams(location.search);
  const TIMEOUT_MS = Number(params.get('timeout') || 8000); // ?timeout=1000 lets tests shorten it
  const DEFAULT_TITLE = 'New conversation';
  const PROMPTS = ['What are your support hours?', 'How do I get a refund?', 'What is the pricing?', 'How can I contact support?'];
  const $ = (id) => document.getElementById(id);
  const list = $('messages'), form = $('chat-form'), input = $('message-input');
  const typing = $('typing'), errorBox = $('error'), emptyState = $('empty-state'), chatList = $('chat-list');

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  let token = localStorage.getItem('token');
  let sessionId = localStorage.getItem('sessionId');
  if (!sessionId) { sessionId = uid(); localStorage.setItem('sessionId', sessionId); }
  let pending = 0;

  /* ---- local conversation index (the API has no "list sessions" endpoint) ---- */
  const readIndex = () => { try { return JSON.parse(localStorage.getItem('cc-sessions') || '[]'); } catch { return []; } };
  const writeIndex = (items) => localStorage.setItem('cc-sessions', JSON.stringify(items));
  function touchSession(id, patch = {}) {
    const items = readIndex();
    let item = items.find((s) => s.id === id);
    if (!item) { item = { id, title: DEFAULT_TITLE }; items.unshift(item); }
    Object.assign(item, patch);
    writeIndex(items);
    renderList();
  }
  const currentTitle = () => readIndex().find((s) => s.id === sessionId)?.title || DEFAULT_TITLE;

  function renderList() {
    chatList.replaceChildren(...readIndex().map((s) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = s.title; b.title = s.title;
      if (s.id === sessionId) b.setAttribute('aria-current', 'true');
      b.addEventListener('click', () => switchTo(s.id));
      li.append(b);
      return li;
    }));
    $('chat-title').textContent = currentTitle();
  }

  /* ---- helpers ---- */
  const showError = (msg) => { errorBox.textContent = msg; errorBox.hidden = false; };
  const clearError = () => { errorBox.hidden = true; errorBox.textContent = ''; };
  const syncEmpty = () => { emptyState.hidden = list.children.length > 0; };
  const timeLabel = (iso) => new Date(iso || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  function addMessage(role, text, iso) {
    const li = document.createElement('li');
    li.dataset.role = role;
    li.dataset.avatar = role === 'bot' ? 'CC' : 'You';
    li.dataset.time = timeLabel(iso);
    li.setAttribute('data-testid', `${role}-message`);
    const span = document.createElement('span');
    span.setAttribute('data-testid', 'message-text');
    span.textContent = text; // textContent (never innerHTML) prevents XSS
    li.append(span);
    if (role === 'bot') {
      const copy = document.createElement('button');
      copy.type = 'button'; copy.className = 'copy'; copy.textContent = 'Copy';
      copy.setAttribute('aria-label', 'Copy response');
      copy.addEventListener('click', async () => {
        await navigator.clipboard.writeText(text);
        copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy'; }, 1500);
      });
      li.append(copy);
    }
    list.append(li);
    $('stage').scrollTop = $('stage').scrollHeight;
    syncEmpty();
  }

  /* ---- API ---- */
  async function login() {
    const res = await fetch('/api/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'demo', password: 'demo123' }),
    });
    if (!res.ok) throw new Error('login failed');
    token = (await res.json()).token;
    localStorage.setItem('token', token);
  }
  // Share one in-flight login so rapid first requests don't create several tokens.
  let loginPromise = null;
  const ensureLogin = () => (loginPromise ??= login().finally(() => { loginPromise = null; }));

  async function api(path, options = {}, retry = true) {
    if (!token) await ensureLogin();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(path, {
        ...options, signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      });
      if (res.status === 401 && retry) { token = null; await ensureLogin(); return api(path, options, false); }
      return res;
    } finally { clearTimeout(timer); }
  }

  async function loadHistory() {
    const id = sessionId;
    try {
      const res = await api(`/api/sessions/${id}/history`);
      if (!res.ok || id !== sessionId) return;
      const { messages } = await res.json();
      messages.forEach((m) => addMessage(m.role, m.text, m.timestamp));
      const first = messages.find((m) => m.role === 'user');
      if (first && currentTitle() === DEFAULT_TITLE) touchSession(id, { title: first.text.slice(0, 40) });
    } catch { /* first visit or offline: start empty */ }
  }

  async function send(text) {
    const sid = sessionId;
    addMessage('user', text);
    if (currentTitle() === DEFAULT_TITLE) touchSession(sid, { title: text.slice(0, 40) });
    pending++; typing.hidden = false;
    try {
      const res = await api('/api/chat', { method: 'POST', body: JSON.stringify({ message: text, sessionId: sid }) });
      if (res.status === 429) return showError('Too many requests. Please wait a moment.');
      if (res.status === 413) return showError('Message is too long (max 2000 characters).');
      if (!res.ok) return showError('Something went wrong. Please try again.');
      let data;
      try { data = await res.json(); } catch { data = null; }
      if (!data || typeof data.reply !== 'string' || data.reply === '') {
        return showError('Received an unexpected response from the server.');
      }
      if (sid === sessionId) addMessage('bot', data.reply, data.timestamp);
    } catch (err) {
      showError(err.name === 'AbortError'
        ? 'The request timed out. Please try again.'
        : 'Unable to reach the server. Check your connection.');
    } finally {
      pending--; typing.hidden = pending === 0;
    }
  }

  /* ---- conversations ---- */
  function switchTo(id) {
    sessionId = id; localStorage.setItem('sessionId', id);
    list.replaceChildren(); clearError(); syncEmpty(); renderList(); closeMenu();
    loadHistory();
  }
  const newChat = () => { const id = uid(); touchSession(id); switchTo(id); input.focus(); };

  /* ---- events ---- */
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearError();
    const text = input.value.trim();
    if (!text) return showError('Please enter a message.');
    input.value = '';
    send(text);
  });

  $('prompts').replaceChildren(...PROMPTS.map((p) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = p;
    b.addEventListener('click', () => { clearError(); send(p); });
    return b;
  }));

  $('clear-btn').addEventListener('click', async () => {
    if (!window.confirm('Clear the whole conversation?')) return;
    try { await api(`/api/sessions/${sessionId}/history`, { method: 'DELETE' }); } catch { /* ignore */ }
    list.replaceChildren(); clearError(); syncEmpty();
  });

  $('rename-btn').addEventListener('click', async () => {
    const title = (window.prompt('Rename conversation', currentTitle()) || '').trim().slice(0, 80);
    if (!title) return;
    touchSession(sessionId, { title });
    // Persist on the server when the session exists there (PUT /api/sessions/:id).
    if (list.children.length) { try { await api(`/api/sessions/${sessionId}`, { method: 'PUT', body: JSON.stringify({ title }) }); } catch { /* local title is kept */ } }
  });

  const setTheme = (t) => {
    document.documentElement.dataset.theme = t;
    localStorage.setItem('cc-theme', t);
    $('theme-btn').setAttribute('aria-pressed', String(t === 'dark'));
  };
  $('theme-btn').addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
  $('theme-btn').setAttribute('aria-pressed', String(document.documentElement.dataset.theme === 'dark'));

  const openMenu = () => { $('side').classList.add('open'); $('scrim').hidden = false; };
  const closeMenu = () => { $('side').classList.remove('open'); $('scrim').hidden = true; };
  $('menu-btn').addEventListener('click', openMenu);
  $('scrim').addEventListener('click', closeMenu);
  $('new-btn').addEventListener('click', newChat);

  touchSession(sessionId);
  loadHistory();
})();
