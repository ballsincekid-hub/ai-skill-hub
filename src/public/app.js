function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeGitHubUrl(url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' && parsed.hostname === 'github.com') {
      return parsed.href;
    }
  } catch {
    // ignore
  }
  return '#';
}

function getAgentLogoHtml(agentId) {
  const cdnIcons = {
    antigravity: 'gemini-color',
    claude: 'claude-color',
    codex: 'openai',
    cursor: 'cursor',
    copilot: 'copilot-color',
    windsurf: 'windsurf',
    opencode: 'opencode',
    zcode: 'zhipu-color',
    cline: 'cline',
    roo: 'roocode',
    trae: 'trae-color',
    goose: 'goose'
  };
  const fallbackSvg = getAgentLogoSvg(agentId);
  const iconName = cdnIcons[agentId];
  if (!iconName) return fallbackSvg;
  const src = `https://unpkg.com/@lobehub/icons-static-svg@latest/icons/${iconName}.svg`;
  return `<img src="${src}" alt="${escapeHtml(agentId)}" onerror="this.parentNode.innerHTML=decodeURIComponent('${encodeURIComponent(fallbackSvg)}')" />`;
}

function getAgentLogoSvg(agentId) {
  const logos = {
    antigravity: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z"/></svg>`,
    claude: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/></svg>`,
    codex: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 20 7 20 17 12 22 4 17 4 7 12 2"/><circle cx="12" cy="12" r="3"/></svg>`,
    cursor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 4l7.5 16 2.7-6.3L20.5 11 4 4z"/></svg>`,
    copilot: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="10" rx="4"/><circle cx="9" cy="13" r="1.5" fill="currentColor"/><circle cx="15" cy="13" r="1.5" fill="currentColor"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/></svg>`,
    windsurf: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 16c3-6 6-6 9 0s6 6 9 0M3 10c3-5 6-5 9 0s6 5 9 0"/></svg>`,
    opencode: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`,
    zcode: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6h12L6 18h12"/></svg>`,
    openclaw: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 4l2 14M12 3v16M18 4l-2 14"/></svg>`
  };
  return logos[agentId] || `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 9h6v6H9z"/></svg>`;
}

const state = {
  agents: [],
  visibleAgentIds: null, // null = show all detected agents
  categories: [],
  skills: [],
  matrix: {},
  draft: {}, // { [skillId]: { [agentId]: boolean } }
  updates: {}, // { [skillId]: { remoteSha, hasUpdateMap } }
  catalogStars: {}, // { [skillId]: number }
  search: '',
  activeCategory: 'all',
  collapsedCategories: new Set(),
  activeView: 'catalog',
  trendingPeriod: 'week',
  trendingData: null,
  ghSearchData: null
};

// Theme initialization
const savedTheme = localStorage.getItem('ai-skill-hub-theme') || 'dark';
document.documentElement.setAttribute('data-theme', savedTheme);

document.getElementById('themeToggleBtn').addEventListener('click', () => {
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('ai-skill-hub-theme', next);
});

async function loadState() {
  const res = await fetch('/api/state');
  const data = await res.json();
  applyServerState(data);
  loadCatalogStars();
}

async function loadCatalogStars() {
  try {
    const res = await fetch('/api/catalog/stars');
    if (!res.ok) return;
    const data = await res.json();
    if (data.stars) {
      state.catalogStars = data.stars;
      renderMatrix();
    }
  } catch {
    // Non-critical decoration
  }
}

function applyServerState(data) {
  state.agents = data.agents || [];
  state.categories = data.categories || [];
  state.skills = data.skills || [];
  state.matrix = data.matrix || {};
  state.visibleAgentIds = Array.isArray(data.prefs?.visibleAgentIds) ? data.prefs.visibleAgentIds : null;
  resetDraft();
  renderAll();
}

function getVisibleAgents() {
  if (!Array.isArray(state.visibleAgentIds)) return state.agents;
  const set = new Set(state.visibleAgentIds);
  return state.agents.filter((a) => set.has(a.id));
}

function resetDraft() {
  state.draft = {};
  for (const skill of state.skills) {
    state.draft[skill.id] = {};
    for (const agent of state.agents) {
      const cell = state.matrix[skill.id]?.[agent.id];
      state.draft[skill.id][agent.id] = Boolean(cell?.installed);
    }
  }
}

function getPendingChanges() {
  const changes = [];
  const visibleAgents = getVisibleAgents();
  for (const skill of state.skills) {
    for (const agent of visibleAgents) {
      const cell = state.matrix[skill.id]?.[agent.id];
      if (!cell || cell.externalMarketplace) continue;
      const initial = Boolean(cell.installed);
      const current = Boolean(state.draft[skill.id]?.[agent.id]);
      if (current !== initial) {
        changes.push({
          skillId: skill.id,
          skillName: skill.name,
          agentId: agent.id,
          agentName: agent.name,
          action: current ? 'install' : 'uninstall'
        });
      }
    }
  }
  return changes;
}

