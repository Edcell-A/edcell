import React from 'react';
import styles from './Card.module.css';

interface CardProps {
    children: React.ReactNode;
    className?: string;
    style?: React.CSSProperties;
}

export function Card({ children, className, style }: CardProps) {
    return <div className={`${styles.card} ${className || ''}`} style={style}>{children}</div>;
}

export function CardHeader({ title, description }: { title: string; description?: string }) {
    return (
        <div className={styles.header}>
            <h3 className={styles.title}>{title}</h3>
            {description && <p className={styles.description}>{description}</p>}
        </div>
    );
}
