'use client'

import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Sidebar } from './Sidebar'
import { supabase } from '@/lib/supabase'
import { List } from '@phosphor-icons/react'

export function ClientLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname()
    const router = useRouter()
    const isAuthPage = pathname === '/login' || pathname === '/register'
    const [isLoading, setIsLoading] = useState(true)
    const [isSidebarOpen, setIsSidebarOpen] = useState(false)

    useEffect(() => {
        const checkAuth = async () => {
            // Lógica de Auth mantida (simplificada para previnir bugs, focando no layout)
            const { data: { session } } = await supabase.auth.getSession()

            if (!session && !isAuthPage) {
                router.replace('/login')
            } else if (session && isAuthPage) {
                router.replace('/')
            } else {
                setIsLoading(false)
            }
        }
        checkAuth()

        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (event === 'SIGNED_OUT') {
                router.replace('/login')
            } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
                if (isAuthPage) router.replace('/')
            }
        })
        return () => subscription.unsubscribe()
    }, [pathname, router, isAuthPage])

    if (isLoading) {
        return (
            <div className="h-screen w-screen flex items-center justify-center bg-muted text-muted-foreground">
                Carregando...
            </div>
        )
    }

    if (isAuthPage) {
        return (
            <main className="h-screen w-screen flex items-center justify-center bg-muted overflow-auto">
                {children}
            </main>
        )
    }

    return (
        <div className="flex h-screen w-screen bg-background overflow-hidden">
            {/* Sidebar (Desktop: Static, Mobile: Drawer logic inside component) */}
            <div className={`
                fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 ease-in-out bg-card border-r border-border md:relative md:translate-x-0
                ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
            `}>
                <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
            </div>

            {/* Mobile Overlay */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 z-40 bg-black/50 md:hidden backdrop-blur-sm"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            {/* Main Layout Area */}
            <div className="flex flex-col flex-1 min-w-0 h-full overflow-hidden relative">

                {/* Mobile Header */}
                <header className="md:hidden flex-none h-16 border-b border-border bg-card flex items-center px-4 justify-between shrink-0 z-30">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setIsSidebarOpen(true)}
                            className="p-2 -ml-2 text-foreground hover:bg-muted rounded-full transition-colors"
                        >
                            <List size={24} />
                        </button>
                        <span className="font-bold text-lg">EDCELL</span>
                    </div>
                    {/* Placeholder for future header actions */}
                </header>

                {/* Content Area - Scrollable */}
                <main className="flex-1 overflow-y-auto scroll-smooth">
                    <div className="min-h-full w-full max-w-7xl mx-auto p-4 md:p-6 lg:p-8">
                        {/* O children (página) deve gerenciar seu próprio padding se necessário, ou podemos adicionar um container padrão aqui. 
                             Dada a página de clientes nova, ela já tem estrutura, então deixo cru aqui para flexibilidade.
                         */}
                        {children}
                    </div>
                </main>
            </div>
        </div>
    )
}
