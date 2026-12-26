import { createClient } from '@supabase/supabase-js';

// Project URL do seu projeto no Supabase (sem /rest/v1/)
const supabaseUrl = 'https://acymleifwdxybtpbfksh.supabase.co';

// Publishable key do seu projeto no Supabase
const supabaseKey = 'sb_publishable_FlxRF2tiSnbbpw_x7rnFmQ_S0MxJ_cF';

export const supabase = createClient(supabaseUrl, supabaseKey);