function toggleCell(skillId, agentId) {
  const cell = state.matrix[skillId]?.[agentId];
  if (cell?.externalMarketplace) {
    openExternalPluginModal(skillId, agentId, cell);
    return;
  }
  state.draft[skillId][agentId] = !state.draft[skillId][agentId];
  renderMatrix();
  renderDiffBar();
}

function openExternalPluginModal(skillId, agentId, cell) {
  const skill = state.skills.find((s) => s.id === skillId);
  const agent = state.agents.find((a) => a.id === agentId);
  const modal = document.getElementById('confirmModal');
  const title = document.getElementById('modalTitle');
  const body = document.getElementById('modalBody');
  const footer = document.getElementById('modalFooter');

  title.textContent = `${skill?.name || skillId} บน ${agent?.name || agentId}`;
  body.innerHTML = `
    <p>AI ตัวนี้มีสกิลนี้อยู่แล้วผ่าน <strong>ระบบ Plugin ภายในของตัวโปรแกรมเอง</strong> (ไม่ได้อยู่ในโฟลเดอร์ <code>skills/</code>)</p>
    <p style="margin-top:8px; color:var(--muted); font-size:13px;">${cell.externalHint || ''}</p>
    <p style="margin-top:10px;">หากต้องการให้ <strong>ai-skill-hub</strong> ดึงเวอร์ชันล่าสุดจาก GitHub มาลงในโฟลเดอร์ <code>skills/</code> เพื่อจัดการอัปเดต/ถอนผ่านหน้าเว็บนี้แทน สามารถกดปุ่มด้านล่างได้เลยครับ</p>
  `;
  footer.innerHTML = `
    <button class="btn" id="extCloseBtn">ปิด (ใช้ของเดิมต่อไป)</button>
    <button class="btn btn-accent" id="extInstallBtn">ติดตั้งลง skills/ แทน</button>
  `;
  modal.classList.add('open');

  document.getElementById('extCloseBtn').addEventListener('click', () => modal.classList.remove('open'));
  document.getElementById('extInstallBtn').addEventListener('click', () => {
    runSync([{ skillId, agentId, action: 'install' }], `ติดตั้ง ${skill?.name || skillId} ลง ${agent?.name || agentId}`);
  });
}

function toggleRowAll(skillId) {
  const editableAgents = getVisibleAgents().filter((a) => !state.matrix[skillId]?.[a.id]?.externalMarketplace);
  const allOn = editableAgents.every((a) => state.draft[skillId][a.id]);
  for (const agent of editableAgents) {
    state.draft[skillId][agent.id] = !allOn;
  }
  renderMatrix();
  renderDiffBar();
}

function toggleColumnAll(agentId) {
  const visibleSkills = getFilteredSkills().filter((s) => !state.matrix[s.id]?.[agentId]?.externalMarketplace);
  const allOn = visibleSkills.every((s) => state.draft[s.id][agentId]);
  for (const skill of visibleSkills) {
    state.draft[skill.id][agentId] = !allOn;
  }
  renderMatrix();
  renderDiffBar();
}

function toggleCategoryAll(categoryId) {
  const catSkills = state.skills.filter((s) => s.category === categoryId);
  const visibleAgents = getVisibleAgents();
  let allOn = true;
  for (const s of catSkills) {
    for (const a of visibleAgents) {
      if (!state.matrix[s.id]?.[a.id]?.externalMarketplace && !state.draft[s.id][a.id]) {
        allOn = false;
      }
    }
  }
  for (const s of catSkills) {
    for (const a of visibleAgents) {
      if (!state.matrix[s.id]?.[a.id]?.externalMarketplace) {
        state.draft[s.id][a.id] = !allOn;
      }
    }
  }
  renderMatrix();
  renderDiffBar();
}

function getFilteredSkills() {
  const q = state.search.trim().toLowerCase();
  return state.skills.filter((s) => {
    if (state.activeCategory !== 'all' && s.category !== state.activeCategory) return false;
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.id.toLowerCase().includes(q) ||
      (s.description || '').toLowerCase().includes(q)
    );
  });
}

function renderAll() {
  renderAgentHud();
  renderCategoryPills();
  renderMatrix();
  renderDiffBar();
}

