import { questions } from './questions';
import {
  Answer,
  Category,
  CategoryScore,
  CATEGORY_LABELS,
  CATEGORY_ICONS,
  LEVEL_LABELS,
  Recommendation,
  Role,
  ScanLength,
  ScanResult,
  WEIGHT_MAP,
  Insight,
  ActionItem,
} from './types';

const ALL_CATEGORIES: Category[] = [
  'basiskennis',
  'prompting',
  'kritisch-beoordelen',
  'praktische-toepassing',
  'ethiek-privacy',
  'integratie',
];

export function getQuestionsForScan(role: Role, scanLength: ScanLength) {
  return questions.filter(
    (q) => q.roles.includes(role) && q.scanLengths.includes(scanLength),
  );
}

export function computeResults(
  role: Role,
  scanLength: ScanLength,
  answers: Answer[],
): ScanResult {
  const activeQuestions = getQuestionsForScan(role, scanLength);
  const answerMap = new Map(answers.map((a) => [a.questionId, a]));

  const categoryScores: CategoryScore[] = ALL_CATEGORIES.map((cat) => {
    const catQuestions = activeQuestions.filter((q) => q.category === cat);
    if (catQuestions.length === 0) {
      return { category: cat, label: CATEGORY_LABELS[cat], score: 50, icon: CATEGORY_ICONS[cat] };
    }
    let weightedSum = 0;
    let weightedMax = 0;
    catQuestions.forEach((q) => {
      const answer = answerMap.get(q.id);
      const weight = WEIGHT_MAP[q.weightType];
      let rawScore = 0;
      if (answer) {
        if (q.type === 'ranking' && Array.isArray(answer.value) && q.correctOrder) {
          rawScore = scoreRanking(answer.value as unknown as string[], q.correctOrder, q.maxScore);
        } else if (Array.isArray(answer.value)) {
          rawScore = (answer.value as number[]).reduce((s, v) => s + v, 0);
        } else {
          rawScore = answer.value as number;
        }
      }
      weightedSum += rawScore * weight;
      weightedMax += q.maxScore * weight;
    });
    const score = weightedMax > 0 ? Math.round((weightedSum / weightedMax) * 100) : 0;
    return {
      category: cat,
      label: CATEGORY_LABELS[cat],
      score: Math.min(100, Math.max(0, score)),
      icon: CATEGORY_ICONS[cat],
    };
  });

  // Confidence correction
  const selfQs = activeQuestions.filter((q) => q.weightType === 'self-assessment');
  const perfQs = activeQuestions.filter((q) => q.weightType === 'scenario' || q.weightType === 'knowledge');
  let confidenceAdjusted = false;
  let confidencePenalty = 0;
  const selfAvg = selfQs.length ? avgScore(selfQs, answerMap) : 0;
  const perfAvg = perfQs.length ? avgScore(perfQs, answerMap) : 0;
  if (selfQs.length && perfQs.length && selfAvg > 0.7 && perfAvg < 0.4) {
    confidencePenalty = 5;
    confidenceAdjusted = true;
  }

  const behaviorQs = activeQuestions.filter((q) => q.weightType === 'behavior');
  const behaviorAvg = behaviorQs.length ? avgScore(behaviorQs, answerMap) : 0;
  const knowledgeQs = activeQuestions.filter((q) => q.weightType === 'knowledge');
  const knowledgeAvg = knowledgeQs.length ? avgScore(knowledgeQs, answerMap) : 0;

  const rawOverall = Math.round(
    categoryScores.reduce((sum, c) => sum + c.score, 0) / categoryScores.length,
  );
  const overallScore = Math.max(0, Math.min(100, rawOverall - confidencePenalty));

  const level = LEVEL_LABELS.find((l) => overallScore >= l.min && overallScore <= l.max) || LEVEL_LABELS[0];

  const sorted = [...categoryScores].sort((a, b) => b.score - a.score);
  const strongest = sorted[0];
  const weakest = sorted[sorted.length - 1];

  const recommendations = generateRecommendations(categoryScores);
  const summary = generateSummary(overallScore, strongest, weakest, role, confidenceAdjusted);
  const verdict = generateVerdict(overallScore, role);
  const insights = generateInsights({
    categoryScores,
    selfAvg,
    perfAvg,
    knowledgeAvg,
    behaviorAvg,
    confidenceAdjusted,
    role,
  });
  const actionPlan = generateActionPlan(categoryScores, role);
  const nextStep = generateNextStep(weakest, role);

  return {
    overallScore,
    level,
    categoryScores,
    strongest,
    weakest,
    summary,
    verdict,
    insights,
    actionPlan,
    recommendations,
    nextStep,
    confidenceAdjusted,
  };
}

function avgScore(qs: typeof questions, answerMap: Map<string, Answer>): number {
  let sum = 0;
  let max = 0;
  qs.forEach((q) => {
    const a = answerMap.get(q.id);
    if (a) {
      if (q.type === 'ranking' && Array.isArray(a.value) && q.correctOrder) {
        sum += scoreRanking(a.value as unknown as string[], q.correctOrder, q.maxScore);
      } else if (typeof a.value === 'number') {
        sum += a.value;
      }
    }
    max += q.maxScore;
  });
  return max > 0 ? sum / max : 0;
}

