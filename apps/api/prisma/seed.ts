import { PrismaClient } from '@prisma/client'
import * as bcrypt from 'bcrypt'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // === USERS ===
  const adminPassword = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD || 'Admin123!', 12)
  const admin = await prisma.user.upsert({
    where: { email: process.env.SEED_ADMIN_EMAIL || 'admin@medjournal.local' },
    update: {},
    create: {
      email: process.env.SEED_ADMIN_EMAIL || 'admin@medjournal.local',
      name: process.env.SEED_ADMIN_NAME || 'Администратор',
      passwordHash: adminPassword,
      role: 'ADMIN',
    },
  })
  console.log(`✓ Admin: ${admin.email}`)

  const employeePass = await bcrypt.hash('Employee123!', 12)
  const employees = await Promise.all([
    prisma.user.upsert({
      where: { email: 'ivanova@medjournal.local' },
      update: {},
      create: { email: 'ivanova@medjournal.local', name: 'Иванова Мария Петровна', passwordHash: employeePass, role: 'EMPLOYEE' },
    }),
    prisma.user.upsert({
      where: { email: 'smirnova@medjournal.local' },
      update: {},
      create: { email: 'smirnova@medjournal.local', name: 'Смирнова Анна Владимировна', passwordHash: employeePass, role: 'EMPLOYEE' },
    }),
    prisma.user.upsert({
      where: { email: 'petrov@medjournal.local' },
      update: {},
      create: { email: 'petrov@medjournal.local', name: 'Петров Дмитрий Сергеевич', passwordHash: employeePass, role: 'EMPLOYEE' },
    }),
  ])
  console.log(`✓ Employees: ${employees.length}`)

  // === LOCATIONS ===
  const locationData = [
    { name: 'Кабинет №106', code: '106' },
    { name: 'Кабинет №108', code: '108' },
    { name: 'Кабинет №110', code: '110' },
    { name: 'Кабинет №111', code: '111' },
    { name: 'Кабинет №214', code: '214' },
    { name: 'Кабинет №303', code: '303' },
    { name: 'Кабинет №306', code: '306' },
    { name: 'Кабинет №308', code: '308' },
    { name: 'Кабинет №310', code: '310' },
    { name: 'Кабинет №408', code: '408' },
    { name: 'Кабинет №409', code: '409' },
    { name: 'Коридор 1 этаж', code: 'corridor-1' },
    { name: 'Склад медикаментов', code: 'pharmacy' },
  ]
  const locations = await Promise.all(
    locationData.map(d =>
      prisma.location.upsert({
        where: { code: d.code },
        update: {},
        create: d,
      })
    )
  )
  console.log(`✓ Locations: ${locations.length}`)

  // === EQUIPMENT ===
  const pharmLocation = locations.find(l => l.code === 'pharmacy')!
  const loc106 = locations.find(l => l.code === '106')!
  const loc108 = locations.find(l => l.code === '108')!

  const equipment = await Promise.all([
    prisma.equipment.create({
      data: {
        name: 'Холодильник №6',
        locationId: pharmLocation.id,
        type: 'refrigerator',
        metadata: { thermometerCount: 2, hasIndicator: true },
      },
    }),
    prisma.equipment.create({
      data: {
        name: 'Холодильник №7',
        locationId: pharmLocation.id,
        type: 'refrigerator',
        metadata: { thermometerCount: 2, hasIndicator: false },
      },
    }),
    prisma.equipment.create({
      data: {
        name: 'УФ лампа ОБН-150 (каб. 106)',
        locationId: loc106.id,
        type: 'uv_lamp',
        metadata: {
          lampType: 'ОБН-150',
          resourceHours: 8000,
          areaM2: 8.9,
          commissionedAt: '2023-08-31',
          hasPpe: true,
        },
      },
    }),
    prisma.equipment.create({
      data: {
        name: 'УФ лампа ОБН-150 (каб. 108)',
        locationId: loc108.id,
        type: 'uv_lamp',
        metadata: {
          lampType: 'ОБН-150',
          resourceHours: 8000,
          areaM2: 21.0,
          commissionedAt: '2023-08-31',
          hasPpe: true,
        },
      },
    }),
  ])
  console.log(`✓ Equipment: ${equipment.length}`)

  // === JOURNAL TEMPLATES ===
  const templates = await Promise.all([
    // 1. Текущая уборка
    prisma.journalTemplate.upsert({
      where: { id: 'template-cleaning-001' } as any,
      update: {},
      create: {
        id: 'template-cleaning-001',
        type: 'CLEANING',
        name: 'Текущая уборка',
        description: 'Журнал учёта текущей уборки помещений',
        fields: [
          { key: 'date', label: 'Дата уборки', type: 'date', required: true, order: 1, defaultValue: 'today' },
          { key: 'time', label: 'Время уборки', type: 'time', required: true, order: 2, defaultValue: 'now' },
          { key: 'cleaning_object', label: 'Объект уборки', type: 'multiselect', required: false, order: 3,
            options: [
              { label: 'Мебель', value: 'furniture' },
              { label: 'Подоконники', value: 'windowsills' },
              { label: 'Полы', value: 'floors' },
              { label: 'Стойки', value: 'racks' },
              { label: 'Кушетки', value: 'couches' },
              { label: 'Другие поверхности', value: 'other' },
            ]
          },
          { key: 'cleaning_method', label: 'Способ уборки', type: 'select', required: true, order: 4,
            options: [
              { label: 'Орошение', value: 'spraying' },
              { label: 'Протирание', value: 'wiping' },
            ]
          },
          { key: 'disinfectant', label: 'Наименование дезсредства / концентрация', type: 'text', required: true, order: 5,
            placeholder: 'Например: Хлоргексидин 0.5%', hint: 'Укажите название и концентрацию' },
          { key: 'notes', label: 'Примечания', type: 'textarea', required: false, order: 6 },
        ],
        requiresLocation: true,
      },
    }),

    // 2. Генеральная уборка
    prisma.journalTemplate.upsert({
      where: { id: 'template-gen-cleaning-001' } as any,
      update: {},
      create: {
        id: 'template-gen-cleaning-001',
        type: 'GENERAL_CLEANING',
        name: 'Генеральная уборка',
        description: 'График и учёт проведения генеральных уборок',
        fields: [
          { key: 'planned_date', label: 'Планируемая дата', type: 'date', required: true, order: 1 },
          { key: 'disinfectant_name', label: 'Наименование дезсредства', type: 'text', required: true, order: 2 },
          { key: 'disinfectant_concentration', label: 'Концентрация', type: 'text', required: true, order: 3, placeholder: '0.5%' },
          { key: 'actual_date', label: 'Фактическая дата', type: 'date', required: false, order: 4 },
          { key: 'notes', label: 'Примечания', type: 'textarea', required: false, order: 5 },
        ],
        requiresLocation: true,
      },
    }),

    // 3. Бактерицидная лампа
    prisma.journalTemplate.upsert({
      where: { id: 'template-lamp-001' } as any,
      update: {},
      create: {
        id: 'template-lamp-001',
        type: 'LAMP',
        name: 'Бактерицидная лампа',
        description: 'Журнал учёта работы ультрафиолетовой бактерицидной лампы',
        fields: [
          { key: 'date', label: 'Дата', type: 'date', required: true, order: 1, defaultValue: 'today' },
          { key: 'conditions', label: 'Условия обеззараживания', type: 'select', required: true, order: 2,
            options: [
              { label: 'В присутствии людей', value: 'with_people' },
              { label: 'В отсутствии людей', value: 'without_people' },
            ]
          },
          { key: 'object', label: 'Объект обеззараживания', type: 'select', required: true, order: 3,
            options: [
              { label: 'Воздух', value: 'air' },
              { label: 'Поверхности', value: 'surfaces' },
              { label: 'Воздух + поверхности', value: 'air_surfaces' },
            ]
          },
          { key: 'microorganism_type', label: 'Вид микроорганизма', type: 'select', required: true, order: 4,
            options: [
              { label: 'Санитарно-показательный', value: 'sanitary' },
              { label: 'Иной', value: 'other' },
            ]
          },
          { key: 'mode', label: 'Режим облучения', type: 'select', required: true, order: 5,
            options: [
              { label: 'Непрерывный', value: 'continuous' },
              { label: 'Повторно-кратковременный', value: 'repeated_short' },
            ]
          },
          { key: 'time_on', label: 'Время включения (ВКЛ)', type: 'time', required: true, order: 6 },
          { key: 'time_off', label: 'Время выключения (ВЫКЛ)', type: 'time', required: true, order: 7 },
          { key: 'duration_minutes', label: 'Длительность (мин)', type: 'computed', required: false, order: 8,
            computedFrom: ['time_on', 'time_off'], computedFormula: 'duration', unit: 'мин' },
          { key: 'notes', label: 'Примечания', type: 'textarea', required: false, order: 9 },
        ],
        requiresLocation: true,
        requiresEquipment: true,
      },
    }),

    // 4. Гигрометр (температура и влажность)
    prisma.journalTemplate.upsert({
      where: { id: 'template-temp-humidity-001' } as any,
      update: {},
      create: {
        id: 'template-temp-humidity-001',
        type: 'TEMP_HUMIDITY',
        name: 'Температура и влажность воздуха',
        description: 'Журнал учёта температуры и относительной влажности воздуха',
        fields: [
          { key: 'date', label: 'Дата', type: 'date', required: true, order: 1, defaultValue: 'today' },
          { key: 'time', label: 'Время', type: 'time', required: true, order: 2, defaultValue: 'now' },
          { key: 'temperature', label: 'Температура (термометр), °C', type: 'number', required: true, order: 3,
            unit: '°C', validation: { min: -10, max: 50, warningMin: 18, warningMax: 26 } },
          { key: 'dry_thermometer', label: 'Сухой прибор (психрометр), °C', type: 'number', required: false, order: 4,
            unit: '°C', hint: 'Показание сухого термометра психрометра' },
          { key: 'wet_thermometer', label: 'Увлажнённый прибор (психрометр), °C', type: 'number', required: false, order: 5,
            unit: '°C', hint: 'Показание мокрого термометра психрометра' },
          { key: 'humidity', label: 'Относительная влажность, %', type: 'number', required: true, order: 6,
            unit: '%', validation: { min: 0, max: 100, warningMin: 40, warningMax: 70 },
            hint: 'Вводите напрямую или вычислите из показаний психрометра' },
          { key: 'notes', label: 'Примечания', type: 'textarea', required: false, order: 7 },
        ],
        requiresLocation: true,
      },
    }),

    // 5. Холодильники
    prisma.journalTemplate.upsert({
      where: { id: 'template-refrigeration-001' } as any,
      update: {},
      create: {
        id: 'template-refrigeration-001',
        type: 'REFRIGERATION',
        name: 'Холодильное оборудование',
        description: 'Журнал учёта температуры холодильного оборудования',
        fields: [
          { key: 'date', label: 'Дата', type: 'date', required: true, order: 1, defaultValue: 'today' },
          { key: 'time', label: 'Время', type: 'time', required: true, order: 2, defaultValue: 'now' },
          { key: 'temp_thermometer_1', label: 'Термометр №1, °C', type: 'number', required: true, order: 3,
            unit: '°C', validation: { min: -30, max: 15, warningMin: 2, warningMax: 8 } },
          { key: 'temp_thermometer_2', label: 'Термометр №2, °C', type: 'number', required: false, order: 4,
            unit: '°C', validation: { min: -30, max: 15, warningMin: 2, warningMax: 8 } },
          { key: 'indicator_id', label: 'Термоиндикатор — ID', type: 'text', required: false, order: 5 },
          { key: 'indicator_reading', label: 'Термоиндикатор — показания', type: 'number', required: false, order: 6, unit: '°C' },
          { key: 'notes', label: 'Примечания', type: 'textarea', required: false, order: 7 },
        ],
        requiresLocation: true,
        requiresEquipment: true,
      },
    }),

    // 6. Спирт
    prisma.journalTemplate.upsert({
      where: { id: 'template-alcohol-001' } as any,
      update: {},
      create: {
        id: 'template-alcohol-001',
        type: 'ALCOHOL',
        name: 'Спиртосодержащие средства',
        description: 'Журнал учёта спиртосодержащих средств (приход/расход)',
        fields: [
          { key: 'date', label: 'Дата', type: 'date', required: true, order: 1, defaultValue: 'today' },
          { key: 'operation_type', label: 'Тип операции', type: 'select', required: true, order: 2,
            options: [
              { label: 'Приход', value: 'income' },
              { label: 'Расход', value: 'expense' },
            ]
          },
          { key: 'substance_name', label: 'Наименование препарата', type: 'text', required: true, order: 3,
            placeholder: 'Спирт этиловый 70%' },
          { key: 'quantity_ml', label: 'Количество, мл', type: 'number', required: true, order: 4,
            unit: 'мл', validation: { min: 0 } },
          { key: 'source_destination', label: 'От кого получено / для кого выдано', type: 'text', required: false, order: 5 },
          { key: 'document_no', label: '№ документа', type: 'text', required: false, order: 6 },
          { key: 'notes', label: 'Примечания', type: 'textarea', required: false, order: 7 },
        ],
        requiresLocation: true,
      },
    }),

    // 7. Медотходы
    prisma.journalTemplate.upsert({
      where: { id: 'template-waste-001' } as any,
      update: {},
      create: {
        id: 'template-waste-001',
        type: 'WASTE',
        name: 'Медицинские отходы',
        description: 'Технологический журнал учёта медицинских отходов',
        fields: [
          { key: 'date', label: 'Дата', type: 'date', required: true, order: 1, defaultValue: 'today' },
          { key: 'waste_class', label: 'Класс отходов', type: 'select', required: true, order: 2,
            options: [
              { label: 'Класс Б', value: 'B' },
              { label: 'Класс В', value: 'V' },
            ]
          },
          { key: 'waste_packages', label: 'Вид и количество упаковок', type: 'text', required: true, order: 3,
            placeholder: 'Контейнер 10 л — 2 шт.' },
          { key: 'handover_time', label: 'Время сдачи на обеззараживание', type: 'time', required: true, order: 4, defaultValue: 'now' },
          { key: 'notes', label: 'Примечания', type: 'textarea', required: false, order: 5 },
        ],
        requiresLocation: true,
      },
    }),
  ])
  console.log(`✓ Journal templates: ${templates.length}`)

  console.log('✅ Seed complete!')
  console.log('')
  console.log('Login credentials:')
  console.log(`  Admin:    ${process.env.SEED_ADMIN_EMAIL || 'admin@medjournal.local'} / ${process.env.SEED_ADMIN_PASSWORD || 'Admin123!'}`)
  console.log('  Employee: ivanova@medjournal.local / Employee123!')
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