function renderAgentHud() {
  const visibleAgents = getVisibleAgents();
  const badge = document.getElementById('agentCountBadge');
  badge.textContent = `${visibleAgents.length}/${state.agents.length} Agents`;

  const filterBtn = document.getElementById('agentFilterBtn');
  if (filterBtn) {
    filterBtn.textContent = `⚙ เลือก AI ที่แสดง (${visibleAgents.length}/${state.agents.length})`;
  }

  const hud = document.getElementById('agentHud');
  if (visibleAgents.length === 0) {
    hud.innerHTML = `<div class="hud-stat"><div class="hud-stat-info"><div class="hud-stat-name">ไม่ได้เลือก AI Agent</div><div class="hud-stat-path">กดปุ่ม "⚙ เลือก AI ที่แสดง" ด้านบนเพื่อเลือกค่ายที่ต้องการ</div></div></div>`;
    return;
  }
  hud.innerHTML = visibleAgents
    .map(
      (a) => `
      <div class="hud-stat">
        <div class="hud-agent-logo" aria-hidden="true">${getAgentLogoHtml(a.id)}</div>
        <div class="hud-stat-info">
          <div class="hud-stat-name mono" title="${escapeHtml(a.fullName)}">${escapeHtml(a.fullName)}</div>
          <div class="hud-stat-path mono" title="${escapeHtml(a.displayPath)}">${escapeHtml(a.displayPath)}</div>
        </div>
        <div class="led" title="Detected"></div>
      </div>`
    )
    .join('');
}

function renderCategoryPills() {
  const container = document.getElementById('categoryPills');
  const allBtn = `<button class="pill ${state.activeCategory === 'all' ? 'active' : ''}" data-cat="all">ทั้งหมด (${state.skills.length})</button>`;
  const catBtns = state.categories
    .map((c) => {
      const count = state.skills.filter((s) => s.category === c.id).length;
      return `<button class="pill ${state.activeCategory === c.id ? 'active' : ''}" data-cat="${c.id}">${c.name} (${count})</button>`;
    })
    .join('');
  container.innerHTML = allBtn + catBtns;

  container.querySelectorAll('.pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeCategory = btn.dataset.cat;
      renderCategoryPills();
      renderMatrix();
    });
  });
}

