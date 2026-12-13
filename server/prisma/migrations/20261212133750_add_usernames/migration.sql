ALTER TABLE "User" RENAME COLUMN "email" TO "username";
DROP INDEX "User_email_key";
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
