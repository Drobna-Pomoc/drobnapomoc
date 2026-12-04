interface ButtonProps {
    label: string;
    targetValue: number;
    currentValue: number;
    setValue: (value: number) => void;
}

const Button = ({ label, targetValue, currentValue, setValue }: ButtonProps) => {
    const isSelected = currentValue === targetValue;

    return (
        <button
            type="button"
            aria-pressed={isSelected}
            onClick={() => setValue(targetValue)}
        >
            {label}
        </button>
    )
}

export default Button;