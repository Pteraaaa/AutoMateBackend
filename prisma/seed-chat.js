// Mengisi data awal chat. Aman dijalankan berulang kali.
// Pakai: npm run db:seed-chat  (butuh SEED_USER_EMAIL di .env)
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const WORKSHOPS = [
  { key: 'bosch', name: 'Bosch Car Service Simatupang', phone: '+6281100000001', email: 'bosch@automate.test', lat: -6.2935, lng: 106.7838, address: 'Jl. TB Simatupang, Jakarta Selatan' },
  { key: 'mastertune', name: 'MasterTune BSD', phone: '+6281100000002', email: 'mastertune@automate.test', lat: -6.3017, lng: 106.6525, address: 'BSD City, Tangerang Selatan' },
  { key: 'garasi', name: 'Garasi Otomotif 24 Jam', phone: '+6281100000003', email: 'garasi@automate.test', lat: -6.3, lng: 106.82, address: 'Jl. Raya Jagorawi, Jakarta' },
  { key: 'nawilis', name: 'Nawilis Quick Cilandak', phone: '+6281100000004', email: 'nawilis@automate.test', lat: -6.29, lng: 106.8, address: 'Cilandak, Jakarta Selatan' },
  { key: 'care', name: 'AutoMate Care Support', phone: '+6281100000005', email: 'care@automate.test', lat: -6.2, lng: 106.8, address: 'AutoMate Care' },
  // Bengkel dan derek yang tampil di daftar aplikasi, supaya tombol Chat bisa membuat percakapan
  { key: 'auto2000', name: 'Auto2000 BSD', phone: '+6281100000011', email: 'auto2000@automate.test', lat: -6.31, lng: 106.66, address: 'BSD, Tangerang Selatan' },
  { key: 'nawilis2', name: 'Nawilis Quick Service', phone: '+6281100000012', email: 'nawilis2@automate.test', lat: -6.29, lng: 106.8, address: 'Jakarta Selatan' },
  { key: 'accare', name: 'AutoCare AC Specialist', phone: '+6281100000013', email: 'accare@automate.test', lat: -6.28, lng: 106.7, address: 'Tangerang' },
  { key: 'body', name: 'Bengkel Body Repair BSD', phone: '+6281100000014', email: 'body@automate.test', lat: -6.3, lng: 106.65, address: 'BSD, Tangerang Selatan' },
  { key: 'perf', name: 'Performance Auto Garage', phone: '+6281100000015', email: 'perf@automate.test', lat: -6.27, lng: 106.75, address: 'Jakarta' },
  { key: 'tow1', name: 'Auto Rescue Express', phone: '+6281100000021', email: 'tow1@automate.test', lat: -6.2, lng: 106.8, address: 'Jakarta' },
  { key: 'tow2', name: 'Bengkel Towing Sejahtera', phone: '+6281100000022', email: 'tow2@automate.test', lat: -6.21, lng: 106.81, address: 'Jakarta' },
  { key: 'tow3', name: 'Mitra Derek Indonesia', phone: '+6281100000023', email: 'tow3@automate.test', lat: -6.22, lng: 106.82, address: 'Jakarta' },
];

// Layanan standar tiap bengkel (harga dalam rupiah), dipakai untuk reservasi
const SERVICES = [
  { service: 'ROUTINE', price: 450000, duration: 120 },
  { service: 'OIL_FILTER', price: 350000, duration: 45 },
  { service: 'BRAKES', price: 380000, duration: 90 },
  { service: 'ELECTRICAL', price: 350000, duration: 90 },
  { service: 'BODY_PAINT', price: 900000, duration: 480 },
  { service: 'TUNE_UP', price: 280000, duration: 90 },
];

const minutesAgo = (m) => new Date(Date.now() - m * 60 * 1000);

async function ensureWorkshop(w, passwordHash) {
  let owner = await prisma.user.findUnique({ where: { email: w.email } });
  if (!owner) {
    owner = await prisma.user.create({
      data: {
        email: w.email,
        name: w.name,
        phoneNumber: w.phone,
        role: 'WORKSHOP',
        credential: { create: { password: passwordHash } },
      },
    });
  }
  let workshop = await prisma.workshop.findUnique({ where: { ownerId: owner.id } });
  if (!workshop) {
    workshop = await prisma.workshop.create({
      data: {
        name: w.name,
        address: w.address,
        latitude: w.lat,
        longitude: w.lng,
        phoneNumber: w.phone,
        rating: 4.8,
        ownerId: owner.id,
      },
    });
  }
  await prisma.workshopService.createMany({
    data: SERVICES.map((item) => ({ workshopId: workshop.id, ...item })),
    skipDuplicates: true,
  });
  return workshop;
}

