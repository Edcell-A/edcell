import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { ClientLayout } from '@/components/ClientLayout'
import { ThemeProvider } from '@/contexts/ThemeContext'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
    title: 'Sistema EDCELL',
    description: 'Gestão de Assistência Técnica e Variedades',
    manifest: '/manifest.json',
    icons: {
        icon: '/favicon.png',
        shortcut: '/favicon.png',
        apple: '/icon-512x512.png',
    },
    appleWebApp: {
        capable: true,
        statusBarStyle: 'default',
        title: 'EDCELL',
    },
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="pt-BR">
            <body className={inter.className}>
                <ThemeProvider>
                    <ClientLayout>
                        {children}
                    </ClientLayout>
                </ThemeProvider>
            </body>
        </html>
    )
}
