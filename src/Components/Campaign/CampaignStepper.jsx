function CampaignStepper({ currentStep }) {
    const steps = ["Campaign", "Email", "Recipients", "Review"];

    return (
        <div className="flex flex-wrap gap-3">
            {steps.map((step, index) => {
                const stepNumber = index + 1;
                const isActive = currentStep === stepNumber;
                const isCompleted = currentStep > stepNumber;

                return (
                    <div
                        key={index}
                        className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                            isActive
                                ? "border-blue-500 bg-blue-600 text-white"
                                : isCompleted
                                  ? "border-emerald-500/40 bg-emerald-600/15 text-emerald-300"
                                  : "border-slate-700 bg-slate-800/70 text-slate-300"
                        }`}
                    >
                        <span className="mr-2">{stepNumber}.</span>
                        {step}
                    </div>
                );
            })}
        </div>
    );
}

export default CampaignStepper;