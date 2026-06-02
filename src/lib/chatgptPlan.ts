import type { ScanResult, Role } from '@/data/types';

export function buildChatGptPlanPrompt(result: ScanResult, role: Role): string {
  const roleLabel = role === 'docent' ? 'docent' : 'student';
  const top3 = [...result.categoryScores].sort((a, b) => a.score - b.score).slice(0, 3);
  const lines = [
    `Ik heb een AI-vaardigheidsscan gedaan als ${roleLabel} en scoor ${result.overallScore}/100 (niveau: ${result.level.label}).`,
    ``,
    `Sterkste competentie: ${result.strongest.label} (${result.strongest.score}/100).`,
    `Meeste groeiruimte: ${result.weakest.label} (${result.weakest.score}/100).`,
    ``,
    `Top 3 categorieën waar ik wil groeien:`,
    ...top3.map((c, i) => `${i + 1}. ${c.label}: ${c.score}/100`),
    ``,
    `Maak voor mij een concreet 4-weken plan om mijn AI-vaardigheid te verbeteren. Werk per week uit:`,
    `- Het focusthema van die week`,
    `- 2 of 3 concrete acties (max 30 minuten per dag)`,
    `- 1 mini-oefening of opdracht om het toe te passen`,
    `- Een reflectievraag aan het eind van de week`,
    ``,
    `Houd rekening met mijn rol als ${roleLabel} en richt voorbeelden op de praktijk. Schrijf in het Nederlands.`,
  ];
  return lines.join('\n');
}

export function openChatGptWithPlan(result: ScanResult, role: Role) {
  const prompt = buildChatGptPlanPrompt(result, role);
  const url = `https://chat.openai.com/?q=${encodeURIComponent(prompt)}`;
  if (url.length < 2000) {
    window.open(url, '_blank', 'noopener,noreferrer');
    return { opened: true, prompt };
  }
  return { opened: false, prompt };
}
