-- Create UserRole enum
CREATE TYPE "UserRole" AS ENUM ('CUSTOMER', 'WORKSHOP');

-- Add role to User
ALTER TABLE "User"
ADD COLUMN "role" "UserRole" NOT NULL DEFAULT 'CUSTOMER';