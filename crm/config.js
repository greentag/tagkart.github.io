// Dhami Group CRM - Supabase Connection
const SUPABASE_URL = 'https://ddeqnbubcpyexusoyxpg.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_8SiJFOwWMVrBq7GhM1a8zg_qri6z7rD';

if (window.supabase && typeof window.supabase.createClient === 'function') {
  window.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
} else {
  console.error('Supabase SDK failed to load.');
}

window.currentUser = null;
window.currentProfile = null;
