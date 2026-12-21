import { MigrationInterface, QueryRunner } from 'typeorm'

// Раніше vacated брався як найпізніше завершення, навіть якщо в орендаря є відкритий договір
export class RecalculateRenterOccupancy1771500000000 implements MigrationInterface {
  name = 'RecalculateRenterOccupancy1771500000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "renter" r
      SET "occupied" = p.occupied,
          "vacated" = CASE WHEN p.has_open THEN NULL ELSE p.vacated END
      FROM (
        SELECT "renterId",
               MIN("commencement") AS occupied,
               MAX("termination") AS vacated,
               BOOL_OR("termination" IS NULL) AS has_open
        FROM "contract"
        GROUP BY "renterId"
      ) p
      WHERE r."id" = p."renterId"
    `)
  }

  public async down(): Promise<void> {
    // Попередні значення були помилковими, відновлювати нічого
  }
}