function renderMatrix() {
  const head = document.getElementById('matrixHead');
  const body = document.getElementById('matrixBody');
  const visibleAgents = getVisibleAgents();

  head.innerHTML = `
    <tr>
      <th>Skill Identifier & Description</th>
      ${visibleAgents
        .map(
          (a) => `
        <th class="agent-col-header">
          <button class="col-toggle-btn" data-agent-col="${escapeHtml(a.id)}" title="คลิกเพื่อเลือก/ยกเลิกทั้งคอลัมน์">
            <span>${escapeHtml(a.name)}</span>
            <span class="col-sub">เลือกทั้งหมด</span>
          </button>
        </th>`
        )
        .join('')}
    </tr>
  `;

  head.querySelectorAll('[data-agent-col]').forEach((btn) => {
    btn.addEventListener('click', () => toggleColumnAll(btn.dataset.agentCol));
  });

  if (visibleAgents.length === 0) {
    body.innerHTML = `<tr><td colspan="1" style="padding:28px; text-align:center; color:var(--muted);">ยังไม่ได้เลือก AI ที่ต้องการแสดง กดปุ่ม "⚙ เลือก AI ที่แสดง" ด้านบนได้เลย</td></tr>`;
    return;
  }

  const filtered = getFilteredSkills();
  if (filtered.length === 0) {
    body.innerHTML = `<tr><td colspan="${visibleAgents.length + 1}" style="padding:28px; text-align:center; color:var(--muted);">ไม่พบสกิลที่ตรงกับการค้นหา</td></tr>`;
    return;
  }

  const rows = [];
  for (const cat of state.categories) {
    const catSkills = filtered.filter((s) => s.category === cat.id);
    if (catSkills.length === 0) continue;

    const isCollapsed = state.collapsedCategories.has(cat.id);
    rows.push(`
      <tr class="cat-row">
        <td colspan="${visibleAgents.length + 1}">
          <div class="cat-header-wrap">
            <button class="cat-title-btn" data-collapse-cat="${cat.id}">
              <span>${isCollapsed ? '▸' : '▾'}</span>
              <span>${cat.name}</span>
              <span class="mono" style="font-size:12px; color:var(--muted);">(${catSkills.length})</span>
            </button>
            <button class="btn btn-sm" data-toggle-cat="${cat.id}">เลือกทั้งหมวด</button>
          </div>
        </td>
      </tr>
    `);

    if (isCollapsed) continue;

    for (const skill of catSkills) {
      const tagLabel =
        skill.strategy === 'pack'
          ? `PACK · ${(skill.knownPackSkills || []).length || '?'} SKILLS`
          : skill.strategy === 'per-agent'
          ? 'PER-AGENT'
          : 'SINGLE';

      const updInfo = state.updates[skill.id];
      const agentsNeedingUpdate = updInfo
        ? visibleAgents.filter((a) => updInfo.hasUpdateMap?.[a.id]).map((a) => a.id)
        : [];

      const starCount = state.catalogStars[skill.id];
      const starBadge = typeof starCount === 'number'
        ? `<span class="trending-stars mono" title="GitHub Stars">★ ${starCount.toLocaleString()}</span>`
        : '';

      rows.push(`
        <tr>
          <td>
            <div class="skill-header-line">
              <span class="skill-name">${escapeHtml(skill.name)}</span>
              <span class="skill-tag mono">${escapeHtml(tagLabel)}</span>
              ${starBadge}
              <a class="repo-link mono" href="${escapeHtml(safeGitHubUrl(skill.repoUrl))}" target="_blank" rel="noreferrer">GitHub ↗</a>
            </div>
            <div class="skill-desc">${escapeHtml(skill.description || '')}</div>
            <div class="skill-row-actions">
              <button class="btn btn-sm" data-row-all="${escapeHtml(skill.id)}">เลือกทุก AI</button>
              ${
                agentsNeedingUpdate.length > 0
                  ? `<button class="update-badge" data-update-skill="${escapeHtml(skill.id)}">⚡ อัปเดตล่าสุด (${agentsNeedingUpdate.length})</button>`
                  : ''
              }
            </div>
          </td>
          ${visibleAgents
            .map((a) => {
              const cell = state.matrix[skill.id]?.[a.id];
              if (cell?.externalMarketplace) {
                return `
                  <td class="agent-cell">
                    <button class="hud-checkbox external" data-ext-skill="${skill.id}" data-ext-agent="${a.id}" title="มีอยู่แล้วใน Plugin ของ ${a.name} (คลิกเพื่อดูรายละเอียดหรือติดตั้งลง skills/)">✓</button>
                    <span class="ext-label">ลงผ่าน Plugin</span>
                  </td>`;
              }
              const initial = Boolean(cell?.installed);
              const current = Boolean(state.draft[skill.id]?.[a.id]);
              let cls = '';
              let icon = '';
              if (current === initial) {
                if (initial) {
                  cls = 'on';
                  icon = '✓';
                }
              } else if (current) {
                cls = 'pending-add';
                icon = '+';
              } else {
                cls = 'pending-rem';
                icon = '−';
              }
              return `
                <td class="agent-cell">
                  <button class="hud-checkbox ${cls}" data-cell-skill="${skill.id}" data-cell-agent="${a.id}">${icon}</button>
                </td>`;
            })
            .join('')}
        </tr>
      `);
    }
  }

  body.innerHTML = rows.join('');

  body.querySelectorAll('[data-collapse-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.collapseCat;
      if (state.collapsedCategories.has(id)) state.collapsedCategories.delete(id);
      else state.collapsedCategories.add(id);
      renderMatrix();
    });
  });

  body.querySelectorAll('[data-toggle-cat]').forEach((btn) => {
    btn.addEventListener('click', () => toggleCategoryAll(btn.dataset.toggleCat));
  });

  body.querySelectorAll('[data-row-all]').forEach((btn) => {
    btn.addEventListener('click', () => toggleRowAll(btn.dataset.rowAll));
  });

  body.querySelectorAll('[data-cell-skill]').forEach((btn) => {
    btn.addEventListener('click', () => toggleCell(btn.dataset.cellSkill, btn.dataset.cellAgent));
  });

  body.querySelectorAll('[data-ext-skill]').forEach((btn) => {
    btn.addEventListener('click', () => toggleCell(btn.dataset.extSkill, btn.dataset.extAgent));
  });

  body.querySelectorAll('[data-update-skill]').forEach((btn) => {
    btn.addEventListener('click', () => updateSkillToLatest(btn.dataset.updateSkill));
  });
}

function renderDiffBar() {
  const changes = getPendingChanges();
  const adds = changes.filter((c) => c.action === 'install').length;
  const rems = changes.filter((c) => c.action === 'uninstall').length;
  const bar = document.getElementById('diffBar');
  const summary = document.getElementById('diffSummary');

  if (changes.length > 0) {
    bar.classList.add('visible');
    summary.innerHTML = `
      <span>รอการบันทึก:</span>
      <span class="diff-add">+${adds} ติดตั้งเพิ่ม</span>
      <span class="diff-rem">−${rems} ถอนการติดตั้ง</span>
    `;
  } else {
    bar.classList.remove('visible');
  }
}

