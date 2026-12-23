interface CenterImageToggleProps {
	checked: boolean;
	onChange: (checked: boolean) => void;
}

function CenterImageToggle({ checked, onChange }: CenterImageToggleProps) {
	return (
		<label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-gray-900">
			<input
				type="checkbox"
				checked={checked}
				onChange={(event) => onChange(event.target.checked)}
				className="h-4 w-4 rounded border-gray-300 accent-gray-900"
			/>
			Show the GDG image in the center
		</label>
	);
}

export default CenterImageToggle;
