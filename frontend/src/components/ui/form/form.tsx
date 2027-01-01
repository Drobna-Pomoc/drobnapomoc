import type { ReactNode } from 'react';
import {
	FormProvider,
	useForm,
	type FieldValues,
	type SubmitHandler,
	type UseFormProps,
	type UseFormReturn,
} from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';

type FormProps<TFormValues extends FieldValues> = {
	onSubmit: SubmitHandler<TFormValues>;
	schema: z.ZodType<TFormValues, TFormValues>;
	children: (methods: UseFormReturn<TFormValues>) => ReactNode;
	options?: UseFormProps<TFormValues>;
	className?: string;
	id?: string;
	noValidate?: boolean;
};

export function Form<TFormValues extends FieldValues>({
	onSubmit,
	schema,
	children,
	options,
	className,
	id,
	noValidate = true,
}: FormProps<TFormValues>) {
	const form = useForm<TFormValues>({
		...options,
		resolver: zodResolver(schema),
	});

	return (
		<FormProvider {...form}>
			<form
				className={className}
				id={id}
				noValidate={noValidate}
				onSubmit={form.handleSubmit(onSubmit)}
			>
				{children(form)}
			</form>
		</FormProvider>
	);
}
