import { cn } from '@/utils/cn';

interface PanelProps extends React.HTMLAttributes<HTMLDivElement> {
    flush?: boolean;
}

export const Panel = ({
    flush,
    className,
    children,
    ...props
}: PanelProps): React.ReactNode => (
    <div
        className={cn(
            'glass rounded-lg border border-border-subtle bg-bg-subtle',
            !flush && 'p-6',
            className,
        )}
        {...props}
    >
        {children}
    </div>
);