async function runSync(changes, modalTitleText) {
  const modal = document.getElementById('confirmModal');
  const title = document.getElementById('modalTitle');
  const body = document.getElementById('modalBody');
  const footer = document.getElementById('modalFooter');

  title.textContent = modalTitleText;
  body.innerHTML = `
    <p>กำลังดึงไฟล์เวอร์ชันล่าสุดจาก GitHub และซิงก์ข้อมูลลงเครื่อง (${changes.length} รายการ)...</p>
    <div class="progress-track"><div class="progress-bar-indeterminate"></div></div>
    <ul class="modal-list">
      ${changes
        .map((c) => `<li class="${c.action === 'uninstall' ? 'rem' : 'add'}">⏳ ${c.skillId} → ${c.agentId}</li>`)
        .join('')}
    </ul>
  `;
  footer.innerHTML = '';
  modal.classList.add('open');

  try {
    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ changes })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Sync failed');

    const results = data.results || [];
    const failed = results.filter((r) => !r.ok);
    const succeeded = results.filter((r) => r.ok);

    title.textContent = failed.length > 0 ? 'ซิงก์เสร็จสิ้น (มีบางรายการไม่สำเร็จ)' : 'ซิงก์เสร็จสมบูรณ์';
    body.innerHTML = `
      <p style="color:${failed.length > 0 ? 'var(--warn-fg)' : 'var(--add-fg)'}; font-weight:600; margin-bottom:8px;">
        สำเร็จ ${succeeded.length}/${results.length} รายการ
      </p>
      <ul class="modal-list">
        ${results
          .map((r) =>
            r.ok
              ? `<li class="add">✓ ${escapeHtml(r.skillId)} (${escapeHtml(r.agentId)}) — ${r.action === 'uninstall' ? 'ถอนการติดตั้งแล้ว' : 'ติดตั้ง/อัปเดตแล้ว'}</li>`
              : `<li class="rem">✕ ${escapeHtml(r.skillId)} (${escapeHtml(r.agentId)}) — ${escapeHtml(r.error)}</li>`
          )
          .join('')}
      </ul>
    `;

    if (data.state) {
      applyServerState(data.state);
    }
    state.updates = {};
  } catch (err) {
    title.textContent = 'เกิดข้อผิดพลาด';
    body.innerHTML = `<p style="color:var(--rem-fg);">เกิดข้อผิดพลาด: ${escapeHtml(err.message)}</p>`;
  } finally {
    footer.innerHTML = `<button class="btn btn-accent" id="modalCloseDone">ปิดหน้าต่าง</button>`;
    document.getElementById('modalCloseDone').addEventListener('click', () => {
      modal.classList.remove('open');
    });
  }
}

async function updateSkillToLatest(skillId) {
  const updInfo = state.updates[skillId];
  if (!updInfo) return;
  const changes = state.agents
    .filter((a) => updInfo.hasUpdateMap?.[a.id])
    .map((a) => ({ skillId, agentId: a.id, action: 'update' }));
  if (changes.length === 0) return;
  await runSync(changes, `อัปเดต ${skillId} เป็นเวอร์ชันล่าสุด`);
}

// Event Listeners
document.getElementById('searchInput').addEventListener('input', (e) => {
  state.search = e.target.value;
  renderMatrix();
});

document.getElementById('discardBtn').addEventListener('click', () => {
  resetDraft();
  renderMatrix();
  renderDiffBar();
});

document.getElementById('refreshBtn').addEventListener('click', loadState);

document.getElementById('agentFilterBtn').addEventListener('click', () => {
  const modal = document.getElementById('confirmModal');
  const title = document.getElementById('modalTitle');
  const body = document.getElementById('modalBody');
  const footer = document.getElementById('modalFooter');

  const currentVisible = new Set(getVisibleAgents().map((a) => a.id));
  title.textContent = 'เลือก AI ที่ต้องการแสดงในตาราง';
  body.innerHTML = `
    <p style="color:var(--muted); margin-bottom:10px;">ระบบจะจำค่าที่เลือกไว้ให้ทุกครั้งที่เปิดใช้งาน</p>
    <div style="display:flex; gap:8px; margin-bottom:8px;">
      <button class="btn btn-sm" id="afSelectAll">เลือกทั้งหมด</button>
      <button class="btn btn-sm" id="afClearAll">ล้างทั้งหมด</button>
    </div>
    <div class="agent-select-list">
      ${state.agents
        .map(
          (a) => `
        <label class="agent-select-item">
          <div class="agent-select-left">
            <input type="checkbox" value="${escapeHtml(a.id)}" ${currentVisible.has(a.id) ? 'checked' : ''} />
            <span style="font-weight:600;">${escapeHtml(a.fullName)}</span>
          </div>
          <span class="mono" style="font-size:12px; color:var(--muted);">${escapeHtml(a.displayPath)}</span>
        </label>`
        )
        .join('')}
    </div>
  `;
  footer.innerHTML = `
    <button class="btn" id="afCancelBtn">ยกเลิก</button>
    <button class="btn btn-accent" id="afSaveBtn">บันทึกการแสดงผล</button>
  `;
  modal.classList.add('open');

  document.getElementById('afSelectAll').addEventListener('click', () => {
    body.querySelectorAll('input[type="checkbox"]').forEach((cb) => (cb.checked = true));
  });
  document.getElementById('afClearAll').addEventListener('click', () => {
    body.querySelectorAll('input[type="checkbox"]').forEach((cb) => (cb.checked = false));
  });
  document.getElementById('afCancelBtn').addEventListener('click', () => modal.classList.remove('open'));
  document.getElementById('afSaveBtn').addEventListener('click', async () => {
    const selected = Array.from(body.querySelectorAll('input[type="checkbox"]:checked')).map((cb) => cb.value);
    try {
      const res = await fetch('/api/prefs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visibleAgentIds: selected })
      });
      if (!res.ok) throw new Error('บันทึกไม่สำเร็จ');
      state.visibleAgentIds = selected;
      resetDraft();
      renderAll();
      modal.classList.remove('open');
    } catch (err) {
      alert(err.message);
    }
  });
});

