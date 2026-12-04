import './ConsentCheckbox.css';

interface ConsentCheckboxProps {
	id: string;
	checked: boolean;
	onChange: (checked: boolean) => void;
	clause: string;
	policyVersion?: string;
	disabled?: boolean;
}

function ConsentCheckbox({
	id,
	checked,
	onChange,
	clause,
	policyVersion,
	disabled = false,
}: ConsentCheckboxProps) {
	return (
		<div className="consent-checkbox-box">
			<label className="consent-checkbox-label" htmlFor={id}>
				<input
					id={id}
					name="dataProcessingConsent"
					type="checkbox"
					className="consent-checkbox-input"
					checked={checked}
					onChange={(e) => onChange(e.target.checked)}
					disabled={disabled}
				/>
				<span className="consent-checkbox-content">
					<span className="consent-checkbox-text">
						{clause}
						<span className="consent-checkbox-required" aria-hidden="true">
							{' '}
							*
						</span>
					</span>
					{policyVersion && (
						<span className="consent-checkbox-meta">
							Polityka prywatności — wersja {policyVersion}
						</span>
					)}
				</span>
			</label>
		</div>
	);
}

export default ConsentCheckbox;
