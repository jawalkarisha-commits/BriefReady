import { validateProjectWorkflow } from './api.js'
import { buildWorkflowPayload } from './workflowPayload.js'

export async function validateProject(project, analysis, answers = []) {
  if (!project?.id || !project?.name?.trim() || !project?.description?.trim()) {
    throw new Error('Project details are missing. Return to Create Project and try again.')
  }
  if (!analysis || !Array.isArray(analysis.confirmed) || !Array.isArray(analysis.unclear) || !Array.isArray(analysis.missing)) {
    throw new Error('Requirement analysis is unavailable. Return to the analysis stage and try again.')
  }

  return validateProjectWorkflow(project.id, buildWorkflowPayload(analysis, answers))
}
