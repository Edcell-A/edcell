'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type Theme = 'light' | 'dark' | 'custom' | 'system';

interface ThemeContextType {
    theme: Theme;
    setTheme: (theme: Theme) => void;
    customColors: { primary: string; background: string; foreground: string };
    setCustomColors: (colors: { primary: string; background: string; foreground: string }) => void;
    saveThemeToDb: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const [theme, setTheme] = useState<Theme>('light');
    const [customColors, setCustomColors] = useState({
        primary: '#06b6d4',
        background: '#ffffff',
        foreground: '#09090b'
    });

    useEffect(() => {
        const loadTheme = async () => {
            // 1. Try LocalStorage (Fastest)
            const savedTheme = localStorage.getItem('theme') as Theme;
            if (savedTheme) setTheme(savedTheme);

            const savedColors = localStorage.getItem('customColors');
            if (savedColors) setCustomColors(JSON.parse(savedColors));

            // 2. Try Supabase (Authoritative)
            const { data: { session } } = await supabase.auth.getSession();
            if (session?.user) {
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('theme, custom_colors')
                    .eq('id', session.user.id)
                    .single();

                if (profile) {
                    if (profile.theme) {
                        setTheme(profile.theme as Theme);
                        localStorage.setItem('theme', profile.theme); // Sync local
                    }
                    if (profile.custom_colors) {
                        setCustomColors(profile.custom_colors);
                        localStorage.setItem('customColors', JSON.stringify(profile.custom_colors)); // Sync local
                    }
                }
            }
        };
        loadTheme();
    }, []);

    const saveThemeToDb = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return alert('Faça login para salvar o tema.');

        const { error } = await supabase
            .from('profiles')
            .upsert({
                id: session.user.id,
                theme,
                custom_colors: customColors,
                updated_at: new Date().toISOString()
            });

        if (error) {
            console.error('Error saving theme:', error);
            alert('Erro ao salvar tema: ' + error.message);
        } else {
            alert('Tema salvo com sucesso!');
        }
    };

    useEffect(() => {
        const root = document.documentElement;
        root.classList.remove('light', 'dark');

        if (theme === 'system') {
            const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
            root.classList.add(systemTheme);
        } else {
            root.classList.add(theme);
        }

        if (theme === 'custom') {
            root.style.setProperty('--primary', customColors.primary);
            if (customColors.background) {
                root.style.setProperty('--background', customColors.background);
                root.style.setProperty('--card', customColors.background); // Match card
            }
            if (customColors.foreground) {
                root.style.setProperty('--foreground', customColors.foreground);
                root.style.setProperty('--card-foreground', customColors.foreground);

                // Set border to foreground with 20% opacity for subtle integration
                // This assumes hex format, e.g., #ffffff -> #ffffff33
                root.style.setProperty('--border', `${customColors.foreground}33`);
            }
        } else {
            root.style.removeProperty('--primary');
            root.style.removeProperty('--background');
            root.style.removeProperty('--foreground');
            root.style.removeProperty('--card');
            root.style.removeProperty('--card-foreground');
            root.style.removeProperty('--border');
        }

        localStorage.setItem('theme', theme);
        localStorage.setItem('customColors', JSON.stringify(customColors));

    }, [theme, customColors]);

    return (
        <ThemeContext.Provider value={{ theme, setTheme, customColors, setCustomColors, saveThemeToDb }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
}
