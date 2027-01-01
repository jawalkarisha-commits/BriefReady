const pageWidth = 210
const pageHeight = 297
const margin = 18
const contentBottom = 276

const statusColors = {
  'Client Confirmed': [5, 120, 87],
  'AI Inferred': [109, 40, 217],
  'Awaiting Confirmation': [180, 83, 9],
}

function safeFilename(value) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase() || 'briefready-project'
}

export async function exportBriefPdf(document) {
  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const contentWidth = pageWidth - margin * 2
  let y = margin

  const addPage = () => {
    pdf.addPage()
    y = margin
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(8)
    pdf.setTextColor(109, 40, 217)
    pdf.text('BRIEFREADY  /  PROJECT BRIEF', margin, y)
    y += 11
  }

  const ensureSpace = height => {
    if (y + height > contentBottom) addPage()
  }

  const writeText = (value, { fontSize = 10, fontStyle = 'normal', color = [51, 65, 85], indent = 0, lineHeight = 5 } = {}) => {
    const text = String(value || '').trim()
    if (!text) return
    pdf.setFont('helvetica', fontStyle)
    pdf.setFontSize(fontSize)
    pdf.setTextColor(...color)
    const lines = pdf.splitTextToSize(text, contentWidth - indent)
    for (const line of lines) {
      ensureSpace(lineHeight)
      pdf.text(line, margin + indent, y)
      y += lineHeight
    }
  }

  const writeItem = item => {
    ensureSpace(13)
    writeText(item.title || 'Untitled item', { fontSize: 10.5, fontStyle: 'bold', color: [23, 23, 56], lineHeight: 5.2 })
    const statusColor = statusColors[item.status] || [71, 85, 105]
    writeText(`Status: ${item.status || 'Awaiting Confirmation'}`, { fontSize: 8, fontStyle: 'bold', color: statusColor, lineHeight: 4.2 })
    writeText(item.detail, { fontSize: 9, lineHeight: 4.5 })
    if (item.source) writeText(`Source: ${item.source}`, { fontSize: 8, color: [100, 116, 139], indent: 2, lineHeight: 4 })
    if (item.evidence) writeText(`Evidence: ${item.evidence}`, { fontSize: 8, fontStyle: 'italic', color: [100, 116, 139], indent: 2, lineHeight: 4 })
    y += 2
  }

  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(9)
  pdf.setTextColor(109, 40, 217)
  pdf.text('BRIEFREADY  /  PROJECT BRIEF', margin, y)
  y += 12
  writeText(document.projectName || 'Untitled project', { fontSize: 24, fontStyle: 'bold', color: [23, 23, 56], lineHeight: 10 })
  writeText('Editable project documentation draft', { fontSize: 10, color: [100, 116, 139], lineHeight: 5 })
  writeText('Demonstration workspace. Inferred labels are local demo examples and not AI-generated.', {
    fontSize: 8,
    color: [146, 64, 14],
    lineHeight: 4.5,
  })
  y += 5

  for (const section of document.sections) {
    ensureSpace(13)
    pdf.setDrawColor(221, 214, 254)
    pdf.setLineWidth(0.35)
    pdf.line(margin, y, pageWidth - margin, y)
    y += 6
    writeText(section.title, { fontSize: 13, fontStyle: 'bold', color: [91, 33, 182], lineHeight: 6.5 })
    for (const field of section.fields || []) {
      writeText(field.label, { fontSize: 9, fontStyle: 'bold', color: [51, 65, 85], lineHeight: 4.5 })
      writeText(field.value, { fontSize: 9.5, lineHeight: 4.8 })
      writeText(`Status: ${field.status || 'Awaiting Confirmation'}`, {
        fontSize: 8,
        fontStyle: 'bold',
        color: statusColors[field.status] || [71, 85, 105],
        lineHeight: 4,
      })
      if (field.source) writeText(`Source: ${field.source}`, { fontSize: 8, color: [100, 116, 139], lineHeight: 4 })
      y += 1
    }
    if ((section.items || []).length === 0 && (section.fields || []).length === 0) {
      writeText('No information has been provided for this section yet.', {
        fontSize: 9,
        color: [100, 116, 139],
        lineHeight: 4.8,
      })
    }
    for (const item of section.items || []) writeItem(item)
    y += 3
  }

  const pageCount = pdf.getNumberOfPages()
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page)
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(8)
    pdf.setTextColor(100, 116, 139)
    pdf.text('BriefReady  -  Frontend draft', margin, pageHeight - 9)
    pdf.text(`Page ${page} of ${pageCount}`, pageWidth - margin, pageHeight - 9, { align: 'right' })
  }

  pdf.save(`${safeFilename(document.projectName)}-project-brief.pdf`)
}