document.getElementById('checkUpdatesBtn').addEventListener('click', async () => {
  const btn = document.getElementById('checkUpdatesBtn');
  btn.disabled = true;
  btn.textContent = '⏳ กำลังเช็คอัปเดต...';
  try {
    const res = await fetch('/api/check-updates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}'
    });
    const data = await res.json();
    state.updates = data.updates || {};
    renderMatrix();
  } catch (err) {
    alert(`เช็คอัปเดตไม่สำเร็จ: ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = '⚡ เช็คอัปเดตล่าสุด';
  }
});

document.getElementById('saveBtn').addEventListener('click', () => {
  const changes = getPendingChanges();
  if (changes.length === 0) return;

  const modal = document.getElementById('confirmModal');
  const title = document.getElementById('modalTitle');
  const body = document.getElementById('modalBody');
  const footer = document.getElementById('modalFooter');

  title.textContent = 'ยืนยันการซิงก์สกิล';
  body.innerHTML = `
    <p>รายการที่จะดำเนินการ:</p>
    <ul class="modal-list">
      ${changes
        .map((c) =>
          c.action === 'install'
            ? `<li class="add">+ ติดตั้ง <strong>${c.skillName}</strong> ลงใน <strong>${c.agentName}</strong></li>`
            : `<li class="rem">− ถอน <strong>${c.skillName}</strong> ออกจาก <strong>${c.agentName}</strong></li>`
        )
        .join('')}
    </ul>
  `;
  footer.innerHTML = `
    <button class="btn" id="modalCancelBtn">ยกเลิก</button>
    <button class="btn btn-accent" id="modalConfirmBtn">ยืนยันและดำเนินการ</button>
  `;
  modal.classList.add('open');

  document.getElementById('modalCancelBtn').addEventListener('click', () => {
    modal.classList.remove('open');
  });
  document.getElementById('modalConfirmBtn').addEventListener('click', () => {
    runSync(changes, 'กำลังซิงก์สกิล...');
  });
});

// ==================== GITHUB DISCOVER (TRENDING + SEARCH) ====================
document.querySelectorAll('[data-view-tab]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const view = btn.dataset.viewTab;
    state.activeView = view;
    document.querySelectorAll('[data-view-tab]').forEach((b) => b.classList.toggle('active', b.dataset.viewTab === view));
    document.getElementById('catalogView').style.display = view === 'catalog' ? 'block' : 'none';
    document.getElementById('discoverView').style.display = view === 'discover' ? 'block' : 'none';
    if (view === 'discover' && !state.trendingData && !state.ghSearchData) {
      loadTrending(state.trendingPeriod, false);
    }
  });
});

document.querySelectorAll('#trendingPeriodPills .pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.trendingPeriod = btn.dataset.period;
    state.ghSearchData = null;
    document.querySelectorAll('#trendingPeriodPills .pill').forEach((p) => p.classList.toggle('active', p.dataset.period === state.trendingPeriod));
    loadTrending(state.trendingPeriod, false);
  });
});

document.getElementById('trendingRefreshBtn').addEventListener('click', () => {
  loadTrending(state.trendingPeriod, true);
});

async function loadTrending(period, forceRefresh) {
  const listEl = document.getElementById('discoverList');
  const metaEl = document.getElementById('discoverMeta');
  document.getElementById('trendingHeaderBar').style.display = 'flex';
  document.getElementById('searchHeaderBar').style.display = 'none';
  listEl.innerHTML = `<div class="trending-card" style="justify-content:center; color:var(--muted);">⏳ กำลังดึง Top 10 จาก GitHub...</div>`;

  try {
    const res = await fetch(`/api/trending?period=${encodeURIComponent(period)}&refresh=${forceRefresh ? '1' : '0'}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'โหลดข้อมูลไม่สำเร็จ');
    state.trendingData = data;
    metaEl.textContent = `สร้างตั้งแต่ ${data.sinceDate} · ${data.items.length} อันดับ`;
    renderDiscover();
  } catch (err) {
    listEl.innerHTML = `<div class="trending-card" style="color:var(--rem-fg);">เกิดข้อผิดพลาด: ${escapeHtml(err.message)}</div>`;
  }
}

