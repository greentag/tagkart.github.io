// Dhami Group CRM - Supabase Connection
const SUPABASE_URL = 'https://ddeqnbubcpyexusoyxpg.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_8SiJFOwWMVrBq7GhM1a8zg_qri6z7rD';

window.sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
window.currentUser = null;
window.currentProfile = null;