/**
 * Kendall-tau based scoring for ranking questions.
 * Counts concordant pairs (items in the same relative order as the ideal),
 * divided by the total number of pairs. Result scaled to maxScore.
 * Easy to explain: "hoeveel paren staan in de juiste volgorde?".
 */
function scoreRanking(userOrder: string[], correctOrder: string[], maxScore: number): number {
  if (!userOrder?.length || userOrder.length !== correctOrder.length) return 0;
  const rankInCorrect = new Map(correctOrder.map((id, i) => [id, i]));
  const n = userOrder.length;
  const totalPairs = (n * (n - 1)) / 2;
  if (totalPairs === 0) return 0;
  let concordant = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const ri = rankInCorrect.get(userOrder[i]);
      const rj = rankInCorrect.get(userOrder[j]);
      if (ri === undefined || rj === undefined) continue;
      if (ri < rj) concordant++;
    }
  }
  return (concordant / totalPairs) * maxScore;
}

const RECOMMENDATION_MAP: Record<Category, Recommendation> = {
  'basiskennis': {
    category: 'basiskennis',
    title: 'Versterk je AI-basiskennis',
    description: 'Een goed mentaal model van AI is de basis voor al het andere.',
    actionItems: [
      'Leer hoe taalmodellen werken: voorspelling op basis van patronen, niet zoeken',
      'Verken zowel mogelijkheden als beperkingen van tools als ChatGPT',
      'Bekijk 1 introductievideo per week over een nieuw AI-concept',
    ],
  },
  'prompting': {
    category: 'prompting',
    title: 'Schrijf scherpere prompts',
    description: 'Betere instructies leiden direct tot betere AI-output.',
    actionItems: [
      'Geef altijd context, rol en gewenst outputformaat mee',
      'Werk iteratief: herschrijf je prompt tot het antwoord klopt',
      'Voeg voorbeelden toe ("zoals dit...") voor scherpere output',
    ],
  },
  'kritisch-beoordelen': {
    category: 'kritisch-beoordelen',
    title: 'Bouw je kritisch oog',
    description: 'AI maakt fouten. Leer ze herkennen voor je ze gebruikt.',
    actionItems: [
      'Verifieer feiten, namen en citaten altijd bij een tweede bron',
      'Let extra op bij specifieke data, getallen en exacte citaten',
      'Vraag jezelf: klopt dit, is dit volledig, mist er nuance?',
    ],
  },
  'praktische-toepassing': {
    category: 'praktische-toepassing',
    title: 'Pas AI gerichter toe',
    description: 'Niet elke taak is een AI-taak. Kies bewust wat AI overneemt.',
    actionItems: [
      'Gebruik AI voor brainstorm, samenvatting en feedback',
      'Houd inhoudelijk denkwerk en eindredactie bij jezelf',
      'Probeer 1 nieuwe AI-toepassing per week in je werk',
    ],
  },
  'ethiek-privacy': {
    category: 'ethiek-privacy',
    title: 'Werk veiliger met AI',
    description: 'Verantwoord AI-gebruik begint bij weten wat je deelt.',
    actionItems: [
      'Deel nooit persoonsgegevens of toetsmateriaal met publieke AI',
      'Wees transparant: vermeld wanneer en hoe je AI hebt gebruikt',
      'Maak duidelijke afspraken over wanneer AI-gebruik wel/niet mag',
    ],
  },
  'integratie': {
    category: 'integratie',
    title: 'Bouw AI in je workflow',
    description: 'Maak AI een structureel onderdeel, niet incidenteel.',
    actionItems: [
      'Bepaal vaste momenten waarop AI helpt (planning, feedback, oefenen)',
      'Evalueer maandelijks wat AI je echt heeft opgeleverd',
      'Deel werkende workflows met collega\'s of medestudenten',
    ],
  },
};

function generateRecommendations(scores: CategoryScore[]): Recommendation[] {
  const sorted = [...scores].sort((a, b) => a.score - b.score);
  return sorted.slice(0, 3).map((s) => RECOMMENDATION_MAP[s.category]);
}

function generateSummary(
  score: number,
  strongest: CategoryScore,
  weakest: CategoryScore,
  role: Role,
  confidenceAdjusted: boolean,
): string {
  const roleLabel = role === 'student' ? 'student' : 'docent';
  let text = `Als ${roleLabel} scoor je ${score} van de 100 punten. `;
  text += `Je staat sterk in "${strongest.label.toLowerCase()}" en hebt de grootste groeiruimte bij "${weakest.label.toLowerCase()}". `;
  if (confidenceAdjusted) {
    text += `Je schatte jezelf hoog in, maar bij de praktijkvragen bleef ruimte voor verdieping, dat is juist waardevol inzicht. `;
  }
  if (score >= 80) text += 'Je hebt een uitstekend niveau. Blijf jezelf uitdagen en help anderen op weg.';
  else if (score >= 60) text += 'Je hebt een stevige basis. Met gerichte verdieping word je een echte AI-expert.';
  else if (score >= 40) text += 'Je bent goed op weg. De aanbevelingen hieronder zetten je de volgende stap.';
  else text += 'Je staat aan het begin van een boeiende reis. Start bij de basiskennis en bouw rustig uit.';
  return text;
}

