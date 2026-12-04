const guidance = {
    "Surfaces": "Build your page with backgrounds, cards, and layered surfaces.",
    "Text": "Keep headings, body copy, and supporting details easy to read.",
    "Borders and focus": "Define edges and help people see where they are interacting.",
    "Primary action": "Make the next step clear with your main action colour.",
    "Secondary action": "Offer another path while keeping the main action prominent.",
    "Accent action": "Draw attention to offers and special actions.",
    "Destructive action": "Make actions that delete or remove something easy to recognise.",
    "Success action": "Give positive actions a clear, reassuring colour.",
    "Warning action": "Signal actions that need a moment of care.",
    "Outline action": "Keep supporting actions visible with a simple bordered button.",
    "Text action": "Use a quiet text button for lightweight actions.",
    "Links": "Make navigation easy to spot and recognise across its states.",
    "Form controls": "Guide people through labels, inputs, and validation messages.",
    "Selection": "Make checked, unchecked, and unavailable choices easy to distinguish.",
    "Feedback": "Help people understand errors, warnings, success, and updates."
};

export function sectionGuide(group) {
    return guidance[group] ?? "Give your custom role a colour, then preview it in context.";
}