async function ensureBooking(user, car, workshop, status, appointmentAt, totalPrice) {
  const existing = await prisma.booking.findFirst({
    where: { userId: user.id, workshopId: workshop.id, status },
  });
  if (existing) return existing;
  return prisma.booking.create({
    data: { userId: user.id, carId: car.id, workshopId: workshop.id, status, appointmentAt, totalPrice },
  });
}

async function seedConversation(user, workshop, data, messages) {
  const existing = await prisma.conversation.findUnique({
    where: { userId_workshopId: { userId: user.id, workshopId: workshop.id } },
  });
  if (existing) {
    console.log(`Lewati (sudah ada): ${workshop.name}`);
    return;
  }
  await prisma.conversation.create({
    data: {
      userId: user.id,
      workshopId: workshop.id,
      ...data,
      messages: { create: messages },
    },
  });
  console.log(`Dibuat: ${workshop.name}`);
}

async function main() {
  const email = process.env.SEED_USER_EMAIL;
  if (!email) throw new Error('SEED_USER_EMAIL belum diisi di file .env');
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error(`Akun dengan email ${email} tidak ditemukan. Daftar dulu lewat aplikasi.`);

  const passwordHash = await bcrypt.hash('workshop123', 10);
  const ws = {};
  console.log(`Menyiapkan ${WORKSHOPS.length} bengkel (bisa 1-3 menit lewat internet)...`);
  for (const w of WORKSHOPS) {
    ws[w.key] = await ensureWorkshop(w, passwordHash);
    console.log(`  bengkel siap: ${w.name}`);
  }

  console.log('Menyiapkan mobil dan booking...');
  let car = await prisma.car.findFirst({ where: { ownerId: user.id } });
  if (!car) {
    car = await prisma.car.create({
      data: {
        brand: 'Honda', model: 'HR-V', year: 2022, licensePlate: 'B 1824 SM',
        transmission: 'AUTOMATIC', fuelType: 'GAS', ownerId: user.id,
      },
    });
  }

  const liveBooking = await ensureBooking(user, car, ws.bosch, 'IN_PROGRESS', minutesAgo(120), 1250000);
  const tuneBooking = await ensureBooking(user, car, ws.mastertune, 'CONFIRMED', new Date(Date.now() + 24 * 3600 * 1000), 650000);

  await seedConversation(user, ws.bosch, {
    kind: 'WORKSHOP', contactName: 'Asep Supriyadi', subtitle: 'Bosch Car Service Simatupang',
    avatarKey: 'asep', bookingId: liveBooking.id,
  }, [
    { sender: 'SYSTEM', type: 'INFO', text: 'Sesi konsultasi dimulai terkait Reservasi', createdAt: minutesAgo(30), readAt: minutesAgo(29) },
    { sender: 'WORKSHOP', type: 'TEXT', createdAt: minutesAgo(25), readAt: minutesAgo(24),
      text: 'Selamat pagi, mobil Anda sudah kami periksa menyeluruh. Oli mesin sudah hitam pekat dan filter udara tampak tersumbat debu. Ini dokumentasi kondisinya ya:' },
    { sender: 'WORKSHOP', type: 'FINDINGS', imageKey: 'inspection', title: 'Temuan Inspeksi #1', createdAt: minutesAgo(24), readAt: minutesAgo(24),
      note: 'Catatan Teknisi: Viskositas oli drop signifikan. Sirkulasi AC juga bau apek akibat filter kabin kotor.' },
    { sender: 'WORKSHOP', type: 'ESTIMATE', title: 'Penggantian Filter Kabin Carbon', description: 'Part OEM Honda Genuine Part',
      note: 'Biaya jasa pemasangan sudah termasuk promo paket servis.', price: 185000, estimateStatus: 'WAITING', createdAt: minutesAgo(23), readAt: minutesAgo(23) },
    { sender: 'CUSTOMER', type: 'TEXT', createdAt: minutesAgo(20), readAt: minutesAgo(19),
      text: 'Baik, tolong diganti sekalian ya biar tarikannya enteng lagi. Kira-kira rem belakang perlu dibubut juga?' },
    { sender: 'WORKSHOP', type: 'TEXT', createdAt: minutesAgo(15),
      text: 'Untuk rem belakang masih tebal 70%, tidak perlu ganti dulu. Sedang kami bersihkan tromolnya saja.' },
  ]);

  await seedConversation(user, ws.mastertune, {
    kind: 'WORKSHOP', contactName: 'MasterTune BSD', subtitle: 'Servis Berkala • Besok, 09:30 WIB',
    badge: 'MITRA RESMI', tag: 'Booking #MT-8842', detail: 'Suzuki Baleno (B 2991 KDA)',
    avatarKey: 'mastertune', bookingId: tuneBooking.id,
  }, [
    { sender: 'SYSTEM', type: 'INFO', text: 'Percakapan terkait Booking #MT-8842', createdAt: minutesAgo(200), readAt: minutesAgo(200) },
    { sender: 'WORKSHOP', type: 'TEXT', createdAt: minutesAgo(190), readAt: minutesAgo(189), text: 'Selamat pagi. Kami ingin mengonfirmasi jadwal servis Tune Up & Spooring 3D untuk besok.' },
    { sender: 'CUSTOMER', type: 'TEXT', createdAt: minutesAgo(185), readAt: minutesAgo(184), text: 'Pagi, betul. Untuk besok pukul 09:30 masih tersedia ya?' },
    { sender: 'WORKSHOP', type: 'TEXT', createdAt: minutesAgo(60), text: 'Betul, jadwal pukul 09:30 WIB masih tersedia. Reservasi besok sudah kami konfirmasi.' },
  ]);

  await seedConversation(user, ws.garasi, {
    kind: 'TOWING', contactName: 'Garasi Otomotif 24 Jam', subtitle: 'Siaga Lapangan & Derek Cepat',
    tag: 'Siaga 24 Jam', detail: 'Tersedia Derek Tol Jagorawi & JORR', avatarKey: 'garasi',
  }, [
    { sender: 'SYSTEM', type: 'INFO', text: 'Riwayat konsultasi layanan derek', createdAt: minutesAgo(1500), readAt: minutesAgo(1500) },
    { sender: 'CUSTOMER', type: 'TEXT', createdAt: minutesAgo(1440), readAt: minutesAgo(1439), text: 'Halo, apakah tersedia layanan derek untuk kendaraan yang mogok?' },
    { sender: 'WORKSHOP', type: 'TEXT', createdAt: minutesAgo(1435), readAt: minutesAgo(1434), text: 'Halo, tersedia. Kami melayani derek 24 jam untuk wilayah Jakarta dan sekitarnya.' },
    { sender: 'WORKSHOP', type: 'TEXT', createdAt: minutesAgo(1430), readAt: minutesAgo(1429), text: 'Terima kasih telah berkonsultasi. Jangan ragu hubungi kami kapan saja.' },
  ]);

  await seedConversation(user, ws.nawilis, {
    kind: 'TIRE', contactName: 'Nawilis Quick Cilandak', subtitle: 'Tanya Estimasi Ban & Spooring',
    tag: 'Voucher Ban 15%', detail: 'Estimasi: Rp 4.250.000', avatarKey: 'nawilis',
  }, [
    { sender: 'SYSTEM', type: 'INFO', text: 'Konsultasi estimasi ban dan spooring', createdAt: minutesAgo(300), readAt: minutesAgo(300) },
    { sender: 'CUSTOMER', type: 'TEXT', createdAt: minutesAgo(250), readAt: minutesAgo(249), text: 'Saya ingin bertanya harga ban Michelin Primacy 4 R17.' },
    { sender: 'WORKSHOP', type: 'TEXT', createdAt: minutesAgo(120), text: 'Paket ban Michelin Primacy 4 R17 sedang promo diskon 15% gratis spooring.' },
  ]);

  await seedConversation(user, ws.care, {
    kind: 'SUPPORT', contactName: 'AutoMate Care Support', subtitle: 'Layanan Bantuan Resmi 24/7',
    badge: 'OFFICIAL', tag: 'Voucher Aktif', detail: 'Tiket #CS-91823', avatarKey: 'care',
  }, [
    { sender: 'SYSTEM', type: 'INFO', text: 'Layanan bantuan AutoMate Care', createdAt: minutesAgo(400), readAt: minutesAgo(400) },
    { sender: 'CUSTOMER', type: 'TEXT', createdAt: minutesAgo(190), readAt: minutesAgo(189), text: 'Saya ingin memastikan apakah voucher servis saya sudah aktif.' },
    { sender: 'WORKSHOP', type: 'TEXT', createdAt: minutesAgo(180), readAt: minutesAgo(179), text: 'Klaim voucher servis mudik diskon 25% Anda telah aktif dan dapat langsung digunakan.' },
  ]);

  console.log('Selesai. Akun Mitra untuk uji sisi bengkel (kata sandi: workshop123):');
  console.log('  Mitra Bengkel : workshop_bosch, workshop_mastertune, workshop_nawilis');
  console.log('  Mitra Towing  : towing_garasi');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
