import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;

if (
  !supabaseUrl ||
  !supabasePublishableKey ||
  supabaseUrl === 'your_supabase_url' ||
  supabasePublishableKey === 'your_supabase_publishable_key' ||
  supabasePublishableKey === 'your_supabase_anon_key'
) {
  throw new Error(
    'Missing Supabase env vars. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in frontend/.env.'
  );
}

export const supabase = createClient(supabaseUrl, supabasePublishableKey);
