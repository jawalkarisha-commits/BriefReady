import { analyzeProjectImpact } from './api.js'
import { buildWorkflowPayload } from './workflowPayload.js'

const STOP_WORDS = new Set([
  'about', 'after', 'also', 'and', 'are', 'because', 'been', 'before', 'being', 'between',
  'brief', 'capability', 'could', 'experience', 'explicitly', 'from', 'have', 'into', 'mentions',
  'more', 'must', 'need', 'only', 'part', 'product', 'project', 'should', 'support', 'that',
  'their', 'there', 'these', 'they', 'this', 'those', 'through', 'using', 'with', 'would', 'your',
])

function words(value) {
  return new Set(
    (value || '')
      .toLowerCase()
      .match(/[a-z0-9][a-z0-9-]*/g)
      ?.filter(word => word.length > 3 && !STOP_WORDS.has(word)) || [],
  )
}

function changeTerms(change) {
  if (change.mode === 'new') return [...words(`${change.proposed.title} ${change.proposed.detail}`)]
  const before = words(`${change.original.title} ${change.original.detail}`)
  const after = words(`${change.proposed.title} ${change.proposed.detail}`)
  return [...new Set([...before, ...after])].filter(word => before.has(word) !== after.has(word))
}

function titleMatches(title, candidate) {
  const normalizedTitle = (title || '').toLowerCase().trim()
  const normalizedCandidate = (candidate || '').toLowerCase().trim()
  return normalizedTitle && normalizedCandidate
    && (normalizedTitle === normalizedCandidate
      || normalizedTitle.includes(normalizedCandidate)
      || normalizedCandidate.includes(normalizedTitle))
}

function listDocumentItems(document) {
  const seen = new Set()
  return document.sections.flatMap(section => section.items
    .filter(item => {
      if (seen.has(item.id)) return false
      seen.add(item.id)
      return true
    })
    .map(item => ({ ...item, sectionId: section.id, sectionTitle: section.title })))
}

function relevantMatches(item, terms) {
  const allMatches = terms.filter(term => words(`${item.title} ${item.detail}`).has(term))
  const titleMatches = terms.filter(term => words(item.title).has(term))
  return titleMatches.length || allMatches.length >= 2 ? allMatches : []
}

