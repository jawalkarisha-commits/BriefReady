import { analyzeProjectWorkflow } from './api.js'
import { buildWorkflowPayload } from './workflowPayload.js'

const notSureOption = { value: 'not-sure', label: 'Not sure yet', unresolved: true }
const customOption = { value: 'custom', label: 'Other - write my own', custom: true }

function optionsForUnclear(item, confirmed) {
  if (item.id === 'first-release-scope') {
    const capabilities = confirmed
      .filter(requirement => requirement.id.startsWith('capability-'))
      .map(requirement => ({ value: requirement.title, label: requirement.title }))

    return [
      ...(capabilities.length > 0
        ? capabilities
        : [
            { value: 'Core functionality', label: 'Core functionality' },
            { value: 'User experience', label: 'User experience' },
          ]),
      { value: 'All listed capabilities', label: 'All listed capabilities' },
      notSureOption,
      customOption,
    ]
  }

  if (item.id === 'user-roles') {
    return [
      { value: 'End users only', label: 'End users only' },
      { value: 'End users and administrators', label: 'End users and administrators' },
      { value: 'Customers and service providers', label: 'Customers and service providers' },
      notSureOption,
      customOption,
    ]
  }

  return [
    { value: 'Ease of use', label: 'Ease of use' },
    { value: 'Visual design', label: 'Visual design' },
    { value: 'Speed and responsiveness', label: 'Speed and responsiveness' },
    notSureOption,
    customOption,
  ]
}

function optionsForMissing(item) {
  if (item.id === 'timeline') {
    return [
      { value: 'Within 1 month', label: 'Within 1 month' },
      { value: '1-3 months', label: '1-3 months' },
      { value: '3-6 months', label: '3-6 months' },
      { value: 'No target date planned', label: 'No target date planned' },
      notSureOption,
      customOption,
    ]
  }
  if (item.id === 'platform') {
    return [
      { value: 'Web', label: 'Web' },
      { value: 'iOS', label: 'iOS' },
      { value: 'Android', label: 'Android' },
      { value: 'Web and mobile', label: 'Web and mobile' },
      notSureOption,
      customOption,
    ]
  }
  if (item.id === 'success-criteria') {
    return [
      { value: 'Task completion', label: 'Task completion' },
      { value: 'User adoption', label: 'User adoption' },
      { value: 'Revenue or cost savings', label: 'Revenue or cost savings' },
      notSureOption,
      customOption,
    ]
  }
  if (item.id === 'data-security') {
    return [
      { value: 'Public information only', label: 'Public information only' },
      { value: 'Personal data', label: 'Personal data' },
      { value: 'Payment information', label: 'Payment information' },
      notSureOption,
      customOption,
    ]
  }
  return [notSureOption, customOption]
}

export async function getNextClarificationQuestion({ project, analysis, answers }) {
  if (!project?.id || !project?.name?.trim() || !project?.description?.trim()) {
    throw new Error('Project details are missing. Return to the analysis page and try again.')
  }
  if (!analysis || !Array.isArray(analysis.confirmed) || !Array.isArray(analysis.unclear) || !Array.isArray(analysis.missing)) {
    throw new Error('Requirement analysis is unavailable. Return to the analysis page and try again.')
  }

  const response = await analyzeProjectWorkflow(project.id, buildWorkflowPayload(analysis, answers))
  const modelQuestion = response.question
  if (!modelQuestion) return null

  const requirement = response.requirements.find(item => item.id === modelQuestion.reqId)
  if (!requirement) return null
  const category = requirement.status === 'MISSING' ? 'missing' : 'unclear'
  const item = {
    id: requirement.id,
    title: requirement.text,
    question: modelQuestion.text,
  }
  const nextQuestion = {
    id: `workflow:${requirement.id}:${answers.length}`,
    requirementId: requirement.id,
    requirementTitle: requirement.text,
    category,
    prompt: modelQuestion.text,
    options: category === 'missing'
      ? optionsForMissing(item)
      : optionsForUnclear(item, analysis.confirmed),
  }
  const previousAnswer = answers.at(-1)
  return {
    ...nextQuestion,
    contextNote: previousAnswer ? `Previous answer considered: "${previousAnswer.text}"` : null,
  }
}

export function getBriefProgress(analysis, answers) {
  const resolvedAnswers = answers.filter(answer => !answer.unresolved)
  const resolvedRequirementIds = new Set(
    resolvedAnswers
      .filter(answer => answer.category === 'unclear' || answer.category === 'missing')
      .map(answer => answer.requirementId),
  )

  const clarified = resolvedAnswers
    .filter(answer => answer.category === 'unclear' || answer.category === 'missing')
    .map(answer => ({
      id: `clarified:${answer.questionId}`,
      title: answer.requirementTitle,
      detail: answer.text,
      source: 'Client clarification',
    }))

  const confirmedCapabilities = analysis.confirmed
    .filter(requirement => requirement.id.startsWith('capability-'))
  const hasScopeQuestion = analysis.unclear.some(item => item.id === 'first-release-scope')
  const additionalUnclear = confirmedCapabilities.length > 1 && !hasScopeQuestion
    ? [{
        id: 'confirmed-scope',
        title: 'First-release priorities',
        detail: 'The confirmed capabilities have not been prioritized for the first release.',
      }]
    : []

  return {
    confirmed: [...analysis.confirmed, ...clarified],
    unclear: [...analysis.unclear, ...additionalUnclear]
      .filter(item => !resolvedRequirementIds.has(item.id)),
    missing: analysis.missing.filter(item => !resolvedRequirementIds.has(item.id)),
    answeredCount: answers.length,
    totalCount: analysis.unclear.length + additionalUnclear.length + analysis.missing.length,
  }
}
