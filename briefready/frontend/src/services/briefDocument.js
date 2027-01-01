const SECTION_TITLES = [
  ['overview', 'Project Overview'],
  ['objectives', 'Project Objectives'],
  ['roles', 'User Roles and Permissions'],
  ['functional', 'Functional Requirements'],
  ['non-functional', 'Non-Functional Requirements'],
  ['technical', 'Technical Requirements'],
  ['dependencies', 'Dependencies'],
  ['conflicts', 'Conflict Resolution Summary'],
  ['open-questions', 'Open Questions'],
  ['deliverables', 'Project Deliverables'],
  ['assumptions', 'Assumptions and Constraints'],
]

function makeItem(id, title, detail, status, source, evidence = '') {
  return { id, title, detail: detail || '', status, source: source || '', evidence: evidence || '' }
}

function answerSection(requirementId) {
  if (/user-roles|audience/i.test(requirementId)) return 'roles'
  if (/platform|technical|integration/i.test(requirementId)) return 'technical'
  if (/success-criteria|project-intent|timeline|milestone/i.test(requirementId)) return 'objectives'
  if (/data-security|privacy|secure|scalable|performance|modern|easy|simple|intuitive|fast|quick|seamless|user-friendly/i.test(requirementId)) {
    return 'non-functional'
  }
  return 'functional'
}

function analysisItem(requirement, idPrefix = 'analysis') {
  return makeItem(
    `${idPrefix}:${requirement.id}`,
    requirement.title,
    requirement.detail,
    'Client Confirmed',
    'Original project description',
    requirement.evidence,
  )
}

function questionItem(requirement, answer) {
  return makeItem(
    `question:${requirement.id}`,
    requirement.title,
    answer?.unresolved
      ? `${requirement.detail} Client answer: ${answer.text}`
      : requirement.detail,
    answer && !answer.unresolved ? 'Client Confirmed' : 'Awaiting Confirmation',
    answer ? `Client clarification: ${answer.question}` : 'Original analysis: clarification needed',
    answer && !answer.unresolved ? answer.text : '',
  )
}

export function createBriefDocument({ project, analysis, answers = [], validation, decisions = {} }) {
  const sections = Object.fromEntries(SECTION_TITLES.map(([id, title]) => [
    id,
    { id, title, fields: [], items: [] },
  ]))

  sections.overview.fields = [
    {
      id: 'project-name',
      label: 'Project name',
      value: project.name,
      status: 'Client Confirmed',
      source: 'Create Project',
    },
    {
      id: 'project-description',
      label: 'Original project description',
      value: project.description,
      status: 'Client Confirmed',
      source: 'Create Project',
    },
  ]

  for (const requirement of analysis.confirmed) {
    const item = analysisItem(requirement)
    if (requirement.id === 'project-intent') {
      sections.objectives.items.push(item)
    } else if (requirement.id === 'audience') {
      sections.roles.items.push(item)
    } else if (requirement.id.startsWith('capability-')) {
      sections.functional.items.push(item)
    } else {
      sections.overview.items.push(item)
    }
  }

  for (const note of project.notes || []) {
    sections.overview.items.push(makeItem(
      `note:${note.name}:${note.size}`,
      `Attached note: ${note.name}`,
      `Client-provided text file (${note.size.toLocaleString()} bytes). Its contents were preserved with the project but were not analyzed by the local demo rules.`,
      'Client Confirmed',
      `Attached file: ${note.name}`,
    ))
  }

  const resolvedRequirementIds = new Set(
    answers
      .filter(answer => !answer.unresolved)
      .map(answer => answer.requirementId),
  )

  for (const requirement of [...analysis.unclear, ...analysis.missing]) {
    const answer = answers.find(item => item.requirementId === requirement.id)
    if (resolvedRequirementIds.has(requirement.id)) continue
    const item = questionItem(requirement, answer)
    sections['open-questions'].items.push(item)
    const targetSection = answerSection(requirement.id)
    if (targetSection !== 'open-questions') sections[targetSection].items.push({ ...item })
  }

  const knownQuestionIds = new Set([...analysis.unclear, ...analysis.missing].map(item => item.id))
  for (const answer of answers) {
    if (!answer.unresolved) {
      const item = makeItem(
        `answer:${answer.questionId}`,
        answer.requirementTitle,
        answer.text,
        'Client Confirmed',
        `Client clarification: ${answer.question}`,
        answer.text,
      )
      sections[answerSection(answer.requirementId)].items.push(item)
      continue
    }
    if (answer.unresolved && !knownQuestionIds.has(answer.requirementId)) {
      sections['open-questions'].items.push(makeItem(
        `answer:${answer.questionId}`,
        answer.requirementTitle,
        `Client is not ready to confirm: ${answer.text}`,
        'Awaiting Confirmation',
        `Client clarification: ${answer.question}`,
      ))
    }
  }

  for (const suggestion of analysis.suggestions) {
    sections['non-functional'].items.push(makeItem(
      `suggestion:${suggestion.id}`,
      suggestion.title,
      suggestion.detail,
      'AI Inferred',
      'Static demonstration suggestion; not generated by an AI model',
    ))
  }

  for (const dependency of validation?.dependencies || []) {
    sections.dependencies.items.push(makeItem(
      `dependency:${dependency.id}`,
      `${dependency.dependentTitle} depends on ${dependency.prerequisiteTitle}`,
      `${dependency.category}. ${dependency.explanation} Affected features: ${dependency.affectedFeatures.join(', ')}.`,
      'AI Inferred',
      dependency.source,
    ))
  }

  for (const conflict of validation?.conflicts || []) {
    const decision = decisions[conflict.id]
    const confirmed = decision?.status === 'confirmed'
    const status = confirmed ? 'Client Confirmed' : 'Awaiting Confirmation'
    const resolution = confirmed
      ? decision.resolution
      : decision?.status === 'needs-clarification'
        ? 'Client requested clarification before resolving this conflict.'
        : `Suggested resolutions: ${conflict.resolutions.join(' / ')}`
    sections.conflicts.items.push(makeItem(
      `conflict:${conflict.id}`,
      conflict.title,
      `${conflict.explanation} ${resolution}`,
      status,
      confirmed ? 'Client-selected resolution' : conflict.source,
      `${conflict.first.text} (${conflict.first.source}); ${conflict.second.text} (${conflict.second.source})`,
    ))
  }

  return {
    version: 1,
    projectName: project.name,
    sourceMode: 'demo',
    revision: 0,
    savedRevision: 0,
    savedAt: null,
    sections: SECTION_TITLES.map(([id]) => sections[id]),
  }
}