function getNewDependencySuggestions(terms, existingDependencies) {
  const addedText = terms.join(' ')
  const rules = [
    {
      pattern: /\b(payment|payments|checkout|transaction)\w*\b/i,
      title: 'Payment processing integration',
      reason: 'Payment-related scope may require a payment provider and transaction handling.',
    },
    {
      pattern: /\b(delivery|dispatch|shipping|ship)\w*\b/i,
      title: 'Order placement and fulfilment',
      reason: 'Delivery-related scope may depend on an order and fulfilment workflow.',
    },
    {
      pattern: /\b(booking|appointment|schedule|scheduling)\w*\b/i,
      title: 'Availability management',
      reason: 'Booking-related scope may depend on available time slots.',
    },
    {
      pattern: /\b(notification|notifications|alert|alerts)\b/i,
      title: 'Messaging or notification provider',
      reason: 'Outbound notifications may need a delivery channel or provider.',
    },
    {
      pattern: /\b(role|roles|admin|administrator|permission|permissions)\w*\b/i,
      title: 'Authentication and access control',
      reason: 'Role-related scope may depend on identity and permission rules.',
    },
  ]

  return rules
    .filter(rule => {
      if (!rule.pattern.test(addedText)) return false
      return !existingDependencies.some(dependency => {
        const existingWords = words(`${dependency.dependentTitle} ${dependency.prerequisiteTitle}`)
        return [...words(rule.title)].some(word => existingWords.has(word))
      })
    })
    .map(rule => ({
      id: `suggested-dependency:${rule.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      title: rule.title,
      detail: rule.reason,
      source: 'Local demonstration heuristic; not confirmed',
    }))
}

function itemImpact(item, kind, reason, viaId) {
  return {
    id: `${kind}:${item.id}`,
    targetId: item.id,
    title: item.title,
    detail: item.detail,
    sectionId: item.sectionId,
    sectionTitle: item.sectionTitle,
    kind,
    reason,
    viaId,
  }
}

function analyzeScopeChangeLocally(change, document, validation) {
  const items = listDocumentItems(document)
  const terms = changeTerms(change)
  const target = change.mode === 'modify'
    ? items.find(item => item.id === change.targetId)
    : null
  const directById = new Map()
  const dependencies = validation?.dependencies || []

  for (const item of items) {
    if (
      item.id === change.targetId
      || ['dependencies', 'open-questions', 'technical', 'deliverables'].includes(item.sectionId)
    ) continue
    const matches = relevantMatches(item, terms)
    if (matches.length) {
      directById.set(item.id, itemImpact(
        item,
        'direct',
        `Shares changed term${matches.length > 1 ? 's' : ''} with the proposal: ${matches.join(', ')}.`,
      ))
    }
  }

  const relatedDependencies = dependencies.filter(dependency => (
    titleMatches(target?.title || change.proposed.title, dependency.dependentTitle)
    || titleMatches(target?.title || change.proposed.title, dependency.prerequisiteTitle)
  ))
  for (const dependency of relatedDependencies) {
    const counterpartTitle = titleMatches(target?.title || change.proposed.title, dependency.dependentTitle)
      ? dependency.prerequisiteTitle
      : dependency.dependentTitle
    const counterpart = items.find(item => (
      !['dependencies', 'open-questions'].includes(item.sectionId)
      && titleMatches(item.title, counterpartTitle)
    ))
    if (counterpart && counterpart.id !== change.targetId && !directById.has(counterpart.id)) {
      directById.set(counterpart.id, itemImpact(
        counterpart,
        'direct',
        `An existing dependency connects this requirement to the change: ${dependency.explanation}`,
      ))
    }
  }

  const indirectById = new Map()
  const directItems = [...directById.values()]
  for (const dependency of dependencies) {
    const directItem = directItems.find(item => (
      titleMatches(item.title, dependency.dependentTitle) || titleMatches(item.title, dependency.prerequisiteTitle)
    ))
    if (!directItem) continue
    const counterpartTitle = titleMatches(directItem.title, dependency.dependentTitle)
      ? dependency.prerequisiteTitle
      : dependency.dependentTitle
    const counterpart = items.find(item => titleMatches(item.title, counterpartTitle))
    if (counterpart && counterpart.id !== change.targetId && !directById.has(counterpart.id)) {
      indirectById.set(counterpart.id, itemImpact(
        counterpart,
        'indirect',
        `This requirement is connected through the existing dependency "${dependency.dependentTitle} depends on ${dependency.prerequisiteTitle}".`,
        directItem.targetId,
      ))
    }
  }

  const affected = [...directById.values(), ...indirectById.values()]
  const indirectDependencies = dependencies.flatMap(dependency => {
    if (relatedDependencies.some(item => item.id === dependency.id)) return []
    const directItem = directItems.find(item => (
      titleMatches(item.title, dependency.dependentTitle)
      || titleMatches(item.title, dependency.prerequisiteTitle)
    ))
    if (!directItem) return []
    return [{
      id: dependency.id,
      title: `${dependency.dependentTitle} depends on ${dependency.prerequisiteTitle}`,
      detail: dependency.explanation,
      reason: `This saved dependency is connected to the directly affected requirement "${directItem.title}".`,
      source: dependency.source,
      viaId: directItem.targetId,
    }]
  })
  const affectedDependencies = relatedDependencies.map(dependency => ({
    id: dependency.id,
    title: `${dependency.dependentTitle} depends on ${dependency.prerequisiteTitle}`,
    detail: dependency.explanation,
    reason: 'The changed requirement is an endpoint of this saved dependency.',
    source: dependency.source,
  }))
  const moduleNames = [...new Set([
    ...(target ? [target.sectionTitle] : []),
    ...affected.map(item => item.sectionTitle),
    ...(affectedDependencies.length || indirectDependencies.length ? ['Dependencies'] : []),
  ])]
  const technicalSection = document.sections.find(section => section.id === 'technical')
  const affectedTechnicalComponents = (technicalSection?.items || [])
    .flatMap(item => {
      const matches = relevantMatches(item, terms)
      return matches.length
        ? [{ id: item.id, title: item.title, detail: item.detail, reason: `Matched changed terms: ${matches.join(', ')}.` }]
        : []
    })
  const inferredComponents = [
    {
      pattern: /\b(payment|payments|checkout|transaction)\w*\b/i,
      title: 'Payment integration',
      reason: 'A new or changed payment-related term triggered this local rule.',
    },
    {
      pattern: /\b(role|roles|admin|administrator|permission|permissions)\w*\b/i,
      title: 'Identity and access control',
      reason: 'A new or changed access-related term triggered this local rule.',
    },
    {
      pattern: /\b(notification|notifications|alert|alerts)\b/i,
      title: 'Notification delivery',
      reason: 'A new or changed notification term triggered this local rule.',
    },
    {
      pattern: /\b(booking|appointment|schedule|scheduling)\w*\b/i,
      title: 'Availability and calendar logic',
      reason: 'A new or changed scheduling term triggered this local rule.',
    },
  ]
    .filter(component => component.pattern.test(terms.join(' ')))
    .map((component, index) => ({
      id: `inferred-component:${index}`,
      title: component.title,
      detail: component.reason,
      inferred: true,
    }))
  const technicalComponents = [...affectedTechnicalComponents, ...inferredComponents]
  const deliverablesSection = document.sections.find(section => section.id === 'deliverables')
  const affectedDeliverables = (deliverablesSection?.items || [])
    .flatMap(item => {
      const matches = relevantMatches(item, terms)
      const isChangedDeliverable = change.mode === 'modify'
        && item.id === target?.id
        && target?.sectionId === 'deliverables'
      return matches.length || isChangedDeliverable
        ? [{ ...item, reason: matches.length ? `Matched changed terms: ${matches.join(', ')}.` : 'The changed item is itself a deliverable.' }]
        : []
    })
  if (change.mode === 'new' && change.sectionId === 'deliverables') {
    affectedDeliverables.push({
      id: `proposed:${change.id}`,
      title: change.proposed.title,
      detail: change.proposed.detail,
      reason: 'Proposed deliverable; this entry is added only if the change is accepted.',
    })
  }
  const newDependencies = getNewDependencySuggestions(terms, dependencies)
  const additionalWork = [
    {
      id: 'acceptance-criteria',
      title: 'Review acceptance criteria',
      detail: `Confirm how "${change.proposed.title}" should behave before implementation.`,
      source: 'General change-review consideration',
    },
    {
      id: 'regression-tests',
      title: 'Review regression coverage',
      detail: 'Add or adjust tests for the changed behavior and its directly related requirements.',
      source: 'General change-review consideration',
    },
  ]
  if (technicalComponents.length) {
    additionalWork.push({
      id: 'integration-tests',
      title: 'Review integration tests',
      detail: 'If an affected component is confirmed, test its interactions with connected features.',
      source: 'Local demonstration consideration',
    })
  }
  const changedNode = {
    id: change.id || 'proposed-change',
    targetId: change.targetId || change.id || 'proposed-change',
    title: change.proposed.title,
    detail: change.proposed.detail,
    sectionId: change.sectionId || target?.sectionId || '',
    sectionTitle: target?.sectionTitle || document.sections.find(section => section.id === change.sectionId)?.title || 'New requirement',
    kind: 'changed',
    reason: change.mode === 'new' ? 'New proposed requirement.' : 'Modified requirement; approval is still required.',
  }
  const openQuestions = document.sections.find(section => section.id === 'open-questions')?.items || []
  const relatedOpenQuestions = openQuestions.filter(question => (
    relevantMatches(question, terms).length > 0
  ))

  return {
    mode: 'demo',
    changed: changedNode,
    directlyAffected: [...directById.values()],
    indirectlyAffected: [...indirectById.values()],
    affectedRequirements: change.mode === 'modify' ? [changedNode, ...affected] : affected,
    affectedDependencies,
    indirectDependencies,
    affectedModules: moduleNames,
    affectedTechnicalComponents: technicalComponents,
    affectedDeliverables,
    newDependencies,
    additionalWork,
    unresolvedDecisions: relatedOpenQuestions.length + newDependencies.length,
    insight: [
      change.mode === 'new'
        ? 'A new requirement will expand the working brief if approved.'
        : 'The proposal changes an existing brief item; the current version remains intact until approval.',
      affected.length
        ? `${affected.length} existing requirement${affected.length === 1 ? '' : 's'} matched local term/dependency rules.`
        : 'No other requirement matched the local term/dependency rules.',
      affectedDependencies.length
        ? `${affectedDependencies.length} saved dependency relation${affectedDependencies.length === 1 ? '' : 's'} touch this requirement.`
        : 'No saved dependency relation directly references this requirement.',
      indirectDependencies.length
        ? `${indirectDependencies.length} additional dependency relation${indirectDependencies.length === 1 ? '' : 's'} connect to a directly affected requirement.`
        : 'No additional indirect dependency path was identified by the local rules.',
      newDependencies.length
        ? `${newDependencies.length} possible prerequisite${newDependencies.length === 1 ? '' : 's'} need client review.`
        : 'No new prerequisite suggestion was triggered by the local rules.',
    ],
  }
}

export async function analyzeScopeChange(change, document, validation, projectId, analysis, answers) {
  const local = analyzeScopeChangeLocally(change, document, validation)
  const remote = await analyzeProjectImpact(projectId, {
    workflow: buildWorkflowPayload(analysis, answers),
    change,
    document,
  })
  const directById = new Map(local.directlyAffected.map(item => [item.targetId, item]))
  for (const item of remote.directlyAffected || []) directById.set(item.targetId, item)
  const directlyAffected = [...directById.values()]
  const indirectById = new Map(
    local.indirectlyAffected
      .filter(item => !directById.has(item.targetId))
      .map(item => [item.targetId, item]),
  )
  const indirectlyAffected = [...indirectById.values()]
  const changedItem = change.mode === 'modify' ? [local.changed] : []

  return {
    ...local,
    mode: remote.mode || local.mode,
    fallbackReason: remote.fallbackReason || null,
    directlyAffected,
    indirectlyAffected,
    affectedRequirements: [...changedItem, ...directlyAffected, ...indirectlyAffected],
    affectedDependencies: [
      ...new Map([
        ...local.affectedDependencies,
        ...(remote.affectedDependencies || []),
      ].map(item => [item.id, item])).values(),
    ],
    affectedModules: [...new Set([...local.affectedModules, ...(remote.affectedModules || [])])],
    insight: [...local.insight, ...(remote.insight || [])],
  }
}

export function diffWords(original, proposed) {
  const tokenize = text => (text.match(/\S+|\s+/g) || [])
  const before = tokenize(original || '')
  const after = tokenize(proposed || '')
  const width = after.length + 1
  const table = new Uint32Array((before.length + 1) * width)

  for (let i = before.length - 1; i >= 0; i -= 1) {
    for (let j = after.length - 1; j >= 0; j -= 1) {
      const index = i * width + j
      table[index] = before[i] === after[j]
        ? table[(i + 1) * width + j + 1] + 1
        : Math.max(table[(i + 1) * width + j], table[i * width + j + 1])
    }
  }

  const chunks = []
  const push = (value, type) => {
    if (!value) return
    const previous = chunks.at(-1)
    if (previous?.type === type) previous.text += value
    else chunks.push({ text: value, type })
  }
  let i = 0
  let j = 0
  while (i < before.length && j < after.length) {
    if (before[i] === after[j]) {
      push(before[i], 'same')
      i += 1
      j += 1
    } else if (table[(i + 1) * width + j] >= table[i * width + j + 1]) {
      push(before[i], 'removed')
      i += 1
    } else {
      push(after[j], 'added')
      j += 1
    }
  }
  while (i < before.length) push(before[i++], 'removed')
  while (j < after.length) push(after[j++], 'added')
  return chunks
}
