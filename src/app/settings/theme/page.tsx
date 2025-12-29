'use client';

import { useTheme } from '@/contexts/ThemeContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Check, Sun, Moon, Palette, Monitor } from '@phosphor-icons/react';

export default function ThemePage() {
    const { theme, setTheme, customColors, setCustomColors, saveThemeToDb } = useTheme();

    const themes = [
        { id: 'light', name: 'Claro', icon: Sun },
        { id: 'dark', name: 'Escuro', icon: Moon },
        { id: 'custom', name: 'Personalizado', icon: Palette },
        // { id: 'system', name: 'Sistema', icon: Monitor }, // Optional
    ] as const;

    return (
        <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem 1rem' }}>
            <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>Aparência</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>Personalize o tema e as cores do sistema.</p>

            <Card style={{ padding: '2rem' }}>
                <h2 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '1.5rem' }}>Tema</h2>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem' }}>
                    {themes.map((t) => {
                        const Icon = t.icon;
                        const isActive = theme === t.id;

                        return (
                            <button
                                key={t.id}
                                onClick={() => setTheme(t.id)}
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '0.75rem',
                                    padding: '1.5rem',
                                    borderRadius: '0.75rem',
                                    border: isActive ? '1px solid var(--primary)' : '1px solid var(--border)',
                                    backgroundColor: isActive ? 'var(--primary-light, rgba(0,0,0,0.05))' : 'transparent',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s',
                                    color: isActive ? 'var(--primary)' : 'var(--text-secondary)'
                                }}
                            >
                                <Icon size={32} weight={isActive ? 'fill' : 'regular'} />
                                <span style={{ fontWeight: 500 }}>{t.name}</span>
                                {isActive && <div style={{ position: 'absolute', top: '0.5rem', right: '0.5rem' }}><Check weight="bold" /></div>}
                            </button>
                        );
                    })}
                </div>

                {theme === 'custom' && (
                    <div style={{ marginTop: '2rem', paddingTop: '2rem', borderTop: '1px solid var(--border)' }}>
                        <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem' }}>Cores Personalizadas</h3>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '2rem', marginTop: '1.5rem' }}>
                            {/* Primary Color */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                <label style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Cor Primária (Destaque)</label>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <div style={{
                                        position: 'relative',
                                        width: '40px',
                                        height: '40px',
                                        borderRadius: '50%',
                                        overflow: 'hidden',
                                        border: '1px solid var(--border)'
                                    }}>
                                        <input
                                            type="color"
                                            value={customColors.primary}
                                            onChange={(e) => setCustomColors({ ...customColors, primary: e.target.value })}
                                            style={{
                                                position: 'absolute',
                                                top: '-50%',
                                                left: '-50%',
                                                width: '200%',
                                                height: '200%',
                                                padding: 0,
                                                border: 'none',
                                                cursor: 'pointer'
                                            }}
                                        />
                                    </div>
                                    <span style={{ fontFamily: 'monospace', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{customColors.primary}</span>
                                </div>
                            </div>

                            {/* Background Color */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                <label style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Cor de Fundo</label>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <div style={{
                                        position: 'relative',
                                        width: '40px',
                                        height: '40px',
                                        borderRadius: '50%',
                                        overflow: 'hidden',
                                        border: '1px solid var(--border)'
                                    }}>
                                        <input
                                            type="color"
                                            value={customColors.background}
                                            onChange={(e) => setCustomColors({ ...customColors, background: e.target.value })}
                                            style={{
                                                position: 'absolute',
                                                top: '-50%',
                                                left: '-50%',
                                                width: '200%',
                                                height: '200%',
                                                padding: 0,
                                                border: 'none',
                                                cursor: 'pointer'
                                            }}
                                        />
                                    </div>
                                    <span style={{ fontFamily: 'monospace', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{customColors.background}</span>
                                </div>
                            </div>

                            {/* Text Color */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                <label style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Cor do Texto</label>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <div style={{
                                        position: 'relative',
                                        width: '40px',
                                        height: '40px',
                                        borderRadius: '50%',
                                        overflow: 'hidden',
                                        border: '1px solid var(--border)'
                                    }}>
                                        <input
                                            type="color"
                                            value={customColors.foreground}
                                            onChange={(e) => setCustomColors({ ...customColors, foreground: e.target.value })}
                                            style={{
                                                position: 'absolute',
                                                top: '-50%',
                                                left: '-50%',
                                                width: '200%',
                                                height: '200%',
                                                padding: 0,
                                                border: 'none',
                                                cursor: 'pointer'
                                            }}
                                        />
                                    </div>
                                    <span style={{ fontFamily: 'monospace', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{customColors.foreground}</span>
                                </div>
                            </div>
                        </div>

                    </div>
                )}

                <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
                    <Button onClick={() => saveThemeToDb()}>
                        Salvar Alterações
                    </Button>
                </div>
            </Card>
        </div>
    );
}
