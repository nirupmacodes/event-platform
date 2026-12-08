// The step-by-step flow shown while creating a new event.
export const STEPS = [
  { id: 'details', label: 'Details' },
  { id: 'tickets', label: 'Tickets' },
  { id: 'page', label: 'Landing page' },
  { id: 'form', label: 'Registration form' },
  { id: 'overview', label: 'Publish' },
];

export default function SetupSteps({ current }) {
  const currentIndex = STEPS.findIndex((step) => step.id === current);
  return (
    <ol className="flex flex-wrap gap-2 text-sm">
      {STEPS.map((step, index) => (
        <li
          key={step.id}
          aria-current={index === currentIndex ? 'step' : undefined}
          className={`rounded-full px-3 py-1 ${
            index === currentIndex
              ? 'bg-indigo-600 text-white'
              : index < currentIndex ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-600'
          }`}
        >
          {index + 1}. {step.label}
        </li>
      ))}
    </ol>
  );
}
