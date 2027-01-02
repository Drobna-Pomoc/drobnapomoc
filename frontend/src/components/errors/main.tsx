import type { FallbackProps } from 'react-error-boundary';

export function MainErrorFallback({ resetErrorBoundary }: Partial<FallbackProps>) {
	return (
		<div className="error-fallback" role="alert">
			<h2 className="error-fallback-title">Coś poszło nie tak</h2>
			<p className="error-fallback-message">
				Wystąpił nieoczekiwany błąd podczas wyświetlania tej strony. Spróbuj odświeżyć
				widok.
			</p>
			<button
				type="button"
				className="error-fallback-btn"
				onClick={() => {
					if (resetErrorBoundary) {
						resetErrorBoundary();
					} else {
						window.location.assign(window.location.origin);
					}
				}}
			>
				Odśwież stronę
			</button>
		</div>
	);
}
