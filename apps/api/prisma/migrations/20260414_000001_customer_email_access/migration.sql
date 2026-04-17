-- AlterTable
ALTER TABLE `Customer` MODIFY `whatsapp` VARCHAR(191) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `Customer_email_key` ON `Customer`(`email`);