function generateVerdict(score: number, role: Role): string {
  const r = role === 'student' ? 'studeren' : 'lesgeven';
  if (score >= 80) return `Je gebruikt AI als een tweede stem in je ${r}.`;
  if (score >= 60) return `Je hebt AI stevig in handen, tijd om het scherper in te zetten bij ${r}.`;
  if (score >= 40) return `Je hebt de basis te pakken en bent klaar om AI bewuster te gebruiken bij ${r}.`;
  if (score >= 20) return `Je hebt eerste ervaring met AI, er ligt een wereld open in je ${r}.`;
  return `Je staat aan het begin. Eén goede stap deze week brengt je al verder in je ${r}.`;
}

function generateInsights({
  categoryScores,
  selfAvg,
  perfAvg,
  knowledgeAvg,
  behaviorAvg,
  confidenceAdjusted,
  role,
}: {
  categoryScores: CategoryScore[];
  selfAvg: number;
  perfAvg: number;
  knowledgeAvg: number;
  behaviorAvg: number;
  confidenceAdjusted: boolean;
  role: Role;
}): Insight[] {
  const insights: Insight[] = [];

  if (confidenceAdjusted) {
    insights.push({
      title: 'Je schat jezelf hoger in dan je scores aangeven',
      description:
        'Bij self-assessment ben je positief, maar de praktijkvragen lieten ruimte voor verdieping. Eerlijke reflectie maakt je sterker, dit is precies waar je groei nu zit.',
      tone: 'attention',
    });
  } else if (selfAvg > 0 && perfAvg > selfAvg + 0.15) {
    insights.push({
      title: 'Je verkoopt jezelf te bescheiden',
      description: 'Bij de praktijkvragen scoor je beter dan je dacht. Je kunt meer dan je denkt, durf het te laten zien.',
      tone: 'positive',
    });
  }

  if (knowledgeAvg > 0.7 && behaviorAvg < 0.5) {
    insights.push({
      title: 'Je weet veel, maar past het nog weinig toe',
      description:
        role === 'student'
          ? 'Je hebt de theorie scherp, maar gebruikt AI nog niet structureel in je studieroutine. Eén gewoonte per week toevoegen sluit dit gat snel.'
          : 'Je hebt de theorie scherp, maar AI is nog geen vast onderdeel van je lespraktijk. Begin met één toepassing per week.',
      tone: 'attention',
    });
  } else if (behaviorAvg > 0.7 && knowledgeAvg < 0.5) {
    insights.push({
      title: 'Je gebruikt AI veel, maar mist diepte',
      description: 'Je bent een actieve gebruiker. Tijd om te investeren in waarom AI doet wat het doet, dat tilt je kwaliteit een niveau.',
      tone: 'attention',
    });
  }

  const high = categoryScores.filter((c) => c.score >= 75);
  if (high.length >= 3) {
    insights.push({
      title: 'Brede competentie',
      description: `Je scoort sterk op ${high.length} van de 6 categorieën. Dat geeft je een stevige basis om collega's of medestudenten mee te nemen.`,
      tone: 'positive',
    });
  }

  const low = categoryScores.filter((c) => c.score < 40);
  if (low.length >= 2) {
    insights.push({
      title: 'Focus loont',
      description: `Op ${low.length} categorieën liggen duidelijke groeikansen. Pak er één tegelijk aan, diepte werkt beter dan breedte.`,
      tone: 'neutral',
    });
  }

  // Always provide at least one insight
  if (insights.length === 0) {
    insights.push({
      title: 'Een evenwichtig profiel',
      description: 'Je scores liggen dicht bij elkaar, een stabiele basis. Kies één categorie om dit kwartaal echt te verdiepen.',
      tone: 'neutral',
    });
  }

  return insights.slice(0, 3);
}

function generateActionPlan(scores: CategoryScore[], role: Role): ActionItem[] {
  const sorted = [...scores].sort((a, b) => a.score - b.score);
  const top3 = sorted.slice(0, 3);
  return top3.map((c) => {
    const rec = RECOMMENDATION_MAP[c.category];
    const action = rec.actionItems[0];
    const prefix = role === 'student' ? 'Deze week' : 'Deze week';
    return {
      category: c.category,
      title: rec.title,
      step: `${prefix}: ${action.charAt(0).toLowerCase() + action.slice(1)}.`,
    };
  });
}

function generateNextStep(weakest: CategoryScore, role: Role): string {
  const rec = RECOMMENDATION_MAP[weakest.category];
  const action = rec.actionItems[0];
  const rolePrefix = role === 'student' ? 'Je eerste stap' : 'Een goede eerste stap';
  return `${rolePrefix}: ${action.charAt(0).toLowerCase() + action.slice(1)}. Begin hier vandaag nog mee!`;
}
