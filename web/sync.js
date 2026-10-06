(function (root) {
  'use strict';
  const C = root.ExamTrainerCore, A = root.ExamTrainer;
  const SETTINGS = 'exam-trainer-sync-settings-v1', REPLICA = 'exam-trainer-sync-outbox-v1', DEVICE = 'exam-trainer-device-id';
  const MARKER = 'exam-trainer-sync.json', API = 'https://api.github.com';
  const marker = JSON.stringify({app: 'exam-trainer', version: 1});
  const tokenLink = 'https://github.com/settings/tokens/new?scopes=gist&description=Exam%20trainer%20sync';
  const uid = () => root.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  const validID = x => typeof x === 'string' && /^[a-f0-9]{10,64}$/i.test(x);
  let device, doc, settings = null, dirty = false, revision = 0, epoch = 0;
  let ready = false, storage = true, running = null, timer = null, lastWrite = 0, retryAt = 0, discover = true;
  let phase = 'local', message = '', lastSync = null;

  function read(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } }
  function write(key, value) {
    try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value)); }
    catch { storage = false; }
  }
  function checkpoint() { write(REPLICA, {device, doc, dirty}); }
  function shared() {
    const saved = read(REPLICA);
    if (!saved?.doc || saved.device !== device) return;
    try { doc = C.merge(doc, saved.doc); dirty ||= !!saved.dirty; } catch { /* Preserve the working copy. */ }
  }
  function status() { return {connected: !!settings, phase, message, dirty, lastSync, account: settings?.account || '', gist: settings?.gist || ''}; }
  function update(next, detail = '') { phase = next; message = detail; paint(); }
  function paint() {
    const link = document.getElementById('sync-status');
    const label = phase === 'syncing' ? 'Syncing…' : !settings ? 'Sync across devices' : phase === 'error' ? 'Sync paused' : dirty ? 'Sync pending' : lastSync ? 'Synced' : 'Sync ready';
    if (link) { link.textContent = label; link.title = message || 'Open progress sync settings'; }
    const line = document.getElementById('sync-message');
    if (line) line.textContent = message || (!settings ? 'Progress saves on this device. Connect GitHub to share it across devices.' : phase === 'syncing' ? 'Syncing with GitHub…' : dirty ? 'Changes saved on this device. Waiting to sync.' : lastSync ? 'Synced at ' + new Date(lastSync).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}) + '.' : 'Connected.');
    for (const b of document.querySelectorAll('#sync-panel button')) b.disabled = phase === 'syncing';
  }
  function render() {
    const host = document.getElementById('sync-panel');
    if (!host || host.dataset.connected === String(!!settings) && host.dataset.account === (settings?.account || '')) { paint(); return; }
    
    host.dataset.connected = String(!!settings); host.dataset.account = settings?.account || '';
    host.innerHTML = `<p id="sync-message" class="small" role="status"></p>${settings ? `<p class="small muted">${settings.account ? `Connected as <strong>${A.esc(settings.account)}</strong>.` : 'Waiting for GitHub to verify this connection.'} Attempts, correction notes and drafts sync automatically while the site is open. Other devices refresh about once a minute.</p><div class="actions"><button type="button" data-sync-action="now">Sync now</button><button type="button" data-sync-action="disconnect">Disconnect this device</button>${validID(settings.gist) ? `<a href="https://gist.github.com/${settings.gist}" target="_blank" rel="noreferrer">View saved progress</a>` : ''}</div>` : `<p class="small muted">Use your GitHub account. Set this up once in each browser, using a token from the same account.</p><ol class="small"><li><a href="${tokenLink}" target="_blank" rel="noreferrer">Create a GitHub token</a> with only <strong>gist</strong> selected. Choose a suitable expiration.</li><li>Paste it below. The app creates or finds your saved progress automatically.</li></ol><form id="sync-connect-form"><label for="sync-token"><span>GitHub token</span><input id="sync-token" name="token" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" required placeholder="Paste your token"></label><div class="actions"><button class="primary" type="submit">Connect GitHub</button></div></form>`}<p class="small muted">The token stays in this browser and is sent only to GitHub. Progress from every exam uses a secret Gist, which is unlisted but readable by anyone with its link. Disconnect keeps your local progress and the saved Gist.</p>`;
    paint();
  }
  function apply() { if(ready) A.applyProgress(doc); }
  function changed(state) {
    if (!ready) return;
    shared();
    const next=C.merge(doc,state);
    if(C.canonical(next)!==C.canonical(doc)){doc=next;dirty=true;revision++;checkpoint();}
    if(settings&&dirty)schedule();
    paint();
  }
  function schedule(delay = 1200) {
    if (!settings || phase === 'error' && retryAt === Infinity) return;
    clearTimeout(timer);
    const wait = Math.max(delay, retryAt - Date.now(), dirty ? lastWrite + 20000 - Date.now() : 0);
    timer = setTimeout(() => syncNow(false), Math.max(0, wait));
  }
  async function request(path, method = 'GET', body, expectedEpoch = epoch) {
    if (!settings || expectedEpoch !== epoch) throw new Error('Connection changed.');
    const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(API + path, {method, headers: {Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + settings.token, 'X-GitHub-Api-Version': '2026-03-10', ...(body ? {'Content-Type': 'application/json'} : {})}, ...(body ? {body: JSON.stringify(body)} : {}), signal: controller.signal, cache: 'no-store', redirect: 'error'});
      if (expectedEpoch !== epoch) throw new Error('Connection changed.');
      if (!response.ok) {
        const error = new Error(response.status === 401 ? 'GitHub rejected the token. Reconnect with a valid token.' : response.status === 403 ? 'GitHub refused access. Check the token’s Gist permission and expiration.' : response.status === 404 ? 'The saved Gist is unavailable. Reconnect to find or create it.' : response.status === 422 ? 'GitHub could not save progress. Try Sync now again shortly.' : 'GitHub is unavailable. Your changes remain saved on this device.');
        if (response.status === 429 || response.status === 403 && (response.headers.get('x-ratelimit-remaining') === '0' || response.headers.has('retry-after'))) {
          error.message = 'GitHub’s request limit was reached. Changes are saved here; sync will retry later.';
          error.retry = Math.max(60000, Number(response.headers.get('retry-after')) * 1000 || 0, Number(response.headers.get('x-ratelimit-reset')) * 1000 - Date.now() || 0);
        } else if ([401, 403, 404].includes(response.status)) error.retry = Infinity;
        throw error;
      }
      return await response.json();
    } catch (e) {
      if (e.name === 'AbortError' || e instanceof TypeError) throw new Error('Could not reach GitHub. Changes are saved here and will sync when the connection returns.');
      throw e;
    } finally { clearTimeout(timeout); }
  }
  async function contents(file) {
    if (file.truncated) {
      const url = new URL(file.raw_url);
      if (url.origin !== 'https://gist.githubusercontent.com') throw new Error('The saved Gist has an invalid file URL. Local progress is unchanged.');
      const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 15000);
      try {
        // Raw Gist URLs need no credential. Never send the token to this host.
        const response = await fetch(url.href, {signal: controller.signal, redirect: 'error', cache: 'no-store'});
        if (!response.ok) throw new Error('Could not download saved progress. Local progress is unchanged.');
        return await response.text();
      } finally { clearTimeout(timeout); }
    }
    if (typeof file.content !== 'string') throw new Error('The saved Gist is missing file contents. Local progress is unchanged.');
    return file.content;
  }
  async function download(id, account, expectedEpoch) {
    const gist = await request('/gists/' + id, 'GET', undefined, expectedEpoch);
    if (gist.owner?.login !== account || gist.public !== false || gist.truncated) throw new Error('The saved Gist has an unexpected owner, visibility, or file limit. Local progress is unchanged.');
    const mark = JSON.parse(await contents(gist.files?.[MARKER] || {}));
    if (mark.app !== 'exam-trainer' || mark.version !== 1) throw new Error('The saved Gist has an unsupported format. Local progress is unchanged.');
    let result = C.blank();
    for (const [name, file] of Object.entries(gist.files)) {
      if (!/^exam-trainer-device-[a-z0-9-]+\.json$/i.test(name)) continue;
      const raw = await contents(file);
      if (raw.length > 8000000) throw new Error('The saved progress file is too large. Local progress is unchanged.');
      const envelope=JSON.parse(raw);if(envelope.app!=='exam-trainer'||envelope.version!==1||typeof envelope.device!=='string'||name!=='exam-trainer-device-'+envelope.device+'.json')throw new Error('A saved progress file has an unsupported format. Local progress is unchanged.');result = C.merge(result, C.validateProgress(envelope.progress));
    }
    return result;
  }
  async function find(account, expectedEpoch) {
    const matches = [];
    for (let page = 1; page <= 100; page++) {
      const list = await request('/gists?per_page=100&page=' + page, 'GET', undefined, expectedEpoch);
      if (!Array.isArray(list)) throw new Error('GitHub returned an unexpected Gist list.');
      for (const gist of list) if (gist.owner?.login === account && gist.public === false && gist.files?.[MARKER] && validID(gist.id)) matches.push(gist);
      if (list.length < 100) return matches.sort((a, b) => (a.created_at || '').localeCompare(b.created_at || '') || a.id.localeCompare(b.id));
    }
    throw new Error('Too many Gists to find saved progress automatically. Local progress is unchanged.');
  }
  function envelope(progress){return {app:'exam-trainer',version:1,device,progress};}
  async function run(expectedEpoch) {
    if (!navigator.onLine) throw new Error('You’re offline. Changes are saved here and will sync when you reconnect.');
    shared();
    if (discover || !settings.gist) {
      const user = await request('/user', 'GET', undefined, expectedEpoch);
      if (typeof user.login !== 'string' || !/^[a-z0-9-]+$/i.test(user.login)) throw new Error('GitHub returned an unexpected account.');
      if (settings.account && settings.account !== user.login) throw new Error('This token belongs to another account. Disconnect before switching accounts.');
      settings.account = user.login;
      let matches = await find(user.login, expectedEpoch);
      if (!matches.length) {
        const created = await request('/gists', 'POST', {description: 'Exam trainer progress', public: false, files: {[MARKER]: {content: marker}, ['exam-trainer-device-' + device + '.json']: {content: JSON.stringify(envelope(doc))}}}, expectedEpoch);
        if (!validID(created.id)) throw new Error('GitHub returned an unexpected Gist ID.');
        // A second first-time device can create a Gist concurrently. Read both,
        // then consistently use the oldest one without deleting either backup.
        matches = await find(user.login, expectedEpoch);
        if (!matches.some(g => g.id === created.id)) matches.push(created);
        matches.sort((a, b) => (a.created_at || '').localeCompare(b.created_at || '') || a.id.localeCompare(b.id));
        lastWrite = 0; dirty = true;
      }
      let incoming = C.blank();
      for (const gist of matches) incoming = C.merge(incoming, await download(gist.id, user.login, expectedEpoch));
      if (expectedEpoch !== epoch) return;
      settings.gist = matches[0].id; write(SETTINGS, settings); discover = false;
      shared();const merged=C.merge(doc,incoming);if(C.canonical(merged)!==C.canonical(doc)){doc=merged;dirty=true;revision++;} checkpoint(); apply(); render();
    } else {
      const incoming = await download(settings.gist, settings.account, expectedEpoch);
      if (expectedEpoch !== epoch) return;
      shared();const merged=C.merge(doc,incoming);if(C.canonical(merged)!==C.canonical(doc)){doc=merged;dirty=true;revision++;} checkpoint(); apply();
    }
    if (dirty) {
      shared(); const uploaded = revision;
      const snapshot = C.clone(doc);
      // Only this browser's file is changed. Other devices' files are retained.
      await request('/gists/' + settings.gist, 'PATCH', {files: {['exam-trainer-device-' + device + '.json']: {content: JSON.stringify(envelope(snapshot))}}}, expectedEpoch);
      if (expectedEpoch !== epoch) return;
      lastWrite = Date.now();
      // Another tab or an edit during the request must remain in the outbox.
      shared(); dirty = uploaded !== revision || C.canonical(doc) !== C.canonical(snapshot); checkpoint();
    }
    if(!dirty){clearTimeout(timer);timer=null;}
    lastSync = Date.now(); retryAt = 0; update('synced'); render();
  }
  function syncNow(manual = true) {
    if (!ready || !settings) return Promise.resolve();
    if (running) return running;
    if (!manual && (Date.now() < retryAt || dirty && Date.now() < lastWrite + 20000)) { schedule(); return Promise.resolve(); }
    clearTimeout(timer); timer = null;
    const expectedEpoch = epoch;
    if(manual&&!settings.gist)discover=true;
    update('syncing');
    const work = async () => { if (expectedEpoch === epoch) await run(expectedEpoch); };
    running = (navigator.locks ? navigator.locks.request('exam-trainer-progress-sync', work) : work()).catch(e => {
      if (expectedEpoch !== epoch) return;
      // Never display API response bodies, credentials, or unsanitized URLs.
      const detail = e instanceof SyntaxError ? 'A saved progress file is damaged. Local progress is unchanged.' : e.name === 'AbortError' || e instanceof TypeError ? 'Could not reach GitHub. Changes are saved here; sync will retry.' : e.message;
      retryAt = e.retry || Date.now() + 60000;
      if (Number.isFinite(e.retry)) retryAt = Date.now() + e.retry;
      update('error', detail);
    }).finally(() => {
      running = null;
      if (settings && expectedEpoch === epoch && (dirty || phase === 'error') && retryAt !== Infinity) schedule(phase === 'error' ? 60000 : 1200);
    });
    return running;
  }
  async function connect(token) {
    if (!storage || !A.storageAvailable()) { update('error', 'Browser storage is unavailable. Enable storage to keep your sync connection and progress.'); return; }
    if (typeof token !== 'string' || token.trim().length < 10 || /\s/.test(token.trim())) { update('error', 'Paste a valid GitHub token.'); return; }
    const previousRequest = running, connectionEpoch = ++epoch;
    settings = {token: token.trim(), account: '', gist: ''}; discover = true; retryAt = 0; lastSync = null;
    write(SETTINGS, settings); render();
    if (previousRequest) await previousRequest;
    if (connectionEpoch !== epoch) return;
    await syncNow();
    if (settings && phase === 'synced') A.announce('GitHub connected. Progress synced.');
  }
  function disconnect() {
    epoch++; settings = null; clearTimeout(timer); timer = null; retryAt = 0; lastSync = null;
    write(SETTINGS, null); update('local', 'Disconnected. Progress remains on this device and in your Gist.'); render();
  }
  function validSettings(value){return value&&typeof value.token==='string'&&typeof value.account==='string'&&typeof value.gist==='string'&&(!value.gist||validID(value.gist))?value:null;}
  function init() {
    if (ready) return;
    const savedDevice=read(DEVICE);device=typeof savedDevice==='string'&&/^[a-z0-9-]+$/i.test(savedDevice)?savedDevice:uid();write(DEVICE,device);
    const saved=read(REPLICA);doc=C.blank();
    try{if(saved?.device===device)doc=C.validateProgress(saved.doc);}catch{/* Keep local progress and rebuild the outbox. */}
    dirty=!!saved?.dirty;const local=C.merge(doc,A.state());if(C.canonical(local)!==C.canonical(doc)){doc=local;dirty=true;}
    settings=validSettings(read(SETTINGS));ready=true;checkpoint();apply();render();
    if(settings&&storage)syncNow();
    root.addEventListener('online',()=>{if(settings&&retryAt!==Infinity){retryAt=0;syncNow();}});
    root.addEventListener('focus',()=>{if(settings)syncNow(false);});
    root.addEventListener('storage',e=>{
      if(e.key===REPLICA){shared();apply();paint();if(dirty)schedule();}
      if(e.key===SETTINGS){epoch++;settings=validSettings(read(SETTINGS));discover=true;retryAt=0;render();if(settings)schedule();}
    });
    setInterval(()=>{if(settings&&document.visibilityState==='visible'&&retryAt!==Infinity){discover=true;syncNow(false);}},60000);
  }
  document.addEventListener('submit', e => {
    if (e.target.id !== 'sync-connect-form') return;
    e.preventDefault(); const input = document.getElementById('sync-token'), token = input.value; input.value = ''; connect(token);
  });
  document.addEventListener('click', e => {
    const button = e.target.closest('[data-sync-action]');
    if (button?.dataset.syncAction === 'now') syncNow();
    if (button?.dataset.syncAction === 'disconnect') disconnect();
  });
  root.ExamTrainerSync = {changed, render, status, syncNow, connect, disconnect};
  document.addEventListener('DOMContentLoaded', init);
})(window);
