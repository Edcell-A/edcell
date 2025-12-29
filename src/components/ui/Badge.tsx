import React from 'react';
import styles from './Badge.module.css';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
    children: React.ReactNode;
    variant?: 'default' | 'orcamento' | 'aguardando_peca' | 'em_manutencao' | 'pronto' | 'entregue' | 'success' | 'warning' | 'error' | 'info';
}

export function Badge({ children, variant = 'default', className, ...props }: BadgeProps) {
    // Normalize variant string to match css class if needed, assuming exact match
    return (
        <span className={`${styles.badge} ${styles[variant]} ${className || ''}`} {...props}>
            {children}
        </span>
    );
}