export function getBriefSectionCount(section) {
  return (section.fields?.length || 0) + (section.items?.length || 0)
}

export function getBriefStatusCounts(document) {
  const seen = new Set()
  return document.sections.reduce((counts, section) => {
    for (const item of [...(section.fields || []), ...(section.items || [])]) {
      if (seen.has(item.id)) continue
      seen.add(item.id)
      counts[item.status] = (counts[item.status] || 0) + 1
    }
    return counts
  }, {})
}

export function refreshBriefDocument(current, sourceDocument) {
  const deletedItemIds = new Set(current.deletedItemIds || [])
  const sections = sourceDocument.sections.map(sourceSection => {
    const previousSection = current.sections.find(section => section.id === sourceSection.id)
    if (!previousSection) return sourceSection

    const previousFields = new Map(previousSection.fields.map(field => [field.id, field]))
    const previousItems = new Map(previousSection.items.map(item => [item.id, item]))
    const sourceItemIds = new Set(sourceSection.items.map(item => item.id))
    const fields = sourceSection.fields.map(field => {
      const previous = previousFields.get(field.id)
      return previous?.edited ? previous : field
    })
    const items = sourceSection.items
      .filter(item => !deletedItemIds.has(item.id))
      .map(item => {
        const previous = previousItems.get(item.id)
        return previous?.edited ? previous : item
      })
    const retainedItems = previousSection.items.filter(item => (
      item.id.startsWith('manual:')
      || (item.edited && !sourceItemIds.has(item.id))
    ))

    return { ...sourceSection, fields, items: [...items, ...retainedItems] }
  })
  const projectName = sections
    .find(section => section.id === 'overview')
    ?.fields.find(field => field.id === 'project-name')?.value || sourceDocument.projectName
  const refreshed = {
    ...current,
    projectName,
    sections,
    deletedItemIds: [...deletedItemIds],
  }
  const previousContent = JSON.stringify({
    projectName: current.projectName,
    sections: current.sections,
    deletedItemIds: current.deletedItemIds || [],
  })
  const refreshedContent = JSON.stringify({
    projectName: refreshed.projectName,
    sections: refreshed.sections,
    deletedItemIds: refreshed.deletedItemIds,
  })

  return {
    ...refreshed,
    revision: current.revision + (previousContent === refreshedContent ? 0 : 1),
  }
}
