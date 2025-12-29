import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

export type CashRegister = {
    id: string;
    opened_at: string;
    closed_at: string | null;
    initial_balance: number;
    final_balance: number | null;
    status: 'open' | 'closed';
    notes: string | null;
};

export function useCashRegister() {
    const [currentRegister, setCurrentRegister] = useState<CashRegister | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchCurrentRegister = useCallback(async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('cash_registers')
            .select('*')
            .eq('status', 'open')
            .single();

        if (error && error.code !== 'PGRST116') { // PGRST116 is "No rows found"
            console.error('Error fetching cash register:', error);
        }

        setCurrentRegister(data || null);
        setLoading(false);
    }, []);

    const openRegister = async (initialBalance: number = 0) => {
        const { data, error } = await supabase
            .from('cash_registers')
            .insert([{
                initial_balance: initialBalance,
                status: 'open',
                opened_at: new Date().toISOString()
            }])
            .select()
            .single();

        if (error) throw error;
        setCurrentRegister(data);
        return data;
    };

    const closeRegister = async (id: string, finalBalance: number, notes?: string) => {
        const { data, error } = await supabase
            .from('cash_registers')
            .update({
                status: 'closed',
                closed_at: new Date().toISOString(),
                final_balance: finalBalance,
                notes: notes
            })
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;
        setCurrentRegister(null);
        return data;
    };

    useEffect(() => {
        fetchCurrentRegister();
    }, [fetchCurrentRegister]);

    return {
        currentRegister,
        loading,
        refresh: fetchCurrentRegister,
        openRegister,
        closeRegister
    };
}
