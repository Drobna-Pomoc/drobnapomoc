import './PaginationBar.css';

export interface PaginationMeta {
	number: number;
	size: number;
	totalElements: number;
	totalPages: number;
}

interface PaginationBarProps {
	page?: PaginationMeta | null;
	onPageChange: (nextPage: number) => void;
	isDisabled?: boolean;
	itemLabel?: string;
}

function PaginationBar({
	page,
	onPageChange,
	isDisabled = false,
	itemLabel = 'pozycji',
}: PaginationBarProps) {
	if (!page || page.totalPages <= 1) {
		return null;
	}

	const canGoPrev = page.number > 0 && !isDisabled;
	const canGoNext = page.number + 1 < page.totalPages && !isDisabled;

	return (
		<nav className="pagination-bar" aria-label="Paginacja wyników">
			<p className="pagination-summary">
				Strona <strong>{page.number + 1}</strong> z <strong>{page.totalPages}</strong> (łącznie{' '}
				{page.totalElements} {itemLabel})
			</p>
			<div className="pagination-controls">
				<button
					type="button"
					className="pagination-btn"
					disabled={!canGoPrev}
					onClick={() => onPageChange(page.number - 1)}
				>
					← Poprzednia
				</button>
				<button
					type="button"
					className="pagination-btn"
					disabled={!canGoNext}
					onClick={() => onPageChange(page.number + 1)}
				>
					Następna →
				</button>
			</div>
		</nav>
	);
}

export default PaginationBar;
