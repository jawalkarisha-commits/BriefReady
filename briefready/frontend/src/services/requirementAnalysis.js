import { analyzeProjectWorkflow } from './api.js'
import { toAnalysis } from './workflowPayload.js'

export async function analyzeRequirements(project) {
  if (!project?.id) {
    throw new Error('Save this project before starting its analysis.')
  }
  if (!project?.name?.trim() || !project?.description?.trim()) {
    throw new Error('A project name and description are required before analysis can start.')
  }

  const response = await analyzeProjectWorkflow(project.id, {
    requirements: [],
    question: null,
    history: [],
    removed: [],
  })
  return toAnalysis(project, response)
}
