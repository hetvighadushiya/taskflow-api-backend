-- DropIndex
DROP INDEX "activity_logs_entity_type_entity_id_idx";

-- AlterTable
ALTER TABLE "activity_logs" ADD COLUMN     "project_id" UUID;

-- AddForeignKey
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE SET NULL ON UPDATE CASCADE;
