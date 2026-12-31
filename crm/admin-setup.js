// Admin Setup: Object Manager & User Management
function getSupabaseClient() {
  if (!window.sb) {
    throw new Error('Supabase client is not initialized. Check crm/js/config.js.');
  }
  return window.sb;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function loadAdminSetup() {
  const main = document.getElementById('main-content');
  main.innerHTML = `
    <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-2xl font-bold text-slate-800">Admin Setup</h2>
        <p class="text-sm text-slate-500">Manage Object Manager metadata, custom fields, and user roles.</p>
      </div>
      <div class="flex gap-2">
        <button type="button" onclick="renderObjectManager()" class="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">Object Manager</button>
        <button type="button" onclick="renderUserManagement()" class="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-medium hover:bg-slate-900">Users &amp; Roles</button>
      </div>
    </div>
    <div id="setup-body" class="bg-white rounded-xl shadow-sm border border-slate-200 p-6">Loading...</div>
  `;
  await renderObjectManager();
}

async function renderObjectManager(selectedObj = 'leads') {
  const body = document.getElementById('setup-body');
  let sb;
  try {
    sb = getSupabaseClient();
  } catch (err) {
    body.innerHTML = `<p class="text-sm text-red-600">${escapeHtml(err.message)}</p>`;
    return;
  }

  const { data: objects, error: objError } = await sb
    .from('crm_objects')
    .select('*')
    .order('label');

  if (objError) {
    body.innerHTML = `<p class="text-sm text-red-600">Failed to load objects: ${escapeHtml(objError.message)}</p>`;
    return;
  }

  const activeObj = (objects || []).some((o) => o.api_name === selectedObj)
    ? selectedObj
    : (objects?.[0]?.api_name || 'leads');

  const { data: fields, error: fieldError } = await sb
    .from('crm_fields')
    .select('*')
    .eq('object_api_name', activeObj)
    .order('display_order');

  if (fieldError) {
    body.innerHTML = `<p class="text-sm text-red-600">Failed to load fields: ${escapeHtml(fieldError.message)}</p>`;
    return;
  }

  body.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b">
      <div class="flex items-center gap-3">
        <label for="om-object-select" class="text-sm font-semibold text-slate-700">Object:</label>
        <select id="om-object-select" onchange="renderObjectManager(this.value)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
          ${(objects || []).map((o) => `
            <option value="${escapeHtml(o.api_name)}" ${o.api_name === activeObj ? 'selected' : ''}>
              ${escapeHtml(o.label)} (${escapeHtml(o.api_name)})
            </option>
          `).join('')}
        </select>
      </div>
      <button type="button" onclick="openNewFieldModal('${escapeHtml(activeObj)}')" class="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700">+ New Custom Field</button>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 text-slate-600 border-b">
          <tr>
            <th class="py-3 px-4">Field Label</th>
            <th class="py-3 px-4">API Name</th>
            <th class="py-3 px-4">Data Type</th>
            <th class="py-3 px-4">Required</th>
            <th class="py-3 px-4">Status</th>
            <th class="py-3 px-4">Action</th>
          </tr>
        </thead>
        <tbody class="divide-y">
          ${(fields || []).length === 0 ? `
            <tr><td colspan="6" class="py-6 px-4 text-center text-slate-500">No fields configured for this object yet.</td></tr>
          ` : (fields || []).map((f) => `
            <tr class="hover:bg-slate-50">
              <td class="py-3 px-4 font-medium text-slate-800">${escapeHtml(f.field_label)}</td>
              <td class="py-3 px-4 font-mono text-xs text-slate-500">${escapeHtml(f.field_api_name)}</td>
              <td class="py-3 px-4 uppercase text-xs">${escapeHtml(f.data_type)}</td>
              <td class="py-3 px-4">${f.is_required ? '<span class="text-red-600 font-semibold">Yes</span>' : 'No'}</td>
              <td class="py-3 px-4">
                <span class="px-2 py-1 rounded-full text-xs ${f.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}">
                  ${f.is_active ? 'Active' : 'Hidden'}
                </span>
              </td>
              <td class="py-3 px-4">
                <button type="button" onclick="toggleFieldStatus('${escapeHtml(f.id)}', ${!f.is_active}, '${escapeHtml(activeObj)}')" class="text-blue-600 hover:underline text-xs font-medium">
                  ${f.is_active ? 'Hide' : 'Activate'}
                </button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function openNewFieldModal(objectApi) {
  const modal = document.getElementById('crm-modal');
  document.getElementById('modal-title').textContent = `New Custom Field (${objectApi})`;
  document.getElementById('modal-body').innerHTML = `
    <form id="new-field-form" class="space-y-4">
      <div>
        <label for="nf-label" class="block text-sm font-medium text-slate-700 mb-1">Field Label *</label>
        <input type="text" id="nf-label" required placeholder="e.g. Machine Model" class="w-full border rounded-lg px-3 py-2 text-sm">
      </div>
      <div>
        <label for="nf-type" class="block text-sm font-medium text-slate-700 mb-1">Data Type *</label>
        <select id="nf-type" onchange="document.getElementById('nf-picklist-wrap').classList.toggle('hidden', this.value !== 'picklist')" class="w-full border rounded-lg px-3 py-2 text-sm">
          <option value="text">Text</option>
          <option value="textarea">Long Text</option>
          <option value="number">Number</option>
          <option value="currency">Currency</option>
          <option value="date">Date</option>
          <option value="picklist">Picklist (Dropdown)</option>
          <option value="checkbox">Checkbox</option>
          <option value="phone">Phone</option>
          <option value="email">Email</option>
        </select>
      </div>
      <div id="nf-picklist-wrap" class="hidden">
        <label for="nf-options" class="block text-sm font-medium text-slate-700 mb-1">Picklist Options (comma-separated)</label>
        <input type="text" id="nf-options" placeholder="e.g. Option 1, Option 2, Option 3" class="w-full border rounded-lg px-3 py-2 text-sm">
      </div>
      <div class="flex items-center gap-2">
        <input type="checkbox" id="nf-required" class="rounded">
        <label for="nf-required" class="text-sm text-slate-700">Mark this field as required</label>
      </div>
      <div class="flex justify-end gap-2 pt-3 border-t">
        <button type="button" onclick="closeModal()" class="px-4 py-2 border rounded-lg text-sm">Cancel</button>
        <button type="submit" class="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">Save Field</button>
      </div>
    </form>
  `;
  modal.classList.remove('hidden');

  document.getElementById('new-field-form').onsubmit = async (e) => {
    e.preventDefault();
    let sb;
    try {
      sb = getSupabaseClient();
    } catch (err) {
      alert(err.message);
      return;
    }

    const label = document.getElementById('nf-label').value.trim();
    const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    const apiName = slug || `custom_field_${Date.now()}`;
    const dataType = document.getElementById('nf-type').value;
    const rawOpts = document.getElementById('nf-options').value;
    const picklistOptions = dataType === 'picklist'
      ? rawOpts.split(',').map((s) => s.trim()).filter(Boolean)
      : [];
    const isRequired = document.getElementById('nf-required').checked;

    const { error } = await sb.from('crm_fields').insert({
      object_api_name: objectApi,
      field_label: label,
      field_api_name: apiName,
      data_type: dataType,
      picklist_options: picklistOptions,
      is_required: isRequired,
      is_custom: true
    });

    if (error) {
      alert('Error: ' + error.message);
      return;
    }
    closeModal();
    await renderObjectManager(objectApi);
  };
}

async function toggleFieldStatus(fieldId, newStatus, selectedObj) {
  let sb;
  try {
    sb = getSupabaseClient();
  } catch (err) {
    alert(err.message);
    return;
  }

  const { error } = await sb.from('crm_fields').update({ is_active: newStatus }).eq('id', fieldId);
  if (error) {
    alert('Error: ' + error.message);
    return;
  }
  await renderObjectManager(selectedObj);
}

async function renderUserManagement() {
  const body = document.getElementById('setup-body');
  let sb;
  try {
    sb = getSupabaseClient();
  } catch (err) {
    body.innerHTML = `<p class="text-sm text-red-600">${escapeHtml(err.message)}</p>`;
    return;
  }

  const { data: users, error } = await sb.from('users_profile').select('*').order('created_at');
  if (error) {
    body.innerHTML = `<p class="text-sm text-red-600">Failed to load users: ${escapeHtml(error.message)}</p>`;
    return;
  }

  body.innerHTML = `
    <h3 class="text-lg font-semibold text-slate-800 mb-4">Registered Users &amp; Roles</h3>
    <div class="overflow-x-auto">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 text-slate-600 border-b">
          <tr>
            <th class="py-3 px-4">Name</th>
            <th class="py-3 px-4">Email</th>
            <th class="py-3 px-4">Role</th>
            <th class="py-3 px-4">Status</th>
          </tr>
        </thead>
        <tbody class="divide-y">
          ${(users || []).map((u) => `
            <tr>
              <td class="py-3 px-4 font-medium">${escapeHtml(u.full_name)}</td>
              <td class="py-3 px-4 text-slate-600">${escapeHtml(u.email)}</td>
              <td class="py-3 px-4">
                <select onchange="updateUserRole('${escapeHtml(u.id)}', this.value)" class="border rounded px-2 py-1 text-xs">
                  ${['Admin', 'Manager', 'Sales Rep', 'Service Agent'].map((r) => `
                    <option value="${r}" ${u.role === r ? 'selected' : ''}>${r}</option>
                  `).join('')}
                </select>
              </td>
              <td class="py-3 px-4">
                <button type="button" onclick="toggleUserActive('${escapeHtml(u.id)}', ${!u.is_active})" class="px-2 py-1 rounded text-xs font-medium ${u.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}">
                  ${u.is_active ? 'Active' : 'Inactive'}
                </button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

async function updateUserRole(userId, newRole) {
  let sb;
  try {
    sb = getSupabaseClient();
  } catch (err) {
    alert(err.message);
    return;
  }

  const { error } = await sb.from('users_profile').update({ role: newRole }).eq('id', userId);
  if (error) alert('Error: ' + error.message);
}

async function toggleUserActive(userId, newStatus) {
  let sb;
  try {
    sb = getSupabaseClient();
  } catch (err) {
    alert(err.message);
    return;
  }

  const { error } = await sb.from('users_profile').update({ is_active: newStatus }).eq('id', userId);
  if (error) {
    alert('Error: ' + error.message);
    return;
  }
  await renderUserManagement();
}
