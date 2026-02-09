import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateAiPredictionsTable1234567890123
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "ai_predictions_recommendation_enum" AS ENUM('BUY', 'SELL', 'HOLD')`,
    );
    await queryRunner.query(
      `CREATE TYPE "ai_predictions_risk_level_enum" AS ENUM('LOW', 'MEDIUM', 'HIGH')`,
    );

    await queryRunner.createTable(
      new Table({
        name: 'ai_predictions',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'crypto_symbol',
            type: 'varchar',
            length: '10',
            isNullable: false,
          },
          {
            name: 'langfuse_trace_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'generated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'recommendation',
            type: 'ai_predictions_recommendation_enum',
            isNullable: false,
          },
          {
            name: 'summary',
            type: 'text',
            isNullable: false,
          },
          {
            name: 'risk_level',
            type: 'ai_predictions_risk_level_enum',
            isNullable: false,
          },
        ],
        indices: [
          {
            name: 'IDX_crypto_symbol',
            columnNames: ['crypto_symbol'],
          },
          {
            name: 'IDX_generated_at',
            columnNames: ['generated_at'],
          },
        ],
      }),
      true,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('ai_predictions');
    await queryRunner.query(`DROP TYPE "ai_predictions_recommendation_enum"`);
    await queryRunner.query(`DROP TYPE "ai_predictions_risk_level_enum"`);
  }
}
