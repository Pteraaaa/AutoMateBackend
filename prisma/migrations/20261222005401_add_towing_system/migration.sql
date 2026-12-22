-- CreateEnum
CREATE TYPE "TowingRequestStatus" AS ENUM ('REQUESTED', 'ACCEPTED', 'REJECTED', 'DRIVER_EN_ROUTE', 'ARRIVED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- AlterEnum
ALTER TYPE "BookingStatus" ADD VALUE 'REJECTED';

-- AlterTable
ALTER TABLE "Workshop" ADD COLUMN     "isAvailable" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "isOpen24Hours" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isTowingProvider" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "startingPrice" DECIMAL(10,2) NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "TowingRequest" (
    "id" SERIAL NOT NULL,
    "pickupAddress" TEXT NOT NULL,
    "pickupLatitude" DOUBLE PRECISION,
    "pickupLongitude" DOUBLE PRECISION,
    "destinationAddress" TEXT,
    "destinationLatitude" DOUBLE PRECISION,
    "destinationLongitude" DOUBLE PRECISION,
    "vehicleDescription" TEXT NOT NULL,
    "notes" TEXT,
    "estimatedPrice" DECIMAL(10,2),
    "finalPrice" DECIMAL(10,2),
    "status" "TowingRequestStatus" NOT NULL DEFAULT 'REQUESTED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "customerId" INTEGER NOT NULL,
    "towingProviderId" INTEGER NOT NULL,

    CONSTRAINT "TowingRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TowingRequest_customerId_createdAt_idx" ON "TowingRequest"("customerId", "createdAt");

-- CreateIndex
CREATE INDEX "TowingRequest_towingProviderId_status_idx" ON "TowingRequest"("towingProviderId", "status");

-- AddForeignKey
ALTER TABLE "TowingRequest" ADD CONSTRAINT "TowingRequest_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TowingRequest" ADD CONSTRAINT "TowingRequest_towingProviderId_fkey" FOREIGN KEY ("towingProviderId") REFERENCES "Workshop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
