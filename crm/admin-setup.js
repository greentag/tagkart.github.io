// Dhami Group CRM - Admin Setup
// Users, Profiles, Role Hierarchy, Permission Sets & Object Manager

function getSupabaseClient() {
  if (!window.sb) {
    throw new Error('Supabase client is not initialized. Check crm/config.js.');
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

function showSetupToast(message, isError = false) {
  const existing = document.getElementById('setup-toast');
  if (existing) existing.remove();

  const el = document.createElement('div');
  el.id = 'setup-toast';
  el.className = `fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg shadow-lg text-sm font-medium text-white ${
    isError ? 'bg-red-600' : 'bg-slate-900'
  }`;
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

// ============================================================
// EFFECTIVE PERMISSIONS HELPER (Profile OR Assigned Permission Sets)
// ============================================================
async function loadEffectivePermissions(userId) {
  const sb = getSupabaseClient();
  const empty = { isAdmin: false, byObject: {} };
  if (!userId) return empty;

  const { data: profile } = await sb
    .from('users_profile')
    .select('id, role, is_active, is_frozen, profile_id')
    .eq('id', userId)
    .single();

  if (!profile || !profile.is_active || profile.is_frozen) {
    return empty;
  }

  if (profile.role === 'Admin') {
    window.__effectivePermissions = { isAdmin: true, byObject: {} };
    return window.__effectivePermissions;
  }

  const byObject = {};
  const mergePerms = (rows) => {
    (rows || []).forEach((r) => {
      const curr = byObject[r.object_api_name] || {
        can_create: false,
        can_read: false,
        can_edit: false,
        can_delete: false,
        view_all: false,
      };
      byObject[r.object_api_name] = {
        can_create: curr.can_create || Boolean(r.can_create),
        can_read: curr.can_read || Boolean(r.can_read),
        can_edit: curr.can_edit || Boolean(r.can_edit),
        can_delete: curr.can_delete || Boolean(r.can_delete),
        view_all: curr.view_all || Boolean(r.view_all),
      };
    });
  };

  if (profile.profile_id) {
    const { data: profPerms } = await sb
      .from('profile_object_permissions')
      .select('object_api_name, can_create, can_read, can_edit, can_delete, view_all')
      .eq('profile_id', profile.profile_id);
    mergePerms(profPerms);
  }

  const { data: assignedSets } = await sb
    .from('user_permission_sets')
    .select('permission_set_id')
    .eq('user_id', userId);

  const permSetIds = (assignedSets || []).map((x) => x.permission_set_id);
  if (permSetIds.length > 0) {
    const { data: psPerms } = await sb
      .from('permission_set_object_permissions')
      .select('object_api_name, can_create, can_read, can_edit, can_delete, view_all')
      .in('permission_set_id', permSetIds);
    mergePerms(psPerms);
  }

  window.__effectivePermissions = { isAdmin: false, byObject };
  return window.__effectivePermissions;
}

function canUserObjectAction(objectApi, action) {
  const perms = window.__effectivePermissions;
  if (!perms) return false;
  if (perms.isAdmin) return true;
  const map = {
    create: 'can_create',
    read: 'can_read',
    edit: 'can_edit',
    delete: 'can_delete',
    view_all: 'view_all',
  };
  const col = map[action];
  if (!col) return false;
  return Boolean(perms.byObject?.[objectApi]?.[col]);
}

// ============================================================
// SETUP SHELL
// ============================================================
async function loadAdminSetup(defaultTab = 'users') {
  const main = document.getElementById('main-content');
  main.innerHTML = `
    <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-2xl font-bold text-slate-800">Setup</h2>
        <p class="text-sm text-slate-500">Manage users, profiles, role hierarchy, permission sets, and object metadata.</p>
      </div>
      <div id="setup-tabs" class="flex flex-wrap gap-2">
        <button type="button" data-tab="users" onclick="renderUserManagement()" class="setup-tab px-3.5 py-2 rounded-lg text-sm font-medium border">Users</button>
        <button type="button" data-tab="profiles" onclick="renderProfilesMatrix()" class="setup-tab px-3.5 py-2 rounded-lg text-sm font-medium border">Profiles</button>
        <button type="button" data-tab="roles" onclick="renderRoleHierarchy()" class="setup-tab px-3.5 py-2 rounded-lg text-sm font-medium border">Role Hierarchy</button>
        <button type="button" data-tab="perms" onclick="renderPermissionSets()" class="setup-tab px-3.5 py-2 rounded-lg text-sm font-medium border">Permission Sets</button>
        <button type="button" data-tab="objects" onclick="renderObjectManager()" class="setup-tab px-3.5 py-2 rounded-lg text-sm font-medium border">Object Manager</button>
      </div>
    </div>
    <div id="setup-body" class="bg-white rounded-xl shadow-sm border border-slate-200 p-6">Loading...</div>
  `;

  if (defaultTab === 'objects') return renderObjectManager();
  if (defaultTab === 'profiles') return renderProfilesMatrix();
  if (defaultTab === 'roles') return renderRoleHierarchy();
  if (defaultTab === 'perms') return renderPermissionSets();
  return renderUserManagement();
}

function setActiveSetupTab(tabName) {
  document.querySelectorAll('.setup-tab').forEach((btn) => {
    const active = btn.getAttribute('data-tab') === tabName;
    btn.className = active
      ? 'setup-tab px-3.5 py-2 rounded-lg text-sm font-medium bg-slate-900 text-white border border-slate-900'
      : 'setup-tab px-3.5 py-2 rounded-lg text-sm font-medium bg-white text-slate-700 border border-slate-300 hover:bg-slate-50';
  });
}

// ============================================================
// 1. USERS (CREATE VIA EDGE FUNCTION, EDIT, FREEZE, ACTIVATE)
// ============================================================
async function renderUserManagement() {
  setActiveSetupTab('users');
  const body = document.getElementById('setup-body');
  let sb;
  try {
    sb = getSupabaseClient();
  } catch (err) {
    body.innerHTML = `<p class="text-sm text-red-600">${escapeHtml(err.message)}</p>`;
    return;
  }

  const [usersRes, profilesRes, rolesRes] = await Promise.all([
    sb.from('users_profile').select('*').order('created_at'),
    sb.from('crm_profiles').select('*').order('profile_name'),
    sb.from('crm_roles').select('*').order('role_name'),
  ]);

  if (usersRes.error) {
    body.innerHTML = `<p class="text-sm text-red-600">Failed to load users: ${escapeHtml(usersRes.error.message)}</p>`;
    return;
  }

  const users = usersRes.data || [];
  const profiles = profilesRes.data || [];
  const roles = rolesRes.data || [];

  const profileMap = Object.fromEntries(profiles.map((p) => [p.id, p.profile_name]));
  const roleMap = Object.fromEntries(roles.map((r) => [r.id, r.role_name]));
  const userMap = Object.fromEntries(users.map((u) => [u.id, u.full_name]));

  window.__setupCache = { users, profiles, roles };

  body.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b">
      <div>
        <h3 class="text-lg font-semibold text-slate-800">Users (${users.length})</h3>
        <p class="text-xs text-slate-500">Provision accounts, assign profiles and roles, set reporting managers, or freeze access.</p>
      </div>
      <button type="button" onclick="openNewUserModal()" class="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700">+ New User</button>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 text-slate-600 border-b">
          <tr>
            <th class="py-3 px-3">Name</th>
            <th class="py-3 px-3">Email</th>
            <th class="py-3 px-3">Profile</th>
            <th class="py-3 px-3">Role</th>
            <th class="py-3 px-3">Manager</th>
            <th class="py-3 px-3">Status</th>
            <th class="py-3 px-3">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y">
          ${users.map((u) => `
            <tr class="hover:bg-slate-50">
              <td class="py-3 px-3">
                <div class="font-medium text-slate-800">${escapeHtml(u.full_name)}</div>
                <div class="text-xs text-slate-400">${escapeHtml(u.title || u.department || '')}</div>
              </td>
              <td class="py-3 px-3 text-slate-600">${escapeHtml(u.email)}</td>
              <td class="py-3 px-3 text-xs">${escapeHtml(profileMap[u.profile_id] || '-')}</td>
              <td class="py-3 px-3 text-xs">${escapeHtml(roleMap[u.role_id] || u.role || '-')}</td>
              <td class="py-3 px-3 text-xs text-slate-600">${escapeHtml(userMap[u.manager_id] || '-')}</td>
              <td class="py-3 px-3">
                <span class="px-2 py-1 rounded-full text-xs ${
                  u.is_frozen
                    ? 'bg-amber-100 text-amber-800'
                    : (u.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700')
                }">
                  ${u.is_frozen ? 'Frozen' : (u.is_active ? 'Active' : 'Inactive')}
                </span>
              </td>
              <td class="py-3 px-3 whitespace-nowrap space-x-2">
                <button type="button" onclick="openEditUserModal('${escapeHtml(u.id)}')" class="text-blue-600 hover:underline text-xs font-medium">Edit</button>
                <button type="button" onclick="toggleUserFreeze('${escapeHtml(u.id)}', ${!u.is_frozen})" class="text-amber-700 hover:underline text-xs font-medium">
                  ${u.is_frozen ? 'Unfreeze' : 'Freeze'}
                </button>
                <button type="button" onclick="toggleUserActive('${escapeHtml(u.id)}', ${!u.is_active})" class="text-slate-600 hover:underline text-xs font-medium">
                  ${u.is_active ? 'Deactivate' : 'Activate'}
                </button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function openNewUserModal() {
  const { profiles = [], roles = [], users = [] } = window.__setupCache || {};
  const modal = document.getElementById('crm-modal');
  document.getElementById('modal-title').textContent = 'New User';
  document.getElementById('modal-body').innerHTML = `
    <form id="new-user-form" class="space-y-3">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
          <input type="text" id="nu-name" required class="w-full border rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Email *</label>
          <input type="email" id="nu-email" required class="w-full border rounded-lg px-3 py-2 text-sm">
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Department</label>
          <input type="text" id="nu-dept" placeholder="Sales / Service" class="w-full border rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Mobile</label>
          <input type="text" id="nu-mobile" class="w-full border rounded-lg px-3 py-2 text-sm">
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Access Level</label>
          <select id="nu-role" class="w-full border rounded-lg px-2.5 py-2 text-sm">
            ${['Sales Rep', 'Service Agent', 'Manager', 'Admin'].map((r) => `<option value="${r}">${r}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Profile</label>
          <select id="nu-profile" class="w-full border rounded-lg px-2.5 py-2 text-sm">
            <option value="">-- Select --</option>
            ${profiles.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.profile_name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Role</label>
          <select id="nu-role-id" class="w-full border rounded-lg px-2.5 py-2 text-sm">
            <option value="">-- Select --</option>
            ${roles.map((r) => `<option value="${escapeHtml(r.id)}">${escapeHtml(r.role_name)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Reporting Manager</label>
        <select id="nu-manager" class="w-full border rounded-lg px-2.5 py-2 text-sm">
          <option value="">-- None --</option>
          ${users.map((u) => `<option value="${escapeHtml(u.id)}">${escapeHtml(u.full_name)} (${escapeHtml(u.email)})</option>`).join('')}
        </select>
      </div>
      <div class="flex items-center gap-2 pt-1">
        <input type="checkbox" id="nu-invite" class="rounded">
        <label for="nu-invite" class="text-xs text-slate-700">Send email invite instead of setting a temporary password</label>
      </div>
      <div id="nu-pass-wrap">
        <label class="block text-xs font-medium text-slate-700 mb-1">Temporary Password (min 6 chars)</label>
        <input type="password" id="nu-password" minlength="6" class="w-full border rounded-lg px-3 py-2 text-sm">
      </div>
      <p id="nu-error" class="text-xs text-red-600"></p>
      <div class="flex justify-end gap-2 pt-3 border-t">
        <button type="button" onclick="closeModal()" class="px-4 py-2 border rounded-lg text-sm">Cancel</button>
        <button type="submit" id="nu-submit" class="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">Create User</button>
      </div>
    </form>
  `;
  modal.classList.remove('hidden');

  document.getElementById('nu-invite').onchange = (e) => {
    document.getElementById('nu-pass-wrap').classList.toggle('hidden', e.target.checked);
  };

  document.getElementById('new-user-form').onsubmit = async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('nu-error');
    const btn = document.getElementById('nu-submit');
    errEl.textContent = '';

    const sendInvite = document.getElementById('nu-invite').checked;
    const password = document.getElementById('nu-password').value;
    if (!sendInvite && password.length < 6) {
      errEl.textContent = 'Temporary password must be at least 6 characters.';
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Creating...';

    try {
      const sb = getSupabaseClient();
      const { data, error } = await sb.functions.invoke('create-crm-user', {
        body: {
          full_name: document.getElementById('nu-name').value.trim(),
          email: document.getElementById('nu-email').value.trim(),
          department: document.getElementById('nu-dept').value.trim() || null,
          mobile: document.getElementById('nu-mobile').value.trim() || null,
          role: document.getElementById('nu-role').value,
          profile_id: document.getElementById('nu-profile').value || null,
          role_id: document.getElementById('nu-role-id').value || null,
          manager_id: document.getElementById('nu-manager').value || null,
          send_invite: sendInvite,
          password: sendInvite ? null : password,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      closeModal();
      showSetupToast('User created.');
      await renderUserManagement();
    } catch (err) {
      errEl.textContent = err.message || 'Failed to create user.';
      btn.disabled = false;
      btn.textContent = 'Create User';
    }
  };
}

function openEditUserModal(userId) {
  const { users = [], profiles = [], roles = [] } = window.__setupCache || {};
  const user = users.find((u) => u.id === userId);
  if (!user) return;

  const modal = document.getElementById('crm-modal');
  document.getElementById('modal-title').textContent = `Edit User: ${user.full_name}`;
  document.getElementById('modal-body').innerHTML = `
    <form id="edit-user-form" class="space-y-3">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
          <input type="text" id="eu-name" required value="${escapeHtml(user.full_name)}" class="w-full border rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Title</label>
          <input type="text" id="eu-title" value="${escapeHtml(user.title || '')}" class="w-full border rounded-lg px-3 py-2 text-sm">
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Department</label>
          <input type="text" id="eu-dept" value="${escapeHtml(user.department || '')}" class="w-full border rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Mobile</label>
          <input type="text" id="eu-mobile" value="${escapeHtml(user.mobile || '')}" class="w-full border rounded-lg px-3 py-2 text-sm">
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Access Level</label>
          <select id="eu-role" class="w-full border rounded-lg px-2.5 py-2 text-sm">
            ${['Admin', 'Manager', 'Sales Rep', 'Service Agent'].map((r) => `<option value="${r}" ${user.role === r ? 'selected' : ''}>${r}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Profile</label>
          <select id="eu-profile" class="w-full border rounded-lg px-2.5 py-2 text-sm">
            <option value="">-- Select --</option>
            ${profiles.map((p) => `<option value="${escapeHtml(p.id)}" ${user.profile_id === p.id ? 'selected' : ''}>${escapeHtml(p.profile_name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Role</label>
          <select id="eu-role-id" class="w-full border rounded-lg px-2.5 py-2 text-sm">
            <option value="">-- Select --</option>
            ${roles.map((r) => `<option value="${escapeHtml(r.id)}" ${user.role_id === r.id ? 'selected' : ''}>${escapeHtml(r.role_name)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Reporting Manager</label>
        <select id="eu-manager" class="w-full border rounded-lg px-2.5 py-2 text-sm">
          <option value="">-- None --</option>
          ${users.filter((u) => u.id !== user.id).map((u) => `<option value="${escapeHtml(u.id)}" ${user.manager_id === u.id ? 'selected' : ''}>${escapeHtml(u.full_name)}</option>`).join('')}
        </select>
      </div>
      <div class="flex justify-end gap-2 pt-3 border-t">
        <button type="button" onclick="closeModal()" class="px-4 py-2 border rounded-lg text-sm">Cancel</button>
        <button type="submit" class="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">Save Changes</button>
      </div>
    </form>
  `;
  modal.classList.remove('hidden');

  document.getElementById('edit-user-form').onsubmit = async (e) => {
    e.preventDefault();
    const sb = getSupabaseClient();
    const { error } = await sb.from('users_profile').update({
      full_name: document.getElementById('eu-name').value.trim(),
      title: document.getElementById('eu-title').value.trim() || null,
      department: document.getElementById('eu-dept').value.trim() || null,
      mobile: document.getElementById('eu-mobile').value.trim() || null,
      role: document.getElementById('eu-role').value,
      profile_id: document.getElementById('eu-profile').value || null,
      role_id: document.getElementById('eu-role-id').value || null,
      manager_id: document.getElementById('eu-manager').value || null,
    }).eq('id', userId);

    if (error) return showSetupToast('Error: ' + error.message, true);
    closeModal();
    showSetupToast('User updated.');
    await renderUserManagement();
  };
}

async function toggleUserFreeze(userId, freeze) {
  const sb = getSupabaseClient();
  const { error } = await sb.from('users_profile').update({ is_frozen: freeze }).eq('id', userId);
  if (error) return showSetupToast('Error: ' + error.message, true);
  showSetupToast(freeze ? 'User frozen.' : 'User unfrozen.');
  await renderUserManagement();
}

async function toggleUserActive(userId, active) {
  const sb = getSupabaseClient();
  const { error } = await sb.from('users_profile').update({ is_active: active }).eq('id', userId);
  if (error) return showSetupToast('Error: ' + error.message, true);
  showSetupToast(active ? 'User activated.' : 'User deactivated.');
  await renderUserManagement();
}

// ============================================================
// 2. PROFILES (CREATE, CLONE, EDIT, DELETE + CRUD MATRIX)
// ============================================================
async function renderProfilesMatrix(selectedProfileId = null) {
  setActiveSetupTab('profiles');
  const body = document.getElementById('setup-body');
  const sb = getSupabaseClient();

  const [profilesRes, objectsRes] = await Promise.all([
    sb.from('crm_profiles').select('*').order('profile_name'),
    sb.from('crm_objects').select('*').order('label'),
  ]);

  const profiles = profilesRes.data || [];
  const objects = objectsRes.data || [];
  const activeProfile = profiles.find((p) => p.id === selectedProfileId) || profiles[0] || null;
  const activeProfileId = activeProfile?.id || null;

  const { data: perms = [] } = activeProfileId
    ? await sb.from('profile_object_permissions').select('*').eq('profile_id', activeProfileId)
    : { data: [] };

  const permMap = Object.fromEntries(perms.map((p) => [p.object_api_name, p]));
  window.__profilesCache = { profiles, activeProfile, perms };

  body.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b">
      <div class="flex flex-wrap items-center gap-3">
        <label class="text-sm font-semibold text-slate-700">Profile:</label>
        <select onchange="renderProfilesMatrix(this.value)" class="border rounded-lg px-3 py-2 text-sm">
          ${profiles.map((p) => `<option value="${escapeHtml(p.id)}" ${p.id === activeProfileId ? 'selected' : ''}>${escapeHtml(p.profile_name)}${p.is_system ? ' (System)' : ''}</option>`).join('')}
        </select>
        ${activeProfile ? `
          <button type="button" onclick="openProfileModal('edit')" class="px-3 py-1.5 border rounded-lg text-xs font-medium hover:bg-slate-50">Edit</button>
          <button type="button" onclick="openProfileModal('clone')" class="px-3 py-1.5 border rounded-lg text-xs font-medium text-blue-600 hover:bg-blue-50">Clone</button>
          ${!activeProfile.is_system ? `<button type="button" onclick="deleteProfile('${escapeHtml(activeProfile.id)}')" class="px-3 py-1.5 border border-red-200 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50">Delete</button>` : ''}
        ` : ''}
      </div>
      <button type="button" onclick="openProfileModal('new')" class="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700">+ New Profile</button>
    </div>

    ${activeProfile?.description ? `<p class="text-xs text-slate-500 mb-4">${escapeHtml(activeProfile.description)}</p>` : ''}

    <div class="overflow-x-auto border rounded-lg">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 text-slate-600 border-b">
          <tr>
            <th class="py-3 px-4">Object</th>
            <th class="py-3 px-3 text-center">Create</th>
            <th class="py-3 px-3 text-center">Read</th>
            <th class="py-3 px-3 text-center">Edit</th>
            <th class="py-3 px-3 text-center">Delete</th>
            <th class="py-3 px-3 text-center">View All</th>
          </tr>
        </thead>
        <tbody class="divide-y">
          ${objects.map((o) => {
            const p = permMap[o.api_name] || {};
            return `
              <tr class="hover:bg-slate-50">
                <td class="py-3 px-4 font-medium">${escapeHtml(o.label)} <span class="text-xs text-slate-400 font-mono">(${escapeHtml(o.api_name)})</span></td>
                ${['can_create', 'can_read', 'can_edit', 'can_delete', 'view_all'].map((col) => `
                  <td class="py-3 px-3 text-center">
                    <input type="checkbox" ${p[col] ? 'checked' : ''}
                      onchange="saveProfilePermission('${escapeHtml(activeProfileId)}', '${escapeHtml(o.api_name)}', '${col}', this.checked)">
                  </td>
                `).join('')}
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function openProfileModal(mode = 'new') {
  const { activeProfile, perms = [] } = window.__profilesCache || {};
  const isEdit = mode === 'edit' && activeProfile;
  const isClone = mode === 'clone' && activeProfile;

  const modal = document.getElementById('crm-modal');
  document.getElementById('modal-title').textContent = isEdit
    ? `Edit Profile: ${activeProfile.profile_name}`
    : (isClone ? `Clone Profile: ${activeProfile.profile_name}` : 'New Profile');

  document.getElementById('modal-body').innerHTML = `
    <form id="profile-form" class="space-y-3">
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Profile Name *</label>
        <input type="text" id="pf-name" required
          value="${isEdit ? escapeHtml(activeProfile.profile_name) : (isClone ? escapeHtml(activeProfile.profile_name + ' Copy') : '')}"
          placeholder="e.g. Custom Sales Profile" class="w-full border rounded-lg px-3 py-2 text-sm">
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Description</label>
        <textarea id="pf-desc" rows="2" class="w-full border rounded-lg px-3 py-2 text-sm">${isEdit || isClone ? escapeHtml(activeProfile.description || '') : ''}</textarea>
      </div>
      <div class="flex justify-end gap-2 pt-3 border-t">
        <button type="button" onclick="closeModal()" class="px-4 py-2 border rounded-lg text-sm">Cancel</button>
        <button type="submit" class="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">
          ${isEdit ? 'Save Changes' : (isClone ? 'Clone Profile' : 'Create Profile')}
        </button>
      </div>
    </form>
  `;
  modal.classList.remove('hidden');

  document.getElementById('profile-form').onsubmit = async (e) => {
    e.preventDefault();
    const sb = getSupabaseClient();
    const name = document.getElementById('pf-name').value.trim();
    const description = document.getElementById('pf-desc').value.trim() || null;

    if (isEdit) {
      const { error } = await sb.from('crm_profiles').update({ profile_name: name, description }).eq('id', activeProfile.id);
      if (error) return showSetupToast('Error: ' + error.message, true);
      closeModal();
      showSetupToast('Profile updated.');
      return renderProfilesMatrix(activeProfile.id);
    }

    const { data, error } = await sb.from('crm_profiles').insert({ profile_name: name, description, is_system: false }).select().single();
    if (error) return showSetupToast('Error: ' + error.message, true);

    if (isClone && perms.length > 0) {
      const clonedPerms = perms.map((p) => ({
        profile_id: data.id,
        object_api_name: p.object_api_name,
        can_create: p.can_create,
        can_read: p.can_read,
        can_edit: p.can_edit,
        can_delete: p.can_delete,
        view_all: p.view_all,
      }));
      await sb.from('profile_object_permissions').insert(clonedPerms);
    }

    closeModal();
    showSetupToast(isClone ? 'Profile cloned.' : 'Profile created.');
    return renderProfilesMatrix(data.id);
  };
}

async function deleteProfile(profileId) {
  if (!confirm('Delete this profile? Assigned users will be unlinked.')) return;
  const sb = getSupabaseClient();
  const { error } = await sb.from('crm_profiles').delete().eq('id', profileId);
  if (error) return showSetupToast('Error: ' + error.message, true);
  showSetupToast('Profile deleted.');
  await renderProfilesMatrix();
}

async function saveProfilePermission(profileId, objectApi, field, value) {
  const sb = getSupabaseClient();
  const { error } = await sb.from('profile_object_permissions').upsert({
    profile_id: profileId,
    object_api_name: objectApi,
    [field]: value,
  }, { onConflict: 'profile_id,object_api_name' });
  if (error) return showSetupToast('Error: ' + error.message, true);
  showSetupToast('Profile permission saved.');
}

// ============================================================
// 3. ROLE HIERARCHY (CREATE, EDIT/REPARENT, DELETE)
// ============================================================
async function renderRoleHierarchy() {
  setActiveSetupTab('roles');
  const body = document.getElementById('setup-body');
  const sb = getSupabaseClient();
  const { data: roles = [] } = await sb.from('crm_roles').select('*').order('role_name');
  window.__rolesCache = roles;

  const childrenMap = {};
  roles.forEach((r) => {
    const key = r.parent_role_id || 'ROOT';
    if (!childrenMap[key]) childrenMap[key] = [];
    childrenMap[key].push(r);
  });

  function renderTree(parentKey, depth = 0) {
    const items = childrenMap[parentKey] || [];
    if (!items.length) return '';
    return `<ul class="space-y-2 ${depth > 0 ? 'ml-6 pl-4 border-l-2 border-slate-200 mt-2' : ''}">
      ${items.map((r) => `
        <li>
          <div class="inline-flex flex-wrap items-center gap-3 px-3 py-2 rounded-lg bg-slate-50 border text-sm">
            <div>
              <span class="font-semibold text-slate-800">${escapeHtml(r.role_name)}</span>
              ${r.description ? `<span class="text-xs text-slate-400 ml-1">(${escapeHtml(r.description)})</span>` : ''}
            </div>
            <div class="flex items-center gap-2 text-xs">
              <button type="button" onclick="openRoleModal('${escapeHtml(r.id)}')" class="text-blue-600 hover:underline font-medium">Edit</button>
              <button type="button" onclick="deleteRole('${escapeHtml(r.id)}')" class="text-red-600 hover:underline font-medium">Delete</button>
            </div>
          </div>
          ${renderTree(r.id, depth + 1)}
        </li>
      `).join('')}
    </ul>`;
  }

  body.innerHTML = `
    <div class="flex items-center justify-between mb-5 pb-4 border-b">
      <div>
        <h3 class="text-lg font-semibold text-slate-800">Role Hierarchy</h3>
        <p class="text-xs text-slate-500">Create, edit, reparent, or delete roles in the reporting hierarchy.</p>
      </div>
      <button type="button" onclick="openRoleModal()" class="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700">+ New Role</button>
    </div>
    ${renderTree('ROOT') || '<p class="text-sm text-slate-500">No roles configured.</p>'}
  `;
}

function openRoleModal(roleId = null) {
  const roles = window.__rolesCache || [];
  const existing = roleId ? roles.find((r) => r.id === roleId) : null;

  const modal = document.getElementById('crm-modal');
  document.getElementById('modal-title').textContent = existing ? `Edit Role: ${existing.role_name}` : 'New Role';
  document.getElementById('modal-body').innerHTML = `
    <form id="role-form" class="space-y-3">
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Role Name *</label>
        <input type="text" id="rl-name" required value="${existing ? escapeHtml(existing.role_name) : ''}" placeholder="e.g. Regional Sales Manager" class="w-full border rounded-lg px-3 py-2 text-sm">
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Reports To (Parent Role)</label>
        <select id="rl-parent" class="w-full border rounded-lg px-3 py-2 text-sm">
          <option value="">-- Top Level --</option>
          ${roles
            .filter((r) => !existing || r.id !== existing.id)
            .map((r) => `<option value="${escapeHtml(r.id)}" ${existing?.parent_role_id === r.id ? 'selected' : ''}>${escapeHtml(r.role_name)}</option>`)
            .join('')}
        </select>
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Description</label>
        <input type="text" id="rl-desc" value="${existing ? escapeHtml(existing.description || '') : ''}" class="w-full border rounded-lg px-3 py-2 text-sm">
      </div>
      <div class="flex justify-end gap-2 pt-3 border-t">
        <button type="button" onclick="closeModal()" class="px-4 py-2 border rounded-lg text-sm">Cancel</button>
        <button type="submit" class="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">${existing ? 'Save Changes' : 'Save Role'}</button>
      </div>
    </form>
  `;
  modal.classList.remove('hidden');

  document.getElementById('role-form').onsubmit = async (e) => {
    e.preventDefault();
    const sb = getSupabaseClient();
    const payload = {
      role_name: document.getElementById('rl-name').value.trim(),
      parent_role_id: document.getElementById('rl-parent').value || null,
      description: document.getElementById('rl-desc').value.trim() || null,
    };
    const res = existing
      ? await sb.from('crm_roles').update(payload).eq('id', existing.id)
      : await sb.from('crm_roles').insert(payload);

    if (res.error) return showSetupToast('Error: ' + res.error.message, true);
    closeModal();
    showSetupToast(existing ? 'Role updated.' : 'Role created.');
    await renderRoleHierarchy();
  };
}

async function deleteRole(roleId) {
  if (!confirm('Delete this role? Child roles and users will be unlinked.')) return;
  const sb = getSupabaseClient();
  const { error } = await sb.from('crm_roles').delete().eq('id', roleId);
  if (error) return showSetupToast('Error: ' + error.message, true);
  showSetupToast('Role deleted.');
  await renderRoleHierarchy();
}

// ============================================================
// 4. PERMISSION SETS (OBJECT CRUD MATRIX + USER ASSIGNMENT)
// ============================================================
async function renderPermissionSets(selectedPermSetId = null) {
  setActiveSetupTab('perms');
  const body = document.getElementById('setup-body');
  const sb = getSupabaseClient();

  const [permSetsRes, objectsRes, usersRes] = await Promise.all([
    sb.from('crm_permission_sets').select('*').order('name'),
    sb.from('crm_objects').select('*').order('label'),
    sb.from('users_profile').select('id, full_name, email').order('full_name'),
  ]);

  const permSets = permSetsRes.data || [];
  const objects = objectsRes.data || [];
  const users = usersRes.data || [];
  const activePS = permSets.find((p) => p.id === selectedPermSetId) || permSets[0] || null;
  const activePSId = activePS?.id || null;

  let psPerms = [];
  let assignedUserIds = new Set();

  if (activePSId) {
    const [permsRes, assignRes] = await Promise.all([
      sb.from('permission_set_object_permissions').select('*').eq('permission_set_id', activePSId),
      sb.from('user_permission_sets').select('user_id').eq('permission_set_id', activePSId),
    ]);
    psPerms = permsRes.data || [];
    assignedUserIds = new Set((assignRes.data || []).map((a) => a.user_id));
  }

  const permMap = Object.fromEntries(psPerms.map((p) => [p.object_api_name, p]));

  body.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b">
      <div class="flex flex-wrap items-center gap-3">
        <label class="text-sm font-semibold text-slate-700">Permission Set:</label>
        <select onchange="renderPermissionSets(this.value)" class="border rounded-lg px-3 py-2 text-sm">
          ${permSets.length === 0
            ? '<option value="">No permission sets</option>'
            : permSets.map((ps) => `<option value="${escapeHtml(ps.id)}" ${ps.id === activePSId ? 'selected' : ''}>${escapeHtml(ps.name)}</option>`).join('')}
        </select>
        ${activePS ? `<button type="button" onclick="deletePermSet('${escapeHtml(activePS.id)}')" class="px-3 py-1.5 border border-red-200 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50">Delete</button>` : ''}
      </div>
      <button type="button" onclick="openNewPermSetModal()" class="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700">+ New Permission Set</button>
    </div>

    ${!activePS ? `<p class="text-sm text-slate-500">Create a Permission Set to grant additive object permissions.</p>` : `
      <p class="text-xs text-slate-500 mb-4">${escapeHtml(activePS.description || 'Additive object permissions merged on top of the user profile.')}</p>

      <h4 class="text-sm font-semibold text-slate-800 mb-2">Object Permissions</h4>
      <div class="overflow-x-auto mb-6 border rounded-lg">
        <table class="w-full text-left text-sm">
          <thead class="bg-slate-50 text-slate-600 border-b">
            <tr>
              <th class="py-2.5 px-4">Object</th>
              <th class="py-2.5 px-3 text-center">Create</th>
              <th class="py-2.5 px-3 text-center">Read</th>
              <th class="py-2.5 px-3 text-center">Edit</th>
              <th class="py-2.5 px-3 text-center">Delete</th>
              <th class="py-2.5 px-3 text-center">View All</th>
            </tr>
          </thead>
          <tbody class="divide-y">
            ${objects.map((o) => {
              const p = permMap[o.api_name] || {};
              return `
                <tr class="hover:bg-slate-50">
                  <td class="py-2.5 px-4 font-medium">${escapeHtml(o.label)} <span class="text-xs text-slate-400 font-mono">(${escapeHtml(o.api_name)})</span></td>
                  ${['can_create', 'can_read', 'can_edit', 'can_delete', 'view_all'].map((col) => `
                    <td class="py-2.5 px-3 text-center">
                      <input type="checkbox" ${p[col] ? 'checked' : ''}
                        onchange="savePermSetObjectPermission('${escapeHtml(activePSId)}', '${escapeHtml(o.api_name)}', '${col}', this.checked)">
                    </td>
                  `).join('')}
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>

      <h4 class="text-sm font-semibold text-slate-800 mb-2">Assigned Users</h4>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        ${users.map((u) => `
          <label class="flex items-center gap-3 p-3 rounded-lg border hover:bg-slate-50 cursor-pointer">
            <input type="checkbox" ${assignedUserIds.has(u.id) ? 'checked' : ''}
              onchange="toggleUserPermissionSet('${escapeHtml(u.id)}', '${escapeHtml(activePSId)}', this.checked)">
            <div>
              <div class="text-sm font-medium text-slate-800">${escapeHtml(u.full_name)}</div>
              <div class="text-xs text-slate-500">${escapeHtml(u.email)}</div>
            </div>
          </label>
        `).join('')}
      </div>
    `}
  `;
}

async function savePermSetObjectPermission(permSetId, objectApi, field, value) {
  const sb = getSupabaseClient();
  const { error } = await sb.from('permission_set_object_permissions').upsert({
    permission_set_id: permSetId,
    object_api_name: objectApi,
    [field]: value,
  }, { onConflict: 'permission_set_id,object_api_name' });
  if (error) return showSetupToast('Error: ' + error.message, true);
  showSetupToast('Permission set matrix saved.');
}

function openNewPermSetModal() {
  const modal = document.getElementById('crm-modal');
  document.getElementById('modal-title').textContent = 'New Permission Set';
  document.getElementById('modal-body').innerHTML = `
    <form id="permset-form" class="space-y-3">
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Name *</label>
        <input type="text" id="ps-name" required placeholder="e.g. Account Delete Access" class="w-full border rounded-lg px-3 py-2 text-sm">
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Description</label>
        <input type="text" id="ps-desc" placeholder="Extra object access granted by this set" class="w-full border rounded-lg px-3 py-2 text-sm">
      </div>
      <div class="flex justify-end gap-2 pt-3 border-t">
        <button type="button" onclick="closeModal()" class="px-4 py-2 border rounded-lg text-sm">Cancel</button>
        <button type="submit" class="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">Create</button>
      </div>
    </form>
  `;
  modal.classList.remove('hidden');

  document.getElementById('permset-form').onsubmit = async (e) => {
    e.preventDefault();
    const sb = getSupabaseClient();
    const name = document.getElementById('ps-name').value.trim();
    const key = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || `ps_${Date.now()}`;
    const { data, error } = await sb.from('crm_permission_sets').insert({
      name,
      permission_key: key,
      description: document.getElementById('ps-desc').value.trim() || null,
    }).select().single();
    if (error) return showSetupToast('Error: ' + error.message, true);
    closeModal();
    showSetupToast('Permission set created.');
    await renderPermissionSets(data.id);
  };
}

async function deletePermSet(id) {
  if (!confirm('Delete this permission set? All user assignments will be removed.')) return;
  const sb = getSupabaseClient();
  const { error } = await sb.from('crm_permission_sets').delete().eq('id', id);
  if (error) return showSetupToast('Error: ' + error.message, true);
  showSetupToast('Permission set deleted.');
  await renderPermissionSets();
}

async function toggleUserPermissionSet(userId, permSetId, enabled) {
  const sb = getSupabaseClient();
  const res = enabled
    ? await sb.from('user_permission_sets').insert({ user_id: userId, permission_set_id: permSetId })
    : await sb.from('user_permission_sets').delete().eq('user_id', userId).eq('permission_set_id', permSetId);
  if (res.error) return showSetupToast('Error: ' + res.error.message, true);
  showSetupToast(enabled ? 'Permission set assigned.' : 'Permission set removed.');
}

// ============================================================
// 5. OBJECT MANAGER (CUSTOM FIELDS)
// ============================================================
async function renderObjectManager(selectedObj = 'leads') {
  setActiveSetupTab('objects');
  const body = document.getElementById('setup-body');
  const sb = getSupabaseClient();

  const { data: objects = [], error: objError } = await sb.from('crm_objects').select('*').order('label');
  if (objError) {
    body.innerHTML = `<p class="text-sm text-red-600">Failed to load objects: ${escapeHtml(objError.message)}</p>`;
    return;
  }

  const activeObj = objects.some((o) => o.api_name === selectedObj)
    ? selectedObj
    : (objects[0]?.api_name || 'leads');

  const { data: fields = [] } = await sb
    .from('crm_fields')
    .select('*')
    .eq('object_api_name', activeObj)
    .order('display_order');

  body.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b">
      <div class="flex items-center gap-3">
        <label class="text-sm font-semibold text-slate-700">Object:</label>
        <select onchange="renderObjectManager(this.value)" class="border rounded-lg px-3 py-2 text-sm">
          ${objects.map((o) => `<option value="${escapeHtml(o.api_name)}" ${o.api_name === activeObj ? 'selected' : ''}>${escapeHtml(o.label)} (${escapeHtml(o.api_name)})</option>`).join('')}
        </select>
      </div>
      <button type="button" onclick="openNewFieldModal('${escapeHtml(activeObj)}')" class="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700">+ New Custom Field</button>
    </div>

    <div class="overflow-x-auto border rounded-lg">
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
          ${fields.map((f) => `
            <tr class="hover:bg-slate-50">
              <td class="py-3 px-4 font-medium">${escapeHtml(f.field_label)}</td>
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
        <label class="block text-sm font-medium text-slate-700 mb-1">Field Label *</label>
        <input type="text" id="nf-label" required placeholder="e.g. Machine Model" class="w-full border rounded-lg px-3 py-2 text-sm">
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Data Type *</label>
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
        <label class="block text-sm font-medium text-slate-700 mb-1">Picklist Options (comma-separated)</label>
        <input type="text" id="nf-options" class="w-full border rounded-lg px-3 py-2 text-sm">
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
    const sb = getSupabaseClient();
    const label = document.getElementById('nf-label').value.trim();
    const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    const dataType = document.getElementById('nf-type').value;
    const picklistOptions = dataType === 'picklist'
      ? document.getElementById('nf-options').value.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

    const { error } = await sb.from('crm_fields').insert({
      object_api_name: objectApi,
      field_label: label,
      field_api_name: slug || `custom_field_${Date.now()}`,
      data_type: dataType,
      picklist_options: picklistOptions,
      is_required: document.getElementById('nf-required').checked,
      is_custom: true,
    });
    if (error) return showSetupToast('Error: ' + error.message, true);
    closeModal();
    showSetupToast('Custom field created.');
    await renderObjectManager(objectApi);
  };
}

async function toggleFieldStatus(fieldId, newStatus, selectedObj) {
  const sb = getSupabaseClient();
  const { error } = await sb.from('crm_fields').update({ is_active: newStatus }).eq('id', fieldId);
  if (error) return showSetupToast('Error: ' + error.message, true);
  showSetupToast(newStatus ? 'Field activated.' : 'Field hidden.');
  await renderObjectManager(selectedObj);
}
