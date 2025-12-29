'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { Wrench } from '@phosphor-icons/react'

export default function RegisterPage() {
    const router = useRouter()
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError(null)

        try {
            const { error: signUpError } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        name,
                    },
                },
            })

            if (signUpError) {
                setError(signUpError.message)
            } else {
                // Successful registration
                // Depending on Supabase settings, email confirmation might be required
                // For now, redirect to login with a message or directly to dashboard if auto-confirmed
                router.push('/login?registered=true')
            }
        } catch (err) {
            setError('Ocorreu um erro ao tentar se cadastrar.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Card style={{ width: '100%', maxWidth: '400px', padding: '2rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '2rem' }}>
                <div style={{
                    width: '64px',
                    height: '64px',
                    backgroundColor: 'var(--primary)',
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1rem'
                }}>
                    <Wrench size={32} weight="fill" color="white" />
                </div>
                <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>Crie sua conta</h1>
                <p style={{ color: 'var(--text-secondary)' }}>Comece a gerenciar sua assistência hoje</p>
            </div>

            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Nome da Assistência</label>
                    <Input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Ex: EDCELL"
                        required
                    />
                </div>

                <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Email</label>
                    <Input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="seu@email.com"
                        required
                    />
                </div>

                <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Senha</label>
                    <Input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                    />
                </div>

                {error && (
                    <div style={{
                        padding: '0.75rem',
                        backgroundColor: '#fee2e2',
                        color: '#ef4444',
                        borderRadius: '6px',
                        fontSize: '0.875rem'
                    }}>
                        {error}
                    </div>
                )}

                <Button type="submit" disabled={loading} style={{ width: '100%' }}>
                    {loading ? 'Cadastrando...' : 'Cadastrar'}
                </Button>
            </form>

            <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.875rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Já tem uma conta? </span>
                <Link href="/login" style={{ color: 'var(--primary)', fontWeight: '600' }}>
                    Entre aqui
                </Link>
            </div>
        </Card>
    )
}
