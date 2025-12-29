import React from 'react';
import styles from './Input.module.css';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
    ({ className, label, ...props }, ref) => {
        return (
            <div className={styles.container}>
                {label && <label className={styles.label}>{label}</label>}
                <input
                    ref={ref}
                    className={`${styles.input} ${className || ''}`}
                    onFocus={(e) => {
                        e.target.select();
                        props.onFocus?.(e);
                    }}
                    {...props}
                />
            </div>
        );
    }
);
Input.displayName = 'Input';
