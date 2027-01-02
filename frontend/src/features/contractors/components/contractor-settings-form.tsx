import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import type {
	ContractorProfile,
	UpdateContractorProfileInput,
} from '@/api/generated/contractors-model';
import type { City, ServiceCategory } from '@/api/generated/dictionaries-model';
import { getFirstFormError } from '@/components/ui/form';
import { getErrorMessage } from '@/lib/api-client';
import { useUpdateContractorSettings } from '../api/contractors-api';

const contractorSettingsSchema = z.object({
	bio: z
		.string()
		.refine(
			(v) => v.trim().length <= 2000,
			'Opis usług może mieć maksymalnie 2000 znaków.'
		),
});

type ContractorSettingsFormValues = z.infer<typeof contractorSettingsSchema>;

interface ContractorSettingsFormProps {
	profile: ContractorProfile;
	categories: ServiceCategory[];
	cities: City[];
	onSaved: (updated: ContractorProfile) => void;
}

function toggleId(list: number[], id: number): number[] {
	return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function ContractorSettingsForm({
	profile,
	categories,
	cities,
	onSaved,
}: ContractorSettingsFormProps) {
	const updateMutation = useUpdateContractorSettings();
	const [selectedCategories, setSelectedCategories] = useState<number[]>(profile.categoryIds);
	const [selectedDistricts, setSelectedDistricts] = useState<number[]>(profile.districtIds);
	const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
		null
	);

	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<ContractorSettingsFormValues>({
		resolver: zodResolver(contractorSettingsSchema),
		defaultValues: {
			bio: profile.bio ?? '',
		},
	});

	const onSubmit = async (values: ContractorSettingsFormValues) => {
		const trimmedBio = values.bio.trim();
		const payload: UpdateContractorProfileInput = {
			...(trimmedBio ? { bio: trimmedBio } : {}),
			categoryIds: selectedCategories,
			districtIds: selectedDistricts,
		};

		setFeedback(null);
		try {
			const updated = await updateMutation.mutateAsync(payload);
			onSaved(updated);
			setFeedback({
				tone: 'success',
				message: 'Ustawienia profilu wykonawcy zostały zapisane.',
			});
		} catch (err) {
			setFeedback({ tone: 'error', message: getErrorMessage(err) });
		}
	};

	const validationError = getFirstFormError(errors, ['bio']);
	const displayFeedback =
		validationError != null ? { tone: 'error' as const, message: validationError } : feedback;
	const busy = isSubmitting || updateMutation.isPending;

	return (
		<form className="sr-form" noValidate onSubmit={handleSubmit(onSubmit)}>
			{displayFeedback && (
				<div
					className={`cc-feedback cc-feedback-${displayFeedback.tone}`}
					role={displayFeedback.tone === 'error' ? 'alert' : 'status'}
				>
					{displayFeedback.message}
				</div>
			)}

			<div className="sr-form-section">
				<h3 className="sr-details-section-heading">Opis usług</h3>
				<div className="sr-field">
					<label className="sr-label" htmlFor="contractor-profile-bio">
						Twój opis widoczny dla systemu i obsługi
					</label>
					<textarea
						id="contractor-profile-bio"
						className="sr-input sr-textarea"
						maxLength={2000}
						placeholder="Opisz swoje doświadczenie, uprawnienia i zakres wykonywanych prac..."
						{...register('bio')}
					/>
				</div>
			</div>

			<div className="sr-form-section">
				<h3 className="sr-details-section-heading">Obsługiwane kategorie usług</h3>
				{categories.length === 0 ? (
					<p className="client-panel-state">Brak dostępnych kategorii.</p>
				) : (
					<div className="role-checkbox-grid">
						{categories.map((cat) => (
							<label key={cat.id} className="role-checkbox-item">
								<input
									type="checkbox"
									checked={selectedCategories.includes(cat.id)}
									onChange={() =>
										setSelectedCategories((prev) => toggleId(prev, cat.id))
									}
								/>
								<span>{cat.name}</span>
							</label>
						))}
					</div>
				)}
			</div>

			<div className="sr-form-section">
				<h3 className="sr-details-section-heading">Obsługiwane dzielnice</h3>
				{cities.length === 0 ? (
					<p className="client-panel-state">Brak dostępnych lokalizacji.</p>
				) : (
					cities.map((city) => (
						<div key={city.id} className="role-city-group">
							<h4 className="role-city-title">{city.name}</h4>
							<div className="role-checkbox-grid">
								{city.districts.map((district) => (
									<label key={district.id} className="role-checkbox-item">
										<input
											type="checkbox"
											checked={selectedDistricts.includes(district.id)}
											onChange={() =>
												setSelectedDistricts((prev) =>
													toggleId(prev, district.id)
												)
											}
										/>
										<span>{district.name}</span>
									</label>
								))}
							</div>
						</div>
					))
				)}
			</div>

			<button type="submit" className="sr-submit-btn" disabled={busy}>
				{busy ? 'Zapisywanie...' : 'Zapisz ustawienia profilu'}
			</button>
		</form>
	);
}
