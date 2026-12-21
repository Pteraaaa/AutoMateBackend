import { PrismaClient } from '@prisma/client';
import { readFile } from 'node:fs/promises';

const prisma = new PrismaClient();

async function main() {
    const ownerEmail = process.env.SEED_USER_EMAIL;

    if (!ownerEmail) {
        throw new Error(
        'SEED_USER_EMAIL is missing. Add the email of an existing AutoMate account to your backend .env file.',
        );
    }

    const user = await prisma.user.findUnique({
        where: { email: ownerEmail },
    });

    if (!user) {
        throw new Error(
        `No AutoMate user found with email: ${ownerEmail}`,
        );
    }

    const fileUrl = new URL('./seed-data/cars.json', import.meta.url);
    const fileContent = await readFile(fileUrl, 'utf8');
    const cars = JSON.parse(fileContent);

    if (!Array.isArray(cars)) {
        throw new Error('cars.json must contain an array.');
    }

    await prisma.$transaction(async (tx) => {
        for (const car of cars) {
        if (!['MANUAL', 'AUTOMATIC'].includes(car.transmission)) {
            throw new Error(
            `Invalid transmission for ${car.licensePlate}`,
            );
        }

        if (!['GAS', 'DIESEL', 'ELECTRIC', 'HYBRID'].includes(car.fuelType)) {
            throw new Error(
            `Invalid fuel type for ${car.licensePlate}`,
            );
        }

        const existingCar = await tx.car.findUnique({
            where: { licensePlate: car.licensePlate },
        });

        if (existingCar && existingCar.ownerId !== user.id) {
            throw new Error(
            `License plate ${car.licensePlate} already belongs to another user.`,
            );
        }

        const data = {
            brand: car.brand,
            model: car.model,
            year: car.year,
            licensePlate: car.licensePlate,
            transmission: car.transmission,
            fuelType: car.fuelType,
        };

        if (existingCar) {
            await tx.car.update({
            where: { id: existingCar.id },
            data,
            });
        } else {
            await tx.car.create({
            data: {
                ...data,
                ownerId: user.id,
            },
            });
        }

        console.log(`Seeded vehicle: ${car.brand} ${car.model}`);
        }
    });

    console.log(`Vehicle seeding completed for ${user.email}.`);
    }

    main()
    .catch((error) => {
        console.error('Vehicle seeding failed:', error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    }
);
