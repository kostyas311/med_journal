import { Controller, Post, Get, Body, Param, Res, UseGuards } from '@nestjs/common'
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger'
import { Response } from 'express'
import * as path from 'path'
import { ExportsService, ExportRequest } from './exports.service'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { CurrentUser } from '../../common/decorators/current-user.decorator'

@ApiTags('exports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('exports')
export class ExportsController {
  constructor(private service: ExportsService) {}

  @Post('generate')
  @ApiOperation({ summary: 'Сгенерировать экспортный файл' })
  generate(@CurrentUser() user: any, @Body() req: ExportRequest) {
    return this.service.generate(user.id, user.role, req)
  }

  @Get('download/:fileId')
  @ApiOperation({ summary: 'Скачать сгенерированный файл' })
  download(@Param('fileId') fileId: string, @Res() res: Response) {
    const filepath = this.service.getFilePath(fileId)
    const ext = path.extname(fileId).toLowerCase()
    const contentType = ext === '.xlsx'
      ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      : ext === '.pdf' ? 'application/pdf' : 'text/html'
    res.setHeader('Content-Type', contentType)
    res.setHeader('Content-Disposition', `attachment; filename="${fileId}"`)
    res.sendFile(filepath)
  }
}
