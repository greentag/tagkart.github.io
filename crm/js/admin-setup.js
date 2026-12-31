// Admin Setup: Object Manager & User Management
async function loadAdminSetup() {
  const main = document.getElementById('main-content');
  main.innerHTML = `
    <div class="mb-6 flex items-center justify-between">
      <div>
        <h2 class="text-2xl font-bold text-slate-800">⚙️ Admin Setup</h2>
        <p class="text-sm text-slate-500">Object Manager aur Users yahan se manage karein</p>
      </div>
      <div class="flex gap-2">
        <button onclick="renderObjectManager()" class="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">Object Manager</button>
        <button onclick="renderUserManagement()" class="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-medium hover:bg-slate-900">Users & Roles</button>
      </div>
    </div>
    <div id="setup-body" class="bg-white rounded-xl shadow-sm border border-slate-200 p-6">Loading...</div>
  `;
  renderObjectManager();
}

async function renderObjectManager(selectedObj = 'leads') {
  const body = document.getElementById('setup-body');
  const { data: objects } = await sb.from('crm_objects').select('*').order('label');
  const { data: fields } = await sb
    .from('crm_fields')
    .select('*')
    .eq('object_api_name', selectedObj)
    .order('display_order');

  body.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b">
      <div class="flex items-center gap-3">
        <label class="text-sm font-semibold text-slate-700">Object Chunein:</label>
        <select id="om-object-select" onchange="renderObjectManager(this.value)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
          ${(objects || []).map(o => `<option value="${o.api_name}" ${o.api_name === selectedObj ? 'selected' : ''}>${o.label} (${o.api_name})</option>`).join('')}
        </select>
      </div>
      <button onclick="openNewFieldModal('${selectedObj}')" class="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700">+ New Custom Field</button>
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
          ${(fields || []).map(f => `
            <tr class="hover:bg-slate-50">
              <td class="py-3 px-4 font-medium text-slate-800">${f.field_label}</td>
              <td class="py-3 px-4 font-mono text-xs text-slate-500">${f.field_api_name}</td>
              <td class="py-3 px-4 uppercase text-xs">${f.data_type}</td>
              <td class="py-3 px-4">${f.is_required ? '<span class="text-red-600 font-semibold">Yes</span>' : 'No'}</td>
              <td class="py-3 px-4">
                <span class="px-2 py-1 rounded-full text-xs ${f.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}">
                  ${f.is_active ? 'Active' : 'Hidden'}
                </span>
              </td>
              <td class="py-3 px-4">
                <button onclick="toggleFieldStatus('${f.id}', ${!f.is_active}, '${selectedObj}')" class="text-blue-600 hover:underline text-xs font-medium">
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
  document.getElementById('modal-title').innerText = `New Custom Field (${objectApi})`;
  document.getElementById('modal-body').innerHTML = `
    <form id="new-field-form" class="space-y-4">
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Field Label *</label>
        <input type="text" id="nf-label" required placeholder="e.g. Machine Model" class="w-full border rounded-lg px-3 py-2 text-sm">
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Data Type *</label>
        <select id="nf-type" onchange="document.getElementById('nf-picklist-wrap').classList.toggle('hidden', this.value !== 'picklist')" class="w-full border rounded-lg px-3 py-2 text-sm">
          <option value="text">Text</option>
          <option value="textarea">Long Text</option>
          <option value="number">Number</option>
          <option value="currency">Currency (₹)</option>
          <option value="date">Date</option>
          <option value="picklist">Picklist (Dropdown)</option>
          <option value="checkbox">Checkbox</option>
          <option value="phone">Phone</option>
          <option value="email">Email</option>
        </select>
      </div>
      <div id="nf-picklist-wrap" class="hidden">
        <label class="block text-sm font-medium text-slate-700 mb-1">Picklist Options (comma se alag karein)</label>
        <input type="text" id="nf-options" placeholder="e.g. Option 1, Option 2, Option 3" class="w-full border rounded-lg px-3 py-2 text-sm">
      </div>
      <div class="flex items-center gap-2">
        <input type="checkbox" id="nf-required" class="rounded">
        <label for="nf-required" class="text-sm text-slate-700">Is field ko Required banayein</label>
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
    const label = document.getElementById('nf-label').value.trim();
    const apiName = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    const dataType = document.getElementById('nf-type').value;
    const rawOpts = document.getElementById('nf-options').value;
    const picklistOptions = dataType === 'picklist' ? rawOpts.split(',').map(s => s.trim()).filter(Boolean) : [];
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

    if (error) return alert('Error: ' + error.message);
    closeModal();
    renderObjectManager(objectApi);
  };
}

async function toggleFieldStatus(fieldId, newStatus, selectedObj) {
  const { error } = await sb.from('crm_fields').update({ is_active: newStatus }).eq('id', fieldId);
  if (error) return alert('Error: ' + error.message);
  renderObjectManager(selectedObj);
}

async function renderUserManagement() {
  const body = document.getElementById('setup-body');
  const { data: users } = await sb.from('users_profile').select('*').order('created_at');

  body.innerHTML = `
    <h3 class="text-lg font-semibold text-slate-800 mb-4">Registered Users & Roles</h3>
    <div class="overflow-x-auto">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 text-slate-600 border-b">
          <tr>
            <th class="py-3 px-4">Name</th>
            <th class="py-3 px-4">Email</th>
            <th class="py-3 px-4">Role</th>
            <th class="py-3 px-4">Active</th>
          </tr>
        </thead>
        <tbody class="divide-y">
          ${(users || []).map(u => `
            <tr>
              <td class="py-3 px-4 font-medium">${u.full_name}</td>
              <td class="py-3 px-4 text-slate-600">${u.email}</td>
              <td class="py-3 px-4">
                <select onchange="updateUserRole('${u.id}', this.value)" class="border rounded px-2 py-1 text-xs">
                  ${['Admin', 'Manager', 'Sales Rep', 'Service Agent'].map(r => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${r}</option>`).join('')}
                </select>
              </td>
              <td class="py-3 px-4">
                <button onclick="toggleUserActive('${u.id}', ${!u.is_active})" class="px-2 py-1 rounded text-xs font-medium ${u.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}">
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
  const { error } = await sb.from('users_profile').update({ role: newRole }).eq('id', userId);
  if (error) alert('Error: ' + error.message);
}

async function toggleUserActive(userId, newStatus) {
  const { error } = await sb.from('users_profile').update({ is_active: newStatus }).eq('id', userId);
  if (error) return alert('Error: ' + error.message);
  renderUserManagement();
}
