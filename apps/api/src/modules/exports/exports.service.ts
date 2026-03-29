import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import * as ExcelJS from 'exceljs'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import * as path from 'path'
import * as fs from 'fs'
import { randomUUID } from 'crypto'

export interface ExportRequest {
  templateId: string
  from: string
  to: string
  locationId?: string
  userId?: string
  format: 'pdf' | 'xlsx'
}

const EXPORTS_DIR = path.join(process.cwd(), 'exports')

@Injectable()
export class ExportsService {
  constructor(private prisma: PrismaService) {
    if (!fs.existsSync(EXPORTS_DIR)) fs.mkdirSync(EXPORTS_DIR, { recursive: true })
  }

  async generate(requesterId: string, requesterRole: string, req: ExportRequest) {
    const template = await this.prisma.journalTemplate.findUnique({ where: { id: req.templateId } })
    if (!template) throw new NotFoundException('Шаблон не найден')

    const where: any = {
      templateId: req.templateId,
      isCancelled: false,
      createdAt: {
        gte: new Date(req.from),
        lte: new Date(req.to),
      },
      ...(req.locationId ? { locationId: req.locationId } : {}),
      ...(req.userId && requesterRole === 'ADMIN' ? { performedById: req.userId } : {}),
      ...(requesterRole === 'EMPLOYEE' ? { performedById: requesterId } : {}),
    }

    const entries = await this.prisma.journalEntry.findMany({
      where,
      include: {
        location: true,
        performedBy: { select: { name: true } },
        equipment: { select: { name: true } },
      },
      orderBy: { createdAt: 'asc' },
    })

    const fields = template.fields as any[]
    const fileId = randomUUID()
    const periodStr = `${format(new Date(req.from), 'dd.MM.yyyy', { locale: ru })}-${format(new Date(req.to), 'dd.MM.yyyy', { locale: ru })}`
    const filename = `${template.name}_${periodStr}.${req.format}`
    const filepath = path.join(EXPORTS_DIR, `${fileId}.${req.format}`)

    if (req.format === 'xlsx') {
      await this.generateXlsx(filepath, template.name, fields, entries)
    } else {
      await this.generatePdfHtml(filepath, template.name, fields, entries, periodStr)
    }

    return {
      url: `/api/v1/exports/download/${fileId}.${req.format}`,
      filename,
      generatedAt: new Date().toISOString(),
    }
  }

  private async generateXlsx(filepath: string, templateName: string, fields: any[], entries: any[]) {
    const wb = new ExcelJS.Workbook()
    wb.creator = 'MedJournal'
    const ws = wb.addWorksheet(templateName.substring(0, 31))

    // Header row
    const visibleFields = fields.filter(f => f.type !== 'computed' || f.computedFrom)
    const headers = ['№', 'Дата', 'Время', 'Помещение', 'Исполнитель']
    const dataFields = visibleFields.filter(f => !['date', 'time'].includes(f.key))
    dataFields.forEach(f => headers.push(f.label))

    ws.addRow(headers)
    ws.getRow(1).font = { bold: true }
    ws.getRow(1).fill = {
      type: 'pattern', pattern: 'solid',
      fgColor: { argb: 'FFE3EDF7' },
    }

    // Data rows
    entries.forEach((entry, idx) => {
      const data: any = entry.data ?? {}
      const date = format(new Date(entry.createdAt), 'dd.MM.yyyy', { locale: ru })
      const time = data.time ?? data.time_on ?? format(new Date(entry.createdAt), 'HH:mm')
      const row = [
        idx + 1,
        date,
        time,
        entry.location?.name ?? '',
        entry.performedBy?.name ?? '',
      ]
      dataFields.forEach(f => {
        const val = data[f.key]
        if (Array.isArray(val)) row.push(val.join(', '))
        else row.push(val ?? '')
      })
      ws.addRow(row)
    })

    // Auto-width columns
    ws.columns.forEach(col => {
      let maxLen = 12
      col.eachCell?.({ includeEmpty: false }, cell => {
        const len = String(cell.value ?? '').length
        if (len > maxLen) maxLen = len
      })
      col.width = Math.min(maxLen + 2, 50)
    })

    await wb.xlsx.writeFile(filepath)
  }

  private async generatePdfHtml(filepath: string, templateName: string, fields: any[], entries: any[], period: string) {
    // Generate HTML that will be saved as .html for now
    // In production: use Puppeteer to convert to PDF
    const dataFields = (fields as any[]).filter(f => !['date', 'time'].includes(f.key))
    const headers = ['№', 'Дата', 'Время', 'Помещение', 'Исполнитель', ...dataFields.map(f => f.label)]

    const rows = entries.map((entry, idx) => {
      const data: any = entry.data ?? {}
      const date = format(new Date(entry.createdAt), 'dd.MM.yyyy', { locale: ru })
      const time = data.time ?? data.time_on ?? format(new Date(entry.createdAt), 'HH:mm')
      const cells = [
        idx + 1, date, time,
        entry.location?.name ?? '',
        entry.performedBy?.name ?? '',
        ...dataFields.map(f => {
          const val = data[f.key]
          return Array.isArray(val) ? val.join(', ') : (val ?? '')
        }),
      ]
      return `<tr>${cells.map(c => `<td>${c}</td>`).join('')}</tr>`
    }).join('')

    const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<style>
  body { font-family: Arial, sans-serif; font-size: 10px; margin: 20px; }
  h2 { text-align: center; font-size: 14px; margin-bottom: 4px; }
  p.period { text-align: center; margin: 2px 0 12px; color: #555; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #999; padding: 4px 6px; text-align: left; }
  th { background: #e3edf7; font-weight: bold; }
  tr:nth-child(even) { background: #f9f9f9; }
  .footer { margin-top: 20px; font-size: 9px; color: #888; text-align: right; }
</style>
</head>
<body>
<h2>${templateName}</h2>
<p class="period">Период: ${period}</p>
<table>
  <thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
  <tbody>${rows || '<tr><td colspan="${headers.length}" style="text-align:center">Нет записей за выбранный период</td></tr>'}</tbody>
</table>
<div class="footer">Сформировано: ${format(new Date(), 'dd.MM.yyyy HH:mm', { locale: ru })} · MedJournal</div>
</body>
</html>`

    // Write HTML file (rename .pdf to .html for MVP without puppeteer)
    fs.writeFileSync(filepath.replace('.pdf', '.html'), html, 'utf-8')
    // Copy as pdf-named file so download works
    fs.writeFileSync(filepath, html, 'utf-8')
  }

  getFilePath(fileId: string): string {
    const filepath = path.join(EXPORTS_DIR, fileId)
    if (!fs.existsSync(filepath)) throw new NotFoundException('Файл не найден или истёк срок хранения')
    return filepath
  }
}
