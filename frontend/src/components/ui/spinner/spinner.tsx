interface SpinnerProps {
	size?: 'sm' | 'md';
	label?: string;
}

export function Spinner({ size = 'md', label = 'Ładowanie...' }: SpinnerProps) {
	return (
		<div className="app-spinner-container" role="status" aria-live="polite">
			<span
				className={`app-spinner${size === 'sm' ? ' app-spinner-sm' : ''}`}
				aria-hidden="true"
			/>
			<span className="sr-only">{label}</span>
		</div>
	);
}
