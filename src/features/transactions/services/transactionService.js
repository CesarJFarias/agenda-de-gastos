import { supabase, isSupabaseConfigured } from '@/shared/lib/supabase';
import { parseTransactionDate, toISODate } from '@/shared/utils/formatters';

const LOCAL_STORAGE_KEY = 'finances_data';

const normalizeLocalDate = (value) => {
  const parsed = parseTransactionDate(value);
  return parsed ? toISODate(parsed) : value;
};

const getLocalTransactions = () => {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    // Normaliza fechas heredadas ("03 nov 2026") a ISO al leer.
    return JSON.parse(raw).map((t) => ({ ...t, date: normalizeLocalDate(t.date) }));
  } catch (error) {
    console.error('Error leyendo LocalStorage:', error);
    return [];
  }
};

const saveLocalTransactions = (transactions) => {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(transactions));
  } catch (error) {
    console.error('Error guardando en LocalStorage:', error);
  }
};

const isCloud = () => isSupabaseConfigured && Boolean(supabase);

/**
 * Errores de red/conexión (fetch, DNS, proyecto pausado): ante estos se
 * cae a LocalStorage. Otros errores (tabla inexistente, permisos) se
 * propagan para que se vean como error de configuración.
 */
const isNetworkError = (error) => {
  const message = String(error?.message || '');
  return /fetch|network|failed to load|load failed|connection|econnrefused|enotfound/i.test(
    message
  );
};

const createLocalTransaction = (transactionData) => {
  const newTx = {
    id: Date.now(),
    ...transactionData,
    created_at: new Date().toISOString(),
  };
  saveLocalTransactions([newTx, ...getLocalTransactions()]);
  return newTx;
};

const removeLocalTransaction = (id) => {
  saveLocalTransactions(getLocalTransactions().filter((t) => t.id !== id));
  return true;
};

export const transactionService = {
  isCloudActive: isSupabaseConfigured,

  async getAll() {
    if (isCloud()) {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        if (isNetworkError(error)) {
          console.warn('Supabase no responde; se usan los datos locales.', error);
          return getLocalTransactions();
        }
        throw error;
      }
      return data.map((item) => ({ ...item, amount: Number(item.amount) }));
    }

    return getLocalTransactions();
  },

  async create(transactionData) {
    if (isCloud()) {
      const { data, error } = await supabase
        .from('transactions')
        .insert([transactionData])
        .select()
        .single();

      if (error) {
        if (isNetworkError(error)) {
          console.warn('Supabase no responde; se guarda el movimiento en local.', error);
          return createLocalTransaction(transactionData);
        }
        throw error;
      }
      return { ...data, amount: Number(data.amount) };
    }

    return createLocalTransaction(transactionData);
  },

  async remove(id) {
    if (isCloud()) {
      const { error } = await supabase.from('transactions').delete().eq('id', id);
      if (error) {
        if (isNetworkError(error)) {
          console.warn('Supabase no responde; se elimina el registro local.', error);
          return removeLocalTransaction(id);
        }
        throw error;
      }
      return true;
    }

    return removeLocalTransaction(id);
  },
};
