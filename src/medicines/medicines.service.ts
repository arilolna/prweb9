import {
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateMedicineDto } from './dto/create-medicine.dto';
import { UpdateMedicineDto } from './dto/update-medicine.dto';
import { MedicineEntity } from './entities/medicine.entity';

@Injectable()
export class MedicinesService implements OnApplicationBootstrap {
  private readonly logger = new Logger(MedicinesService.name);

  constructor(
    @InjectRepository(MedicineEntity)
    private readonly medicinesRepository: Repository<MedicineEntity>,
  ) {}

  /** Початкові демонстраційні дані (лише якщо таблиця порожня). */
  async onApplicationBootstrap(): Promise<void> {
    if ((await this.medicinesRepository.count()) > 0) {
      return;
    }
    const seed: Partial<MedicineEntity>[] = [
      { name: 'Парацетамол 500 мг', description: 'Жарознижувальний та знеболювальний засіб', price: 45.5, stock: 120, requiresPrescription: false },
      { name: 'Ібупрофен 200 мг', description: 'Протизапальний засіб', price: 78, stock: 80, requiresPrescription: false },
      { name: 'Вітамін C 1000 мг', description: 'Харчова добавка', price: 120, stock: 200, requiresPrescription: false },
      { name: 'Активоване вугілля', description: 'Ентеросорбент', price: 30, stock: 150, requiresPrescription: false },
      { name: 'Амоксицилін 500 мг', description: 'Антибіотик. Відпускається за рецептом', price: 150, stock: 40, requiresPrescription: true },
      { name: 'Лізиноприл 10 мг', description: 'Препарат від гіпертензії. Відпускається за рецептом', price: 95, stock: 60, requiresPrescription: true },
      { name: 'Метформін 850 мг', description: 'Цукрознижувальний засіб. Відпускається за рецептом', price: 110, stock: 50, requiresPrescription: true },
    ];
    await this.medicinesRepository.save(seed.map((item) => this.medicinesRepository.create(item)));
    this.logger.log(`Додано ${seed.length} демонстраційних лікарських засобів`);
  }

  /** Публічний каталог: лише безрецептурні препарати. */
  findAllOtc(): Promise<MedicineEntity[]> {
    return this.medicinesRepository.find({
      where: { requiresPrescription: false },
      order: { name: 'ASC' },
    });
  }

  async findOneOtc(id: string): Promise<MedicineEntity> {
    const medicine = await this.medicinesRepository.findOne({
      where: { id, requiresPrescription: false },
    });
    if (!medicine) {
      throw new NotFoundException('Безрецептурний препарат не знайдено');
    }
    return medicine;
  }

  /** Рецептурні препарати (для PHARMACIST та ADMIN). */
  findAllPrescription(): Promise<MedicineEntity[]> {
    return this.medicinesRepository.find({
      where: { requiresPrescription: true },
      order: { name: 'ASC' },
    });
  }

  create(dto: CreateMedicineDto): Promise<MedicineEntity> {
    return this.medicinesRepository.save(this.medicinesRepository.create(dto));
  }

  async update(id: string, dto: UpdateMedicineDto): Promise<MedicineEntity> {
    const medicine = await this.findOneAny(id);
    Object.assign(medicine, dto);
    return this.medicinesRepository.save(medicine);
  }

  async remove(id: string): Promise<void> {
    const medicine = await this.findOneAny(id);
    await this.medicinesRepository.remove(medicine);
  }

  private async findOneAny(id: string): Promise<MedicineEntity> {
    const medicine = await this.medicinesRepository.findOne({ where: { id } });
    if (!medicine) {
      throw new NotFoundException('Лікарський засіб не знайдено');
    }
    return medicine;
  }
}
