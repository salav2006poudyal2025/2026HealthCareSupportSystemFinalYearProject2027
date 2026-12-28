const emergencyWarningSigns = /\b(?:chest\s+pain|trouble\s+breathing|difficulty\s+breathing|shortness\s+of\s+breath|can(?:not|'?t)\s+breathe|stroke(?:\s+signs?)?|face\s+drooping|arm\s+weakness|speech\s+(?:difficulty|slurring)|heavy\s+bleeding|severe\s+bleeding|uncontrolled\s+bleeding|loss\s+of\s+consciousness|lost\s+consciousness|unconscious|not\s+wake|thoughts?\s+of\s+(?:self[-\s]?harm|suicide)|suicidal|seizure)\b/i;

function hasEmergencyWarningSigns(...values) {
  return emergencyWarningSigns.test(values.filter(Boolean).join(" "));
}

function createTriageUnavailableFallback() {
  return {
    recommendation: "DOCTOR_CONSULTATION",
    explanation: "Automated triage is temporarily unavailable, so this is not a clinical assessment. Please contact a healthcare professional for guidance.",
    nextSteps: [
      "Contact your doctor or another healthcare professional promptly.",
      "Seek immediate hospital care if symptoms are severe, sudden, or getting worse.",
    ],
    warningSigns: [
      "Trouble breathing, chest pain, heavy bleeding, fainting, or stroke symptoms require emergency care.",
    ],
    followUpQuestions: [],
    requiresUrgentCare: false,
    fallback: true,
  };
}

module.exports = { hasEmergencyWarningSigns, createTriageUnavailableFallback };
