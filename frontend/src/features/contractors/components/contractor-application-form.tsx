import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import type {
	ContractorApplicationInput,
	ContractorProfile,
} from '@/api/generated/contractors-model';
import { getFirstFormError } from '@/components/ui/form';
import { getErrorMessage } from '@/lib/api-client';
import { useSubmitContractorApplication } from '../api/contractors-api';

const contractorApplicationSchema = z.object({
	bio: z
		.string()
		.refine(
			(v) => v.trim().length <= 2000,
			'Opis doświadczenia nie może przekraczać 2000 znaków.'
		),
	applicationNote: z
		.string()
		.refine(
			(v) => v.trim().length <= 2000,
			'Notatka do wniosku nie może przekraczać 2000 znaków.'
		),
});

type ContractorApplicationFormValues = z.infer<typeof contractorApplicationSchema>;

interface ContractorApplicationFormProps {
	initialBio?: string;
	initialNote?: string;
	isResubmit: boolean;
	onSubmitted: (profile: ContractorProfile) => void;
}

export function ContractorApplicationForm({
	initialBio,
	initialNote,
	isResubmit,
	onSubmitted,
}: ContractorApplicationFormProps) {
	const submitMutation = useSubmitContractorApplication();
	const [serverError, setServerError] = useState<string | null>(null);

	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<ContractorApplicationFormValues>({
		resolver: zodResolver(contractorApplicationSchema),
		defaultValues: {
			bio: initialBio ?? '',
			applicationNote: initialNote ?? '',
		},
	});

	const onSubmit = async (values: ContractorApplicationFormValues) => {
		const trimmedBio = values.bio.trim();
		const trimmedNote = values.applicationNote.trim();
		const payload: ContractorApplicationInput = {
			...(trimmedBio ? { bio: trimmedBio } : {}),
			...(trimmedNote ? { applicationNote: trimmedNote } : {}),
		};

		setServerError(null);
		try {
			const created = await submitMutation.mutateAsync(payload);
			onSubmitted(created);
		} catch (err) {
			setServerError(getErrorMessage(err));
		}
	};

	const displayError = serverError ?? getFirstFormError(errors, ['bio', 'applicationNote']);
	const busy = isSubmitting || submitMutation.isPending;

	return (
		<form className="sr-form" noValidate onSubmit={handleSubmit(onSubmit)}>
			{displayError && (
				<p className="sr-form-error" role="alert">
					{displayError}
				</p>
			)}

			<div className="sr-form-section">
				<h3 className="sr-details-section-heading">
					{isResubmit
						? 'Ponowne złożenie wniosku wykonawcy'
						: 'Wniosek o konto wykonawcy'}
				</h3>
				<div className="sr-field">
					<label className="sr-label" htmlFor="contractor-app-bio">
						Opis doświadczenia i usług (opcjonalnie)
					</label>
					<textarea
						id="contractor-app-bio"
						className="sr-input sr-textarea"
						maxLength={2000}
						placeholder="Np. Doświadczony hydraulik i elektryk, 10 lat praktyki w naprawach domowych."
						{...register('bio')}
					/>
				</div>

				<div className="sr-field">
					<label className="sr-label" htmlFor="contractor-app-note">
						Notatka dla konsultanta / administratora (opcjonalnie)
					</label>
					<textarea
						id="contractor-app-note"
						className="sr-input sr-textarea"
						maxLength={2000}
						placeholder="Np. Uprawnienia SEP, dyspozycyjność, referencje..."
						{...register('applicationNote')}
					/>
				</div>

				<button type="submit" className="sr-submit-btn" disabled={busy}>
					{busy
						? 'Wysyłanie wniosku...'
						: isResubmit
							? 'Wyślij wniosek ponownie'
							: 'Złóż wniosek o status wykonawcy'}
				</button>
			</div>
		</form>
	);
}
