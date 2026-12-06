// Two modes, one extension.
//  staff : POST /automation/lead-sites with the staff bearer token (stored locally, never shipped).
//  public: POST /extension/site with an email (no token); the site and claim link are emailed to that address.
const BASE = 'https://brandidos.me';
const PROFESSIONS = {
  developer: 'Developer', designer: 'Designer', consultant: 'Consultant', coach: 'Coach',
  'fitness-coach': 'Fitness coach', chef: 'Chef', photographer: 'Photographer', writer: 'Writer',
  therapist: 'Therapist', architect: 'Architect', teacher: 'Teacher or trainer',
  artist: 'Artist or musician', influencer: 'Influencer or creator', other: 'Other',
};
const $ = (id) => document.getElementById(id);
let mode = 'public';
let pageUrl = '';

const profession = $('profession');
for (const [k, v] of Object.entries(PROFESSIONS)) profession.add(new Option(v, k));
profession.onchange = () => { $('other-wrap').hidden = profession.value !== 'other'; };

function setMode(m) {
  mode = m;
  $('t-public').classList.toggle('on', m === 'public');
  $('t-staff').classList.toggle('on', m === 'staff');
  $('token-wrap').hidden = m !== 'staff';
  $('email-wrap').hidden = m !== 'public';
  $('email').required = m === 'public';
  $('token').required = m === 'staff';
  $('phone').required = m === 'staff';
  $('go').textContent = m === 'staff' ? 'Build lead site' : 'Build my free site';
  chrome.storage.local.set({ mode: m });
}
$('t-public').onclick = () => setMode('public');
$('t-staff').onclick = () => setMode('staff');

function say(html, err) { const s = $('status'); s.className = err ? 'err' : ''; s.innerHTML = html; }
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

(async () => {
  const saved = await chrome.storage.local.get(['mode', 'token', 'phone', 'email', 'staff']);
  if (saved.token) $('token').value = saved.token;
  if (saved.phone) $('phone').value = saved.phone;
  if (saved.email) $('email').value = saved.email;
  $('tabs').hidden = !saved.staff;
  setMode(saved.staff && saved.mode ? saved.mode : 'public');

  // Read the open page: title (cleaned into a name guess) and URL.
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  pageUrl = tab?.url || '';
  $('source').value = pageUrl;
  const clean = (tab?.title || '').replace(/\s*[-|•·(].*$/, '').replace(/^\(\d+\)\s*/, '').trim();
  $('name').value = clean.slice(0, 120);
})();

async function poll(id, headers) {
  for (let i = 0; i < 90; i++) {
    await new Promise((r) => setTimeout(r, 4000));
    const res = await fetch(`${BASE}/automation/lead-sites/${id}`, { headers });
    const j = await res.json().catch(() => ({}));
    if (j.status === 'done') return j;
    if (j.status === 'failed') throw new Error(j.error || 'The build failed.');
    say('Building… ' + esc(j.status || 'working'));
  }
  throw new Error('Still building. Check back in a few minutes.');
}

$('f').onsubmit = async (e) => {
  e.preventDefault();
  $('go').disabled = true;
  say('Sending…');
  try {
    const body = {
      name: $('name').value.trim(),
      profession: profession.value,
      city: $('city').value.trim() || null,
      phone: $('phone').value.trim() || null,
      photo_sources: pageUrl,
      website: $('website').value,
    };
    if (profession.value === 'other') body.profession_other = $('other').value.trim();
    const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
    let url = `${BASE}/extension/site`;
    if (mode === 'staff') {
      const token = $('token').value.trim();
      headers.Authorization = 'Bearer ' + token;
      url = `${BASE}/automation/lead-sites`;
      await chrome.storage.local.set({ token, phone: body.phone });
    } else {
      body.email = $('email').value.trim();
      await chrome.storage.local.set({ email: body.email, phone: body.phone });
    }
    const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.message || Object.values(j.errors || {}).flat().join(' ') || 'Error ' + res.status);
    if (mode === 'public') { say(esc(j.message || 'Check your email in a few minutes for your site.')); return; }
    const done = j.status === 'exists' ? j : await poll(j.id, headers);
    say(`Done. <a href="${esc(done.site)}" target="_blank">${esc(done.site)}</a>` +
        (mode === 'staff' && done.message ? `<br><br><textarea readonly rows="6" style="width:100%">${esc(done.message)}</textarea>` : '<br>Check your email to claim it.'));
  } catch (err) {
    say(esc(err.message), true);
  } finally {
    $('go').disabled = false;
  }
};
