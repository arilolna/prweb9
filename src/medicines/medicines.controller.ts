import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { CreateMedicineDto } from './dto/create-medicine.dto';
import { UpdateMedicineDto } from './dto/update-medicine.dto';
import { MedicinesService } from './medicines.service';

@Controller('medicines')
export class MedicinesController {
  constructor(private readonly medicinesService: MedicinesService) {}

  /** Публічно: перегляд безрецептурних ліків. */
  @Public()
  @Get()
  findAll() {
    return this.medicinesService.findAllOtc();
  }

  /** Рецептурні ліки бачать лише фармацевт та адміністратор. Маршрут стоїть ПЕРЕД ':id'. */
  @Roles(Role.PHARMACIST, Role.ADMIN)
  @Get('prescription')
  findPrescription() {
    return this.medicinesService.findAllPrescription();
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.medicinesService.findOneOtc(id);
  }

  @Roles(Role.PHARMACIST, Role.ADMIN)
  @Post()
  create(@Body() dto: CreateMedicineDto) {
    return this.medicinesService.create(dto);
  }

  @Roles(Role.PHARMACIST, Role.ADMIN)
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateMedicineDto) {
    return this.medicinesService.update(id, dto);
  }

  @Roles(Role.PHARMACIST, Role.ADMIN)
  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.medicinesService.remove(id);
  }
}
