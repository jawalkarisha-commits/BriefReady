function fromSection(items, status, source) {
  return items.map(item => ({
    id: item.id,
    text: item.title,
    status,
    source,
    quote: item.evidence || null,
    dependsOn: [],
    conflictsWith: [],
  }))
}

export function buildWorkflowPayload(analysis, answers = []) {
  const requirements = analysis.modelRequirements
    ? [...analysis.modelRequirements]
    : [
        ...fromSection(analysis.confirmed, 'CONFIRMED', 'CLIENT'),
        ...fromSection(analysis.unclear, 'UNCLEAR', 'AI'),
        ...fromSection(analysis.missing, 'MISSING', 'AI'),
        ...fromSection(analysis.suggestions || [], 'SUGGESTED', 'AI'),
      ]

  const byId = new Map(requirements.map(item => [item.id, item]))
  for (const answer of answers) {
    const id = answer.requirementId || answer.questionId?.replace(/^(unclear|missing):/, '')
    if (!id) continue
    const existing = byId.get(id)
    if (existing) {
      byId.set(id, {
        ...existing,
        status: answer.unresolved ? 'UNCLEAR' : 'CONFIRMED',
        source: answer.unresolved ? 'AI' : 'CLARIFIED',
        quote: answer.unresolved ? existing.quote : answer.text,
      })
    } else if (!answer.unresolved) {
      byId.set(id, {
        id,
        text: answer.requirementTitle || id,
        status: 'CONFIRMED',
        source: 'CLARIFIED',
        quote: answer.text,
        dependsOn: [],
        conflictsWith: [],
      })
    }
  }

  const latestAnswer = answers.at(-1)
  const question = latestAnswer
    ? { reqId: latestAnswer.requirementId, text: latestAnswer.question }
    : analysis.modelQuestion || null

  return {
    requirements: [...byId.values()],
    question,
    history: answers.map(answer => ({ question: answer.question, answer: answer.text })),
    removed: [],
    mode: analysis.mode || null,
    fallbackReason: analysis.fallbackReason || null,
  }
}

export function toAnalysis(project, response) {
  const requirements = response.requirements || []
  const question = response.question || null
  const confirmed = []
  const unclear = []
  const missing = []
  const suggestions = []

  for (const requirement of requirements) {
    const item = {
      id: requirement.id,
      title: requirement.text,
      detail: requirement.status === 'CONFIRMED'
        ? 'Supported by the project brief or a client clarification.'
        : requirement.status === 'MISSING'
          ? 'The project brief does not specify this requirement.'
          : requirement.status === 'SUGGESTED'
            ? 'A suggestion to review; it is not confirmed by the client.'
            : 'This requirement needs clarification with the client.',
      evidence: requirement.quote || undefined,
      source: requirement.source,
      question: question?.reqId === requirement.id ? question.text : undefined,
    }
    if (requirement.status === 'CONFIRMED') confirmed.push(item)
    else if (requirement.status === 'MISSING') missing.push(item)
    else if (requirement.status === 'SUGGESTED') suggestions.push(item)
    else unclear.push(item)
  }

  return {
    mode: response.mode || 'demo',
    fallbackReason: response.fallbackReason || null,
    projectName: project.name,
    originalDescription: project.description,
    confirmed,
    unclear,
    missing,
    suggestions,
    counts: { confirmed: confirmed.length, unclear: unclear.length, missing: missing.length },
    modelRequirements: requirements,
    modelQuestion: question,
    modelConflicts: response.conflicts || [],
  }
}
