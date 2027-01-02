// Dhami Group CRM - Supabase Connection
const SUPABASE_URL = 'https://ddeqnbubcpyexusoyxpg.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_8SiJFOwWMVrBq7GhM1a8zg_qri6z7rD';

try {
  const sdk = window.supabase || (typeof supabase !== 'undefined' ? supabase : null);
  if (sdk && typeof sdk.createClient === 'function') {
    window.sb = sdk.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  } else {
    console.error('Supabase SDK not found on window.');
  }
} catch (err) {
  console.error('Supabase init error:', err);
}

window.currentUser = null;
window.currentProfile = null;
