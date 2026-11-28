import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl !== 'https://your-project-id.supabase.co' &&
  !supabaseUrl.includes('your-project-id')
);

const CONFIG_ERROR = {
  message: 'Supabase is not configured. Verify VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env and restart the Vite server.'
};

function createUnconfiguredClient() {
  const errResult = async () => ({ data: null, error: CONFIG_ERROR });
  const emptyListResult = async () => ({ data: [], error: CONFIG_ERROR });

  return {
    auth: {
      async getSession() {
        return { data: { session: null }, error: CONFIG_ERROR };
      },
      async getUser() {
        return { data: { user: null }, error: CONFIG_ERROR };
      },
      async signUp() {
        return { data: { user: null, session: null }, error: CONFIG_ERROR };
      },
      async signInWithPassword() {
        return { data: { user: null, session: null }, error: CONFIG_ERROR };
      },
      async signInWithOAuth() {
        return { data: null, error: CONFIG_ERROR };
      },
      async signOut() {
        return { error: null };
      },
      async resetPasswordForEmail() {
        return { data: null, error: CONFIG_ERROR };
      },
      onAuthStateChange() {
        return {
          data: {
            subscription: {
              unsubscribe: () => {}
            }
          }
        };
      }
    },
    from() {
      const chain = {
        select: () => chain,
        insert: () => chain,
        update: () => chain,
        upsert: () => chain,
        delete: () => chain,
        eq: () => chain,
        order: () => chain,
        limit: () => chain,
        single: errResult,
        then: (resolve) => emptyListResult().then(resolve)
      };
      return chain;
    },
    rpc: errResult,
    channel() {
      return {
        on() { return this; },
        subscribe() { return this; }
      };
    },
    removeChannel() {},
    storage: {
      from() {
        return {
          upload: errResult,
          createSignedUrl: errResult,
          getPublicUrl: () => ({ data: { publicUrl: '' } }),
          remove: errResult
        };
      }
    }
  };
}

// Always initialize the real Supabase Auth & PostgreSQL client when configured.
// Never fall back to localStorage authentication.
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true
      }
    })
  : createUnconfiguredClient();

console.info('[RentiPair Auth Diagnostic]', {
  projectUrlLoaded: Boolean(supabaseUrl),
  publishableKeyLoaded: Boolean(supabaseAnonKey),
  supabaseConfigured: isSupabaseConfigured,
  clientInitialized: isSupabaseConfigured && Boolean(supabase?.auth),
  authenticationProvider: isSupabaseConfigured ? 'Supabase' : 'Unconfigured (local fallback disabled)',
  supabaseProjectUrl: supabaseUrl || '(not set)'
});

/**
 * Checks actual connection to Supabase database with an active request.
 */
export async function checkSupabaseConnection() {
  if (!isSupabaseConfigured) {
    return {
      connected: false,
      status: 'NOT_CONFIGURED',
      message: CONFIG_ERROR.message
    };
  }

  try {
    const { error } = await supabase.from('profiles').select('id').limit(1);
    if (error) {
      return {
        connected: false,
        status: 'ERROR',
        message: error.message || 'Database query failed',
        error
      };
    }
    return {
      connected: true,
      status: 'CONNECTED',
      message: 'Supabase database connected and responsive.'
    };
  } catch (err) {
    return {
      connected: false,
      status: 'NETWORK_ERROR',
      message: err.message || 'Network error reaching Supabase',
      error: err
    };
  }
}

// Legacy no-op export preserved only so existing imports do not crash;
// authentication and user records are 100% Supabase-backed.
export const localStorageAuth = {
  getProfile: () => null,
  saveProfile: () => null,
  getCapabilities: () => [],
  saveCapabilities: () => [],
  getTableRecords: () => [],
  saveTableRecords: () => {}
};