function renderDiscover() {
  const listEl = document.getElementById('discoverList');
  if (state.ghSearchData) {
    document.getElementById('trendingHeaderBar').style.display = 'none';
    document.getElementById('searchHeaderBar').style.display = 'flex';
    renderGitHubSkillList(listEl, state.ghSearchData.items || [], `ไม่พบสกิล AI ที่ตรงกับ "${state.ghSearchData.keyword}"`);
  } else {
    document.getElementById('trendingHeaderBar').style.display = 'flex';
    document.getElementById('searchHeaderBar').style.display = 'none';
    renderGitHubSkillList(listEl, state.trendingData?.items || [], 'ไม่พบสกิลใหม่ในช่วงเวลานี้บน GitHub');
  }
}

document.getElementById('ghSearchBtn').addEventListener('click', runGitHubSearch);
document.getElementById('ghSearchInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') runGitHubSearch();
});

document.getElementById('ghBackToTrendingBtn').addEventListener('click', () => {
  state.ghSearchData = null;
  document.getElementById('ghSearchInput').value = '';
  if (state.trendingData) {
    renderDiscover();
  } else {
    loadTrending(state.trendingPeriod, false);
  }
});

async function runGitHubSearch() {
  const q = document.getElementById('ghSearchInput').value.trim();
  const listEl = document.getElementById('discoverList');
  const headingEl = document.getElementById('searchResultHeading');
  const metaEl = document.getElementById('searchMeta');
  if (!q) return;

  document.getElementById('trendingHeaderBar').style.display = 'none';
  document.getElementById('searchHeaderBar').style.display = 'flex';
  headingEl.textContent = `ผลการค้นหาทั่ว GitHub: "${q}"`;
  metaEl.textContent = '';
  listEl.innerHTML = `<div class="trending-card" style="justify-content:center; color:var(--muted);">⏳ กำลังค้นหา "${escapeHtml(q)}" บน GitHub...</div>`;

  try {
    const res = await fetch(`/api/github/search?q=${encodeURIComponent(q)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'ค้นหาไม่สำเร็จ');
    state.ghSearchData = data;
    metaEl.textContent = `พบทั้งหมด ${data.totalCount.toLocaleString()} Repo (แสดง Top ${data.items.length})`;
    renderDiscover();
  } catch (err) {
    listEl.innerHTML = `<div class="trending-card" style="color:var(--rem-fg);">เกิดข้อผิดพลาด: ${escapeHtml(err.message)}</div>`;
  }
}

function renderGitHubSkillList(listEl, items, emptyText) {
  if (items.length === 0) {
    listEl.innerHTML = `<div class="trending-card" style="justify-content:center; color:var(--muted);">${emptyText}</div>`;
    return;
  }

  listEl.innerHTML = items
    .map(
      (item) => `
      <div class="trending-card">
        <div class="trending-left">
          <div class="trending-rank mono">#${String(item.rank).padStart(2, '0')}</div>
          <div>
            <div class="skill-header-line">
              <span class="skill-name">${escapeHtml(item.fullName)}</span>
              <span class="trending-stars mono">★ ${item.stars.toLocaleString()}</span>
              <a class="repo-link mono" href="${escapeHtml(safeGitHubUrl(item.repoUrl))}" target="_blank" rel="noreferrer">GitHub ↗</a>
            </div>
            <div class="skill-desc">${escapeHtml(item.description)}</div>
          </div>
        </div>
        <div class="trending-actions">
          ${
            item.inCatalog
              ? `<span class="skill-tag mono" style="color:var(--add-fg); border-color:var(--add-fg);">✓ อยู่ใน Catalog แล้ว</span>`
              : `<button class="btn" data-add-catalog-url="${escapeHtml(item.repoUrl)}">+ เพิ่มเข้า Catalog</button>`
          }
          <button class="btn btn-accent" data-quick-install-url="${escapeHtml(item.repoUrl)}">ติดตั้งลงทุก AI ทันที</button>
        </div>
      </div>`
    )
    .join('');

  listEl.querySelectorAll('[data-add-catalog-url]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = items.find((i) => i.repoUrl === btn.dataset.addCatalogUrl);
      if (item) addTrendingToCatalog(item);
    });
  });

  listEl.querySelectorAll('[data-quick-install-url]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = items.find((i) => i.repoUrl === btn.dataset.quickInstallUrl);
      if (item) quickInstallTrending(item);
    });
  });
}

// (Merged into renderDiscover above)

async function addTrendingToCatalog(item) {
  if (!item) return;

  const modal = document.getElementById('confirmModal');
  const title = document.getElementById('modalTitle');
  const body = document.getElementById('modalBody');
  const footer = document.getElementById('modalFooter');

  title.textContent = `เพิ่ม ${item.name} เข้า Catalog`;
  body.innerHTML = `
    <p>กำลังตรวจสอบโครงสร้างไฟล์ <code>SKILL.md</code> ของ <strong>${escapeHtml(item.fullName)}</strong>...</p>
    <div class="progress-track"><div class="progress-bar-indeterminate"></div></div>
  `;
  footer.innerHTML = '';
  modal.classList.add('open');

  try {
    const res = await fetch('/api/catalog/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        repoUrl: item.repoUrl,
        branch: item.branch,
        name: item.name,
        description: item.description,
        category: 'workflow'
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'เพิ่มไม่สำเร็จ');

    item.inCatalog = true;
    if (data.state) applyServerState(data.state);
    if (state.trendingData) {
      const m = state.trendingData.items.find((i) => i.repoUrl === item.repoUrl);
      if (m) m.inCatalog = true;
    }
    if (state.ghSearchData) {
      const m = state.ghSearchData.items.find((i) => i.repoUrl === item.repoUrl);
      if (m) m.inCatalog = true;
    }
    renderDiscover();

    title.textContent = 'เพิ่มเข้า Catalog สำเร็จ';
    body.innerHTML = `<p style="color:var(--add-fg); font-weight:600;">✓ เพิ่ม <strong>${escapeHtml(data.skill.name)}</strong> (${escapeHtml(data.skill.strategy)}) เข้า <code>catalog.json</code> เรียบร้อยแล้ว</p>`;
  } catch (err) {
    title.textContent = 'ไม่สามารถเพิ่มเข้า Catalog ได้';
    body.innerHTML = `<p style="color:var(--rem-fg);">${escapeHtml(err.message)}</p>`;
  } finally {
    footer.innerHTML = `<button class="btn btn-accent" id="trendCloseBtn">ปิดหน้าต่าง</button>`;
    document.getElementById('trendCloseBtn').addEventListener('click', () => modal.classList.remove('open'));
  }
}

async function quickInstallTrending(item) {
  if (!item) return;

  const modal = document.getElementById('confirmModal');
  const title = document.getElementById('modalTitle');
  const body = document.getElementById('modalBody');
  const footer = document.getElementById('modalFooter');

  title.textContent = `ติดตั้ง ${item.name} ลงทุก AI`;
  body.innerHTML = `
    <p>กำลังดึงไฟล์จาก <strong>${escapeHtml(item.fullName)}</strong> และติดตั้งลง AI ทั้ง ${state.agents.length} ค่ายในเครื่อง...</p>
    <div class="progress-track"><div class="progress-bar-indeterminate"></div></div>
  `;
  footer.innerHTML = '';
  modal.classList.add('open');

  try {
    const res = await fetch('/api/trending/install', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        repoUrl: item.repoUrl,
        branch: item.branch,
        name: item.name,
        description: item.description
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'ติดตั้งไม่สำเร็จ');

    const results = data.results || [];
    const okCount = results.filter((r) => r.ok).length;
    if (data.state) applyServerState(data.state);

    title.textContent = 'ติดตั้งเสร็จสมบูรณ์';
    body.innerHTML = `
      <p style="color:var(--add-fg); font-weight:600; margin-bottom:8px;">ติดตั้งสำเร็จ ${okCount}/${results.length} ค่าย</p>
      <ul class="modal-list">
        ${results.map((r) => (r.ok ? `<li class="add">✓ ${escapeHtml(r.agentId)}</li>` : `<li class="rem">✕ ${escapeHtml(r.agentId)}: ${escapeHtml(r.error)}</li>`)).join('')}
      </ul>
    `;
  } catch (err) {
    title.textContent = 'ติดตั้งไม่สำเร็จ';
    body.innerHTML = `<p style="color:var(--rem-fg);">${escapeHtml(err.message)}</p>`;
  } finally {
    footer.innerHTML = `<button class="btn btn-accent" id="trendInstallClose">ปิดหน้าต่าง</button>`;
    document.getElementById('trendInstallClose').addEventListener('click', () => modal.classList.remove('open'));
  }
}

loadState();
