const emergencyWarningSigns = /\b(?:chest\s+pain|trouble\s+breathing|difficulty\s+breathing|shortness\s+of\s+breath|can(?:not|'?t)\s+breathe|stroke(?:\s+signs?)?|face\s+drooping|arm\s+weakness|speech\s+(?:difficulty|slurring)|heavy\s+bleeding|severe\s+bleeding|uncontrolled\s+bleeding|loss\s+of\s+consciousness|lost\s+consciousness|unconscious|not\s+wake|thoughts?\s+of\s+(?:self[-\s]?harm|suicide)|suicidal|seizure)\b/i;

function hasEmergencyWarningSigns(...values) {
  return emergencyWarningSigns.test(values.filter(Boolean).join(" "));
}

module.exports = { hasEmergencyWarningSigns };
