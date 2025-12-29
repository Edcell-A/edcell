'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Wrench, Package, ShoppingCart, Users, House, Ticket, CurrencyCircleDollar, ChartLineUp, Gear } from '@phosphor-icons/react'
import styles from './Sidebar.module.css'

const menuItems = [
    { name: 'Financeiro', path: '/', icon: ChartLineUp },
    { name: 'Assistência (O.S.)', path: '/os', icon: Wrench },
    { name: 'Estoque', path: '/inventory', icon: Package },
    { name: 'Caixa', path: '/caixa', icon: CurrencyCircleDollar },
    { name: 'PDV / Vendas', path: '/pos', icon: ShoppingCart },
    { name: 'Clientes', path: '/clients', icon: Users },
    { name: 'Cupons', path: '/coupons', icon: Ticket },
    { name: 'Aparência', path: '/settings/theme', icon: Gear },
]



interface SidebarProps {
    isOpen?: boolean;
    onClose?: () => void;
}

export function Sidebar({ isOpen = false, onClose }: SidebarProps) {
    const pathname = usePathname()

    return (
        <>
            <div
                className={`${styles.overlay} ${isOpen ? styles.visible : ''}`}
                onClick={onClose}
            />
            <aside className={`${styles.sidebar} ${isOpen ? styles.open : ''}`}>
                <div className={styles.logo}>
                    <Wrench size={32} weight="fill" />
                    <span>EDCELL</span>
                </div>
                <nav className={styles.nav}>
                    {menuItems.map((item) => {
                        const Icon = item.icon
                        const isActive = pathname === item.path || (item.path !== '/' && pathname.startsWith(item.path))

                        return (
                            <Link
                                key={item.path}
                                href={item.path}
                                className={`${styles.navItem} ${isActive ? styles.active : ''}`}
                                onClick={onClose} // Close on navigation in mobile
                            >
                                <Icon weight={isActive ? "fill" : "regular"} />
                                <span>{item.name}</span>
                            </Link>
                        )
                    })}
                </nav>
            </aside>
        </>
    )
}